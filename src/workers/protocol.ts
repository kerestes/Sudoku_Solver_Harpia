import type { DLXOrder, SolverStats } from '../engine/dlx'

/**
 * Protocole des messages partagés entre le fil principal (main thread) et le
 * web worker de résolution.
 *
 * Ce module est importé par les deux côtés (main et worker) : les types sont
 * donc partagés pour garantir la cohérence de l'échange main ↔ worker.
 *
 * Cycle de vie retenu (voir `runSolver.ts`) : un **nouveau worker par
 * exécution** (`new Worker(...)`) qui est terminée à la fin (`terminate()`).
 * Cela garantit un état propre pour les exécutions successives.
 */

/** Algorithmes de résolution exécutables dans le worker. */
export type SolverAlgorithm = 'recursive' | 'iterative' | 'parallel' | 'uniqueness'

/**
 * Statut d'une recherche de solution (algorithmes récursif / itératif / parallèle).
 */
export type SolveStatus = 'solved' | 'no-solution' | 'cancelled'

/**
 * Statut d'une vérification d'unicité (algorithme `uniqueness`).
 *
 * 'cancelled' est un résultat non concluant : il ne doit jamais être interprété
 * comme absence de solution ni comme preuve d'unicité.
 */
export type UniquenessStatus = 'invalid' | 'no-solution' | 'unique' | 'multiple' | 'cancelled'

/** Statut possible d'un résultat renvoyé par le worker. */
export type SolverStatus = SolveStatus | UniquenessStatus

/** Demande de lancement d'une recherche, envoyée par le main thread. */
export interface RunRequest {
  /** Algorithme à exécuter. */
  algorithm: SolverAlgorithm
  /** Grille N² en tableau plat (0 = vide, sinon 1..N). */
  grid: number[]
  /** Taille du Sudoku (4, 9, 16 ou 25). */
  size: number
  /** Ordre des candidats (optionnel). */
  order?: DLXOrder
  /** Nombre de solutions à chercher (optionnel). */
  maxSolutions?: number
}

/**
 * Demande d'interrompre la recherche en cours. Le corps est vide.
 *
 * `Record<string, never>` désigne un objet vide (aucune propriété) : c'est le
 * type le plus strict compatible avec `{}` tout en évitant un type objet vide.
 */
export type CancelRequest = Record<string, never>

/**
 * Message de résultat d'une recherche de solution.
 *
 * Les champs `solutions`, `stats` et `differences` sont partagés par tous les
 * messages de résultat (optionnels) afin que les consommateurs du fil principal
 * puissent y accéder uniformément sur le type `ResultMessage`.
 */
export interface SolveResultMessage {
  status: SolveStatus
  solutions: number[][] | null
  stats: SolverStats
  differences?: number[] | null
}

/** Message de résultat d'une vérification d'unicité. */
export interface UniquenessResultMessage {
  status: UniquenessStatus
  solutions: number[][] | null
  stats: SolverStats
  differences: number[] | null
}

/** Message renvoyé quand la recherche a été interrompue (annulation coopérative). */
export interface CancelledMessage {
  status: 'cancelled'
  solutions?: number[][] | null
  stats?: SolverStats
  differences?: number[] | null
}

/** Tout message de résultat que le worker peut renvoyer. */
export type ResultMessage = SolveResultMessage | UniquenessResultMessage | CancelledMessage
