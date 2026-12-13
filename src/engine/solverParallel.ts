import type { DLXOptions, DLXResult, SolverStats } from './dlx'
import { isValidGrid } from './sudoku'
import { IterativeSudokuSearch } from './solverIterative'

/**
 * Résultat d'une exécution du solveur parallèle.
 *
 * Hérite de {@link DLXResult} : `status`, `solutions` et `stats` renvoient
 * ceux de la **recherche gagnante** (celle qui a trouvé la solution, ou qui a
 * épuisé l'espace / été annulée). Deux champs supplémentaires sont fournis pour
 * la comparaison entre les deux recherches :
 *
 * - `winnerStats` : statistiques de la recherche gagnante (identiques à `stats`).
 * - `loserStats` : statistiques de la recherche perdante, **au moment de son
 *   interruption** (c'est-à-dire juste après que la gagnante a terminé).
 */
export interface ParallelDLXResult extends DLXResult {
  /** Statistiques de la recherche gagnante (identiques à `stats`). */
  winnerStats?: SolverStats
  /** Statistiques de la recherche perdante au moment de son interruption. */
  loserStats?: SolverStats
}

/**
 * Solveur Sudoku par algorithme X / Dancing Links, variante **parallèle
 * non récursive**.
 *
 * Deux recherches Dancing Links **non récursives** sont exécutées sur le même
 * Sudoku :
 *
 * - la première explore les candidats dans l'ordre **direct** (`forward`) ;
 * - la deuxième explore les candidats dans l'ordre **inverse** (`reverse`).
 *
 * Chaque recherche possède sa **propre structure de données indépendante**
 * (sa propre matrice DLX, sa propre pile) : elles ne partagent rien.
 *
 * « Simultanément » s'implémente par **interleavage coopératif** : le
 * solveur est mono-fil (JavaScript), donc un ordonnanceur fait avancer les deux
 * recherches de façon **alternée**, pas à pas (un pas de la recherche directe,
 * un pas de la recherche inverse, et ainsi de suite). Aucune recherche n'est
 * bloquée par l'avancement de l'autre : elles progressent de manière
 * concurrente. Dès l'une des recherches trouve une solution (ou épuise l'espace,
 * ou est annulée), l'autre est interrompue et ses ressources libérées.
 *
 * L'idée : l'une des recherches peut trouver rapidement une solution tandis
 * que l'autre explore encore des branches infructueuses.
 *
 * @param grid Grille N² en tableau plat (0 = vide, sinon 1..N).
 * @param size Taille du Sudoku (4, 9, 16 ou 25).
 * @param opts Options (`cancel` partagée par les deux recherches, `maxSolutions`).
 * @returns Résultat : `status` ('solved' / 'no-solution' / 'cancelled'),
 *   `solutions` (solution trouvée par l'une des deux recherches) et `stats`
 *   (statistiques de la recherche gagnante). `winnerStats` et `loserStats`
 *   sont fournies pour la comparaison.
 *
 * Une grille invalide (mauvaise longueur, valeur hors domaine, ou conflit)
 * est retournée immédiatement comme 'no-solution'.
 */
export function solveSudokuParallel(
  grid: number[],
  size: number,
  opts?: DLXOptions,
): ParallelDLXResult {
  const startTime = performance.now()
  const maxSolutions = opts?.maxSolutions ?? 1
  const cancel = opts?.cancel
  const rng = opts?.rng ?? Math.random

  if (!isValidGrid(grid, size)) {
    return {
      status: 'no-solution',
      solutions: null,
      stats: {
        timeMs: Math.round(performance.now() - startTime),
        candidatesExplored: 0,
        backtracks: 0,
      },
    }
  }

  // Deux recherches indépendantes : chacune construit sa propre matrice DLX.
  const forward = new IterativeSudokuSearch(
    grid,
    size,
    'forward',
    maxSolutions,
    cancel,
    rng,
    startTime,
  )
  const reverse = new IterativeSudokuSearch(
    grid,
    size,
    'reverse',
    maxSolutions,
    cancel,
    rng,
    startTime,
  )

  // Ordonnanceur : on fait avancer les deux recherches de façon alternée,
  // un pas de chacune à la fois. La première recherche à terminer (solution,
  // espace épuisé ou annulation) détermine le résultat.
  let winner: IterativeSudokuSearch
  while (true) {
    if (!forward.step()) {
      winner = forward
      break
    }
    if (!reverse.step()) {
      winner = reverse
      break
    }
  }
  const loser = winner === forward ? reverse : forward

  // Le temps de résolution du parallèle est le temps mural jusqu'à ce qu'une
  // des deux recherches trouve une solution (fin de la recherche gagnante).
  const result = winner.finish()

  // Libération des ressources des deux recherches (désallocation explicite des
  // références / passage à null), y compris de la recherche interrompue.
  forward.free()
  reverse.free()

  return {
    ...result,
    winnerStats: winner.stats,
    loserStats: loser.stats,
  }
}
