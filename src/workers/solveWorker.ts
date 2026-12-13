import { solveSudokuRecursive } from '../engine/solverRecursive'
import { IterativeSudokuSearch } from '../engine/solverIterative'
import { hasConflicts } from '../engine/sudoku'
import type {
  CancelRequest,
  ResultMessage,
  RunRequest,
  SolveResultMessage,
  UniquenessResultMessage,
} from './protocol'
import type { DLXOrder, DLXResult } from '../engine/dlx'
import type { ParallelDLXResult } from '../engine/solverParallel'
import type { UniquenessOutcome } from '../engine/uniqueness'

/**
 * Entrée du web worker de résolution (T07).
 *
 * Le worker exécute le moteur de résolution dans un thread séparé afin de ne
 * pas bloquer l'interface. Il reçoit des messages `run` (lancer une recherche)
 * et `cancel` (interrompre la recherche en cours), et renvoie un message
 * `result` (ou `cancelled` si la recherche a été interrompue).
 *
 * **Annulation coopérative** : le worker garde un flag `cancelled`. Le moteur
 * reçoit un callback `cancel: () => boolean` qui retourne ce flag et s'arrête
 * au prochain point de décision. Pour que ce flag soit réellement consulté en
 * cours de recherche, les algorithmes pilotables par étapes (`iterative`,
 * `parallel`, `uniqueness`) sont exécutés de façon **pas à pas** en rendant la
 * main à la boucle d'événements (voir {@link YIELD_INTERVAL_MS}) : cela permet
 * au message `cancel` envoyé par le main thread d'être traité pendant la
 * recherche. L'algorithme `recursive` est entièrement synchrone (le moteur ne
 * fournit pas d'API par étapes) : il s'exécute jusqu'à la fin dans le worker.
 *
 * Ce module est aussi importé par les tests : la logique d'exécution
 * (`executeRequest`) est exportée et pure (pas de référence au DOM), tandis
 * que l'enregistrement du listener est guardé pour ne se déclencher que dans
 * un vrai contexte web worker.
 */

/** Intervalle (en ms) après lequel le worker rend la main à la boucle d'événements. */
const YIELD_INTERVAL_MS = 10

/** Flag d'annulation partagé par toutes les recherches en cours. */
let cancelled = false

/** Rend la main à la boucle d'événements (permet de traiter les messages `cancel`). */
function nextTick(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0))
}

/**
 * Exécute la recherche demandée et retourne le message de résultat.
 *
 * Pur (pas de DOM) : le moteur de résolution est utilisé tel quel, ce qui permet
 * de le tester unitairement. Le callback `cancel` est celui fourni par le
 * worker (renvoie le flag `cancelled`).
 */
export async function executeRequest(
  req: RunRequest,
  cancel: () => boolean,
): Promise<ResultMessage> {
  if (req.algorithm === 'recursive') {
    // Synchron : le moteur ne fournit pas d'API par étapes. Le flag `cancel`
    // est transmis mais ne peut pas interrompre une recherche synchrone en
    // cours ; le main thread peut forcer l'arrêt via `terminate()`.
    return toSolveMessage(
      solveSudokuRecursive(req.grid, req.size, {
        order: req.order,
        maxSolutions: req.maxSolutions,
        cancel,
      }),
    )
  }

  if (req.algorithm === 'iterative') {
    return toSolveMessage(
      await runIterative(req.grid, req.size, cancel, req.order, req.maxSolutions),
    )
  }

  if (req.algorithm === 'parallel') {
    return toSolveMessage(await runParallel(req.grid, req.size, cancel, req.maxSolutions))
  }

  // 'uniqueness' (maxSolutions ignoré : la recherche est toujours limitée à 2 solutions)
  return toUniquenessMessage(await runUniqueness(req.grid, req.size, cancel, req.order))
}

/** Recherche itérative pilotée pas à pas (rend la main pour traiter `cancel`). */
async function runIterative(
  grid: number[],
  size: number,
  cancel: () => boolean,
  order?: DLXOrder,
  maxSolutions?: number,
): Promise<DLXResult> {
  const startTime = performance.now()
  const search = new IterativeSudokuSearch(
    grid,
    size,
    order ?? 'forward',
    maxSolutions ?? 1,
    cancel,
    Math.random,
    startTime,
  )
  let lastYield = startTime
  while (search.step()) {
    if (performance.now() - lastYield >= YIELD_INTERVAL_MS) {
      await nextTick()
      lastYield = performance.now()
    }
  }
  return search.finish()
}

/**
 * Recherche parallèle pilotée pas à pas : deux recherches indépendantes
 * (ordre direct et ordre inverse) avancées de façon alternée, avec rendu de
 * main pour traiter `cancel`. Miroir de l'orchestration du moteur
 * (`solveSudokuParallel`), mais pas à pas.
 */
async function runParallel(
  grid: number[],
  size: number,
  cancel: () => boolean,
  maxSolutions?: number,
): Promise<ParallelDLXResult> {
  const startTime = performance.now()
  const max = maxSolutions ?? 1
  // Comme le moteur, le parallèle explore toujours en 'forward' et 'reverse'.
  const forward = new IterativeSudokuSearch(
    grid,
    size,
    'forward',
    max,
    cancel,
    Math.random,
    startTime,
  )
  const reverse = new IterativeSudokuSearch(
    grid,
    size,
    'reverse',
    max,
    cancel,
    Math.random,
    startTime,
  )
  let winner: IterativeSudokuSearch
  let lastYield = startTime
  while (true) {
    if (!forward.step()) {
      winner = forward
      break
    }
    if (!reverse.step()) {
      winner = reverse
      break
    }
    if (performance.now() - lastYield >= YIELD_INTERVAL_MS) {
      await nextTick()
      lastYield = performance.now()
    }
  }
  const loser = winner === forward ? reverse : forward
  const result = winner.finish()
  forward.free()
  reverse.free()
  return {
    ...result,
    winnerStats: winner.stats,
    loserStats: loser.stats,
  }
}

/**
 * Vérification d'unicité pilotée pas à pas : `hasConflicts` + recherche d'au
 * plus 2 solutions pas à pas, puis classification. Miroir de
 * `checkUniqueness` du moteur, mais pas à pas.
 */
async function runUniqueness(
  grid: number[],
  size: number,
  cancel: () => boolean,
  order?: DLXOrder,
): Promise<UniquenessOutcome> {
  // Étape 1 : conflit immédiat → invalide (pas de recherche).
  if (hasConflicts(grid, size)) {
    return {
      result: 'invalid',
      solutions: null,
      differences: null,
      stats: { timeMs: 0, candidatesExplored: 0, backtracks: 0 },
    }
  }

  const startTime = performance.now()
  // La recherche est toujours limitée à 2 solutions (comme le moteur).
  const search = new IterativeSudokuSearch(
    grid,
    size,
    order ?? 'forward',
    2,
    cancel,
    Math.random,
    startTime,
  )
  let lastYield = startTime
  while (search.step()) {
    if (performance.now() - lastYield >= YIELD_INTERVAL_MS) {
      await nextTick()
      lastYield = performance.now()
    }
  }
  const { status, solutions, stats } = search.finish()

  if (status === 'cancelled') {
    return { result: 'cancelled', solutions: null, differences: null, stats }
  }
  if (status === 'no-solution') {
    return { result: 'no-solution', solutions: null, differences: null, stats }
  }

  const found = solutions ?? []
  if (found.length === 1) {
    return { result: 'unique', solutions: found, differences: null, stats }
  }

  // Deux solutions : indices des cellules où elles diffèrent.
  const [first, second] = found
  const differences: number[] = []
  for (let i = 0; i < first.length; i++) {
    if (first[i] !== second[i]) {
      differences.push(i)
    }
  }
  return { result: 'multiple', solutions: found, differences, stats }
}

/** Convertit un résultat DLX en message de résultat (main). */
function toSolveMessage(result: DLXResult): SolveResultMessage {
  return { status: result.status, solutions: result.solutions, stats: result.stats }
}

/** Convertit un résultat d'unicité en message de résultat (main). */
function toUniquenessMessage(outcome: UniquenessOutcome): UniquenessResultMessage {
  return {
    status: outcome.result,
    solutions: outcome.solutions,
    stats: outcome.stats,
    differences: outcome.differences,
  }
}

/**
 * Handler des messages du worker.
 *
 * - `run` : réinitialise le flag d'annulation et lance la recherche ; le
 *   résultat est posté à la fin.
 * - `cancel` : met le flag à `true` ; la recherche en cours s'arrête au
 *   prochain point de décision et renvoie `cancelled`.
 */
/**
 * Garde de type : distingue une demande `run` (portant `algorithm`) d'une
 * demande `cancel` (objet vide).
 *
 * `CancelRequest` est `Record<string, never>` (index signature) : l'opérateur
 * `in` ne permet pas d'affiner le type union directement, d'où la garde
 * explicite.
 */
function isRunRequest(msg: RunRequest | CancelRequest): msg is RunRequest {
  return 'algorithm' in msg && msg.algorithm !== undefined
}

function onMessage(event: MessageEvent<RunRequest | CancelRequest>): void {
  const msg = event.data
  if (isRunRequest(msg)) {
    cancelled = false
    executeRequest(msg, () => cancelled)
      .then((result) => {
        self.postMessage(result)
      })
      .catch((err) => {
        // Défensif : une erreur du moteur ne doit pas laisser la promesse du
        // main thread en attente indéfiniment. On renvoie un résultat
        // « no-solution » neutre et on loggue l'erreur.
        console.error('Erreur de résolution dans le worker:', err)
        self.postMessage({
          status: 'no-solution',
          solutions: null,
          stats: { timeMs: 0, candidatesExplored: 0, backtracks: 0 },
        })
      })
  } else {
    cancelled = true
  }
}

// S'enregistrer uniquement dans un vrai contexte web worker (pas dans les
// tests Node/jsdom, où `window` est défini).
if (typeof self !== 'undefined' && typeof window === 'undefined') {
  self.addEventListener('message', onMessage)
}
