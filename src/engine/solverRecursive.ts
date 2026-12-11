import { DLX } from './dlx'
import type { DLXOrder, DLXOptions, DLXResult } from './dlx'
import { isValidGrid } from './sudoku'

/**
 * Solveur Sudoku par algorithme X / Dancing Links, variante **récursive**.
 *
 * @param grid Grille N² en tableau plat (0 = vide, sinon 1..N).
 * @param size Taille du Sudoku (4, 9, 16 ou 25).
 * @param opts Options (ordre des candidats, maxSolutions, annulation coopérative).
 * @returns Résultat :
 *   - `status` 'solved' si au moins une solution trouvée, 'no-solution' sinon,
 *     'cancelled' si la recherche a été annulée.
 *   - `solutions` : tableau de 1 à maxSolutions solutions, chacune en tableau
 *     plat `number[]` de longueur N² (cohérent avec le modèle T02), ou null.
 *
 * Une grille invalide (mauvaise longueur, valeur hors domaine, ou conflit)
 * est retournée immédiatement comme 'no-solution'.
 */
export function solveSudokuRecursive(grid: number[], size: number, opts?: DLXOptions): DLXResult {
  const startTime = performance.now()
  const order: DLXOrder = opts?.order ?? 'forward'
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

  const dlx = DLX.buildSudoku(grid, size)
  const solutions: number[][] = []
  const assignment: { cell: number; value: number }[] = []
  let candidatesExplored = 0
  let backtracks = 0
  let cancelled = false

  /** Récupère la solution courante : valeurs données + décisions couvertes. */
  function recordSolution(): void {
    const solution = [...grid]
    for (const { cell, value } of assignment) {
      solution[cell] = value
    }
    solutions.push(solution)
  }

  /** Recherche récursive (algorithme X) avec heuristique MRV. */
  function search(): void {
    if (cancel?.()) {
      cancelled = true
      return
    }
    if (dlx.root.R === dlx.root) {
      // Toutes les colonnes couvertes : solution trouvée.
      recordSolution()
      return
    }
    const col = dlx.selectColumn()
    dlx.cover(col)
    const rows = dlx.rowsInOrder(col, order, rng)
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      dlx.coverRow(row, col)
      candidatesExplored++
      assignment.push({ cell: row.cell, value: row.val })
      search()
      if (cancelled) {
        return
      }
      dlx.uncoverRow(row, col)
      backtracks++
      assignment.pop()
      if (solutions.length >= maxSolutions) {
        break
      }
    }
    dlx.uncover(col)
  }

  search()

  const status: 'solved' | 'no-solution' | 'cancelled' = cancelled
    ? 'cancelled'
    : solutions.length > 0
      ? 'solved'
      : 'no-solution'

  return {
    status,
    solutions: solutions.length > 0 ? solutions : null,
    stats: {
      timeMs: Math.round(performance.now() - startTime),
      candidatesExplored,
      backtracks,
    },
  }
}
