import type { DLXOptions } from './dlx'
import { solveSudokuIterative } from './solverIterative'
import { hasConflicts } from './sudoku'

/**
 * Résultat de la vérification d'unicité d'un Sudoku.
 *
 * - 'invalid' : les valeurs initiales contiennent des contradictions
 *   (détectées par {@link hasConflicts}) ; aucune recherche n'est lancée.
 * - 'no-solution' : les valeurs initiales ne contiennent pas de contradiction
 *   immédiate, mais aucune solution complète n'existe.
 * - 'unique' : une solution a été trouvée et l'absence d'une deuxième a été
 *   démontrée.
 * - 'multiple' : au moins deux solutions distinctes existent.
 * - 'cancelled' : la recherche a été interrompue avant sa conclusion. Ce
 *   résultat ne doit jamais être interprété comme absence de solution ni
 *   comme preuve d'unicité.
 */
export type UniquenessResult = 'invalid' | 'no-solution' | 'unique' | 'multiple' | 'cancelled'

/** Statistiques d'une vérification d'unicité. */
export interface UniquenessStats {
  /** Temps réel de la recherche (étapes « première solution » + « recherche de la deuxième »), en ms. */
  timeMs: number
  /** Nombre de candidats choisis et couverts (y compris ceux annulés par backtracking). */
  candidatesExplored: number
  /** Nombre de retours en arrière. */
  backtracks: number
}

/** Résultat d'une vérification d'unicité. */
export interface UniquenessOutcome {
  /** Résultat de la vérification. */
  result: UniquenessResult
  /**
   * `[solution1]` si unique, `[solution1, solution2]` si multiple, `null`
   * sinon. Chaque solution est un tableau plat `number[]` de longueur N².
   */
  solutions: number[][] | null
  /**
   * Indices (0..N²-1) des cellules différentes entre les deux solutions,
   * uniquement si `result` est `'multiple'` ; `null` sinon.
   */
  differences: number[] | null
  /** Statistiques de la recherche. */
  stats: UniquenessStats
}

/**
 * Vérifie l'unicité d'un problème de Sudoku et distingue quatre résultats :
 * invalide, aucune solution, solution unique, solutions multiples (plus
 * l'annulation coopérative).
 *
 * - Étape 1 : validation des valeurs données avec {@link hasConflicts} ;
 *   si conflit → `'invalid'` (pas de recherche).
 * - Étape 2 : recherche de la première solution avec le solveur DLX non
 *   récursif (`solveSudokuIterative`) ; aucune solution → `'no-solution'`.
 * - Étape 3 : poursuite de la recherche (`maxSolutions: 2`) pour trouver une
 *   seconde solution distincte ; deuxième trouvée → `'multiple'`, recherche
 *   épuisée → `'unique'`.
 *
 * La recherche s'arrête dès que la deuxième solution est trouvée : on ne
 * compte pas toutes les solutions.
 *
 * @param grid Grille N² en tableau plat (0 = vide, sinon 1..N).
 * @param size Taille du Sudoku (4, 9, 16 ou 25).
 * @param opts Options du solveur DLX (ordre des candidats, annulation
 *   coopérative, rng). `maxSolutions` est ignoré : la recherche est toujours
 *   limitée à 2 solutions.
 * @returns L'issue de la vérification d'unicité.
 */
export function checkUniqueness(
  grid: number[],
  size: number,
  opts?: DLXOptions,
): UniquenessOutcome {
  // Étape 1 : les valeurs données contiennent-elles des contradictions ?
  if (hasConflicts(grid, size)) {
    return {
      result: 'invalid',
      solutions: null,
      differences: null,
      stats: { timeMs: 0, candidatesExplored: 0, backtracks: 0 },
    }
  }

  // Étapes 2 et 3 : recherche d'au plus 2 solutions. Le temps mesuré couvre
  // toute la recherche (première solution + poursuite vers la deuxième).
  const { status, solutions, stats } = solveSudokuIterative(grid, size, {
    ...opts,
    maxSolutions: 2,
  })

  if (status === 'cancelled') {
    // Annulation : résultat non concluant, on ne retient aucune solution.
    return { result: 'cancelled', solutions: null, differences: null, stats }
  }
  if (status === 'no-solution') {
    return { result: 'no-solution', solutions: null, differences: null, stats }
  }

  const found = solutions ?? []
  if (found.length === 1) {
    return { result: 'unique', solutions: found, differences: null, stats }
  }

  // Deux solutions : calcul des indices des cellules où elles diffèrent.
  const [first, second] = found
  const differences: number[] = []
  for (let i = 0; i < first.length; i++) {
    if (first[i] !== second[i]) {
      differences.push(i)
    }
  }
  return { result: 'multiple', solutions: found, differences, stats }
}
