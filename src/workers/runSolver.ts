import type { ResultMessage, RunRequest, SolverStatus } from './protocol'
import type { SolverStats } from '../engine/dlx'

/**
 * Façade côté main thread pour lancer des recherches dans un web worker.
 *
 * Cycle de vie retenu : un **nouveau worker par exécution** (`new Worker(...)`)
 * qui est terminé à la fin (`terminate()`). Cela garantit un état propre pour
 * les exécutions successives (plusieurs résolutions l'une après l'autre sans
 * recharger l'application).
 *
 * - `run(req)` : crée le worker, envoie la demande et retourne une promesse
 *   du résultat.
 * - `cancel()` : interrompt la recherche en cours. Le worker s'arrête
 *   coopérativement (flag d'annulation) et renvoie `cancelled`. Pour l'algorithme
 *   `recursive` (synchron), le flag ne peut pas interrompre la recherche en
 *   cours : le worker est alors terminé pour garantir l'arrêt.
 * - `terminate()` : arrêt forcé du worker ; une recherche en cours résout en
 *   `cancelled`.
 */

/** Demande de résolution (même forme que le message `run` du worker). */
export type SolverRequest = RunRequest

/** Réponse d'une recherche, telle que consommée par le fil principal. */
export interface SolverResponse {
  /** Statut de la recherche (ou de la vérification d'unicité). */
  status: SolverStatus
  /** Solutions trouvées (tableau plat N² chacune), ou null. */
  solutions?: number[][] | null
  /** Statistiques de l'exécution. */
  stats?: SolverStats
  /** Indices des cellules différentes entre les deux solutions (unicité), ou null. */
  differences?: number[] | null
}

/** Convertit un message de résultat du worker en réponse côté main. */
function toSolverResponse(msg: ResultMessage): SolverResponse {
  return {
    status: msg.status,
    solutions: msg.solutions,
    stats: msg.stats,
    differences: msg.differences,
  }
}

export class SolverRunner {
  private worker: Worker | null = null
  private resolve: ((resp: SolverResponse) => void) | null = null
  private currentRequest: SolverRequest | null = null

  /**
   * Lance une recherche dans un worker dédié.
   *
   * @throws {Error} si une recherche est déjà en cours.
   */
  run(req: SolverRequest): Promise<SolverResponse> {
    if (this.worker) {
      throw new Error('Une recherche est déjà en cours')
    }
    const worker = new Worker(new URL('./solveWorker.ts', import.meta.url), { type: 'module' })
    this.worker = worker
    this.currentRequest = req
    return new Promise((resolve, reject) => {
      this.resolve = resolve
      worker.addEventListener('message', (event: MessageEvent) => {
        const msg = event.data as ResultMessage
        this.stopWorker()
        resolve(toSolverResponse(msg))
      })
      worker.addEventListener('error', (event: ErrorEvent) => {
        this.stopWorker()
        reject(
          event.error instanceof Error ? event.error : new Error('Erreur du worker de résolution'),
        )
      })
      worker.postMessage({
        algorithm: req.algorithm,
        grid: req.grid,
        size: req.size,
        order: req.order,
        maxSolutions: req.maxSolutions,
      })
    })
  }

  /** Interrompt la recherche en cours. */
  cancel(): void {
    if (!this.worker) {
      return
    }
    this.worker.postMessage({})
    if (this.currentRequest?.algorithm === 'recursive') {
      // Le solveur récursif est synchrone : le flag coopératif ne peut pas
      // interrompre la recherche en cours. On termine le worker pour garantir
      // l'arrêt (la recherche en cours résout alors en 'cancelled').
      this.terminate()
    }
  }

  /** Arrêt forcé du worker : une recherche en cours résout en 'cancelled'. */
  terminate(): void {
    if (!this.worker) {
      return
    }
    const worker = this.worker
    this.worker = null
    this.currentRequest = null
    worker.terminate()
    if (this.resolve) {
      this.resolve({ status: 'cancelled' })
    }
    this.resolve = null
  }

  /** Termine le worker actuel et nettoie l'état. */
  private stopWorker(): void {
    if (this.worker) {
      this.worker.terminate()
      this.worker = null
      this.currentRequest = null
    }
    this.resolve = null
  }
}
