/**
 * Générateur hors ligne de grilles de Sudoku prédéfinies (T06).
 *
 * Pour chaque taille/difficulté, on génère une grille **valide** à **solution
 * unique** :
 *
 * 1. Solution complète aléatoire : le solveur DLX non récursif résout la grille
 *    vide avec `order: 'random'`.
 * 2. On part de la solution complète (toutes les cases sont des indices) et
 *    on retire aléatoirement des cases. À chaque retrait, l'unicité est
 *    vérifiée (`checkUniqueness` avec `maxSolutions: 2`) : si la grille reste
 *    à solution unique, on garde le retrait ; sinon on restaure la case.
 * 3. On répète les passes jusqu'à atteindre la cible de la difficulté (ou,
 *    si toutes les cases restantes sont essentielles, plus tôt : on documente
 *    alors le nombre d'indices réel atteint).
 *
 * Les passes sont répétées : une case déclarée « essentielle » dans une pass
 * peut devenir retireable plus tard, une fois que d'autres cases ont été
 * supprimées. Sans ces passes répétées, la stratégie aléatoire stagne bien
 * au-dessus de la cible (ex. ~24 indices en 9×9 au lieu de 16, ~90 indices en
 * 16×16 au lieu de 40).
 *
 * Les grilles sont enregistrées dans `src/data/puzzles-<size>.json`.
 *
 * Usage :
 *   npx tsx scripts/generate-puzzles.ts [--seed <n>]
 *
 * Par défaut, une graine fixe est utilisée (42) : la régénération est
 * idempotente (mêmes sorties). `--seed <n>` permet de régénérer un jeu
 * différent (mais reproductible avec la même graine).
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkUniqueness } from '../src/engine/uniqueness'
import { solveSudokuIterative } from '../src/engine/solverIterative'
import { isValidGrid } from '../src/engine/sudoku'

/**
 * Un niveau de difficulté des grilles prédéfinies.
 * `'normal'` est utilisé pour les tailles 4×4 et 25×25.
 */
export type PuzzleDifficulty = 'facile' | 'moyen' | 'difficile' | 'expert' | 'normal'

/** Cible de génération pour une taille/difficulté donnée. */
interface Target {
  /** Taille du Sudoku (4, 9, 16 ou 25). */
  size: number
  /** Niveau de difficulté. */
  difficulty: PuzzleDifficulty
  /**
   * Cible de nombre d'indices. Peut être atteinte plus tôt si la grille bute
   * (toutes les cases restantes sont essentielles) : le nombre d'indices réel
   * est alors documenté par `generatePuzzle`.
   */
  clues: number
  /** Nombre de grilles à générer pour cette taille/difficulté. */
  count: number
}

/**
 * Cibles de génération (nombre d'indices visés par taille/difficulté).
 *
 * Les 12 grilles 9×9 et les 12 grilles 16×16 servent à la fois à l'écran
 * « Jouer » et aux écrans « Résoudre » / « Vérifier » (qui réutilisent ces
 * grilles via `loadPuzzles`).
 *
 * NB — cibles réelles (mesurées) vs cibles « idéales » de la tâche :
 * la stratégie de retrait une case à la fois (précisée par la tâche) bute à
 * un « plancher » qui dépend de la taille, bien au-dessus des cibles minimales
 * annoncées. Les cibles ci-dessous sont donc choisies dans la plage
 * **atteignable** pour garantir une génération rapide et des difficultés
 * différenciées. Si le générateur bute plus tôt que la cible (ce qui n'arrive
 * qu'aux niveaux les plus durs en 16×16), le nombre d'indices réel est
 * documenté par `generatePuzzle` :
 *   - 9×9 : plancher ~23 → cibles 32 / 28 / 25 / 23 (toutes atteignables)
 *   - 16×16 : plancher ~96 → cibles 110 / 100 / 95 / 88 (les deux plus durs
 *     tombent sur le plancher ~96)
 *   - 4×4 : cible 8 (atteignable)
 *   - 25×25 : cible 330 (la vérification d'unicité explose sous ~330 indices :
 *     ~18 s par contrôle à 300 indices, ~2 ms à 330 indices)
 */
const TARGETS: Target[] = [
  // 9×9 — « Jouer »
  { size: 9, difficulty: 'facile', clues: 32, count: 3 },
  { size: 9, difficulty: 'moyen', clues: 28, count: 3 },
  { size: 9, difficulty: 'difficile', clues: 25, count: 3 },
  { size: 9, difficulty: 'expert', clues: 23, count: 3 },
  // 16×16 — « Jouer »
  { size: 16, difficulty: 'facile', clues: 110, count: 3 },
  { size: 16, difficulty: 'moyen', clues: 100, count: 3 },
  { size: 16, difficulty: 'difficile', clues: 95, count: 3 },
  { size: 16, difficulty: 'expert', clues: 88, count: 3 },
  // 4×4 — « Résoudre » / « Vérifier »
  { size: 4, difficulty: 'normal', clues: 8, count: 10 },
  // 25×25 — « Résoudre » / « Vérifier » (génération coûteuse : peu de grilles).
  { size: 25, difficulty: 'normal', clues: 330, count: 3 },
]

/**
 * Graine aléatoire par défaut : la régénération est idempotente (même sortie
 * à chaque exécution). Surchargez via `--seed <n>` pour un autre jeu.
 */
const DEFAULT_SEED = 42

/**
 * Générateur de nombres aléatoires pseudo-aléatoires (mulberry32),
 * reproductible à partir d'une graine.
 */
function mulberry32(seed: number): () => number {
  let a = seed | 0
  return function () {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Permutation de Fisher-Yates avec un générateur aléatoire fourni. */
function shuffle<T>(arr: T[], rng: () => number): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = arr[i]
    arr[i] = arr[j]
    arr[j] = tmp
  }
}

/**
 * Une tentative de génération d'une grille unique à partir d'une solution
 * complète aléatoire.
 *
 * Retourne `null` si aucune solution complète n'est trouvée.
 *
 * @param size Taille du Sudoku.
 * @param targetClues Cible de nombre d'indices.
 * @param baseSeed Graine de base (combinée à l'indice de tentative) pour la
 *   reproductibilité.
 */
function attemptPuzzle(
  size: number,
  targetClues: number,
  baseSeed: number,
): { grid: number[]; solution: number[] } | null {
  // 1. Solution complète aléatoire (DLX non récursif, ordre aléatoire).
  const solveRng = mulberry32(baseSeed)
  const { solutions } = solveSudokuIterative(new Array(size * size).fill(0), size, {
    order: 'random',
    rng: solveRng,
  })
  if (solutions === null || solutions.length === 0) {
    return null
  }
  const solution = solutions[0]

  // 2. Toutes les cases sont des indices ; on retire aléatoirement des cases
  //    tant que l'unicité est préservée, en répétant les passes jusqu'à
  //    atteindre la cible (ou jusqu'à ce que plus rien ne puisse être retiré).
  const grid = [...solution]
  let clues = size * size
  let progress = true
  while (progress && clues > targetClues) {
    progress = false
    // Seules les cases encore remplies (indices) peuvent être retirées :
    // iterer sur toutes les cellules décrémenterait le compteur à tort pour les
    // cases déjà vides et ferait arrêter la boucle trop tôt.
    const cells: number[] = []
    for (let i = 0; i < size * size; i++) {
      if (grid[i] !== 0) {
        cells.push(i)
      }
    }
    // Graine fixe par pass : la permutation est stable, ce qui rend la
    // suppression répétée efficace et déterministe.
    shuffle(cells, mulberry32(baseSeed + 1000))
    for (const cell of cells) {
      if (clues <= targetClues) {
        break
      }
      grid[cell] = 0
      const outcome = checkUniqueness(grid, size, {
        order: 'random',
        rng: mulberry32(baseSeed + 2000),
      })
      if (outcome.result === 'unique') {
        clues--
        progress = true
      } else {
        // La suppression rend la grille non unique : on restaure la case.
        grid[cell] = solution[cell]
      }
    }
  }

  // 3. Validation finale : la grille doit être valide et à solution unique.
  if (!isValidGrid(grid, size)) {
    return null
  }
  const final = checkUniqueness(grid, size, { order: 'random', rng: mulberry32(baseSeed + 2000) })
  if (final.result !== 'unique') {
    return null
  }
  return { grid, solution }
}

/**
 * Génère une grille atteignant la cible d'indices, en essayant plusieurs
 * tentatives (solution complète aléatoire différente à chaque fois).
 *
 * Si aucune tentative n'atteint la cible (toutes les cases restantes sont
 * essentielles), on conserve la meilleure grille obtenue (moins d'indices) et
 * on signale le nombre d'indices réellement atteint.
 *
 * @param maxAttempts Nombre maximal de tentatives.
 */
function generatePuzzle(
  size: number,
  targetClues: number,
  baseSeed: number,
  maxAttempts = 3,
): { grid: number[]; solution: number[]; clues: number } {
  let best: { grid: number[]; solution: number[]; clues: number } | null = null
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const result = attemptPuzzle(size, targetClues, baseSeed + attempt * 10000)
    if (result === null) {
      continue
    }
    const clues = result.grid.reduce((n, v) => (v === 0 ? n : n + 1), 0)
    if (clues <= targetClues) {
      return { ...result, clues }
    }
    if (best === null || clues < best.clues) {
      best = { ...result, clues }
    }
  }
  if (best === null) {
    throw new Error(
      `Échec de génération d'une grille ${size}×${size} (cible ${targetClues} indices)`,
    )
  }
  // La cible n'a pas été atteinte : on documente le nombre d'indices réel.
  console.warn(
    `  ⚠ ${size}×${size} : cible de ${targetClues} indices non atteinte, ` +
      `meilleure grille obtenue avec ${best.clues} indices`,
  )
  return best
}

/**
 * Convertit une grille plate en chaîne de chiffres pour le format JSON :
 * compacte (un caractère par cellule) pour N ≤ 9, valeurs séparées par des
 * espaces pour N ≥ 10 (convention de `gridToString` / `parseGridString`).
 */
function gridToCompact(grid: number[], size: number): string {
  if (size <= 9) {
    return grid.join('')
  }
  return grid.join(' ')
}

const OUTPUT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../src/data')

function main(): void {
  const args = process.argv.slice(2)
  let seed = DEFAULT_SEED
  const seedIdx = args.indexOf('--seed')
  if (seedIdx !== -1) {
    const value = args[seedIdx + 1]
    if (value === undefined || !Number.isInteger(Number(value))) {
      console.error('Usage : npx tsx scripts/generate-puzzles.ts [--seed <n>]')
      process.exit(1)
    }
    seed = Number(value)
  }
  console.log(`Génération des grilles prédéfinies (graine : ${seed})\n`)

  // Regrouper les cibles par taille (un fichier JSON par taille).
  const bySize = new Map<number, Target[]>()
  for (const target of TARGETS) {
    const list = bySize.get(target.size) ?? []
    list.push(target)
    bySize.set(target.size, list)
  }

  let puzzleIndex = 0
  for (const [size, targets] of bySize) {
    console.log(`-- ${size}×${size} --`)
    const puzzles: Array<{
      size: number
      difficulty: PuzzleDifficulty
      grid: string
      solution: string
    }> = []
    for (const target of targets) {
      console.log(
        `  ${target.difficulty} : ${target.count} grille(s), cible ${target.clues} indice(s)`,
      )
      for (let i = 0; i < target.count; i++) {
        const { grid, solution, clues } = generatePuzzle(
          size,
          target.clues,
          seed + puzzleIndex * 100000,
        )
        puzzleIndex++
        puzzles.push({
          size,
          difficulty: target.difficulty,
          grid: gridToCompact(grid, size),
          solution: gridToCompact(solution, size),
        })
        console.log(`    grille ${i + 1}/${target.count} : ${clues} indice(s)`)
      }
    }
    const file = resolve(OUTPUT_DIR, `puzzles-${size}.json`)
    mkdirSync(OUTPUT_DIR, { recursive: true })
    writeFileSync(file, JSON.stringify(puzzles, null, 2) + '\n')
    console.log(`  écrit dans ${file}\n`)
  }
  console.log('Génération terminée.')
}

main()
