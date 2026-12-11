import { DLX } from './dlx'
import type { DLXNode, DLXOrder, DLXOptions, DLXResult } from './dlx'
import { isValidGrid } from './sudoku'

/**
 * Solveur Sudoku par algorithme X / Dancing Links, variante **non récursive**
 * (pile explicite de décisions).
 *
 * Résout exactement les mêmes problèmes que la version récursive, avec les
 * mêmes solutions pour un même ordre des candidats. Capable de poursuivre la
 * recherche après la première solution (option `maxSolutions`), indispensable
 * pour le solveur d'unicité (T05).
 *
 * Principe : chaque frame de la pile représente une colonne couverte dont on
 * parcourt les candidats (lignes). Choisir un candidat (couvrir une ligne)
 * fait descendre : on sélectionne la colonne la plus contrainte, on la couvre
 * et on pousse un nouveau frame. Le retour en arrière (backtrack) consiste à
 * restaurer la ligne couverte (`uncoverRow`) puis, si la colonne n'a plus de
 * candidats, à restaurer la colonne (`uncover`) et à popper le frame. Les
 * opérations cover/uncover restent réversibles tout au long de l'exploration.
 *
 * @param grid Grille N² en tableau plat (0 = vide, sinon 1..N).
 * @param size Taille du Sudoku (4, 9, 16 ou 25).
 * @param opts Options (ordre des candidats, maxSolutions, annulation coopérative).
 * @returns Résultat : `status` ('solved' / 'no-solution' / 'cancelled'),
 *   `solutions` (tableau de 1 à maxSolutions solutions, chacune en tableau
 *   plat `number[]` de longueur N², ou null) et `stats`.
 *
 * Une grille invalide (mauvaise longueur, valeur hors domaine, ou conflit)
 * est retournée immédiatement comme 'no-solution'.
 */
export function solveSudokuIterative(grid: number[], size: number, opts?: DLXOptions): DLXResult {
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

  /**
   * Frame de pile : une colonne couverte dont on itère les lignes (candidats).
   * - `col` : la colonne (déjà couverte).
   * - `rows` : snapshot des candidats de la colonne (dans l'ordre demandé).
   * - `index` : indice de la prochaine ligne à essayer.
   * - `current` : la ligne actuellement couverte (ou null).
   */
  interface Frame {
    col: DLXNode
    rows: DLXNode[]
    index: number
    current: DLXNode | null
  }
  const stack: Frame[] = []

  /** Récupère la solution courante : valeurs données + décisions couvertes. */
  function recordSolution(): void {
    const solution = [...grid]
    for (const { cell, value } of assignment) {
      solution[cell] = value
    }
    solutions.push(solution)
  }

  /**
   * Avance le frame sur son prochain candidat : restore la ligne courante
   * (si elle existe), couvre la ligne suivante, puis descend en couvrant la
   * colonne la plus contrainte (et en poussant un nouveau frame) si des
   * colonnes restent.
   */
  function advanceAndDescend(frame: Frame): void {
    if (frame.current) {
      dlx.uncoverRow(frame.current, frame.col)
      backtracks++
      assignment.pop()
    }
    const row = frame.rows[frame.index++]
    dlx.coverRow(row, frame.col)
    candidatesExplored++
    assignment.push({ cell: row.cell, value: row.val })
    frame.current = row
    // Desse : si des colonnes restent, sélectionner la plus contrainte.
    if (dlx.root.R !== dlx.root) {
      const nextCol = dlx.selectColumn()
      dlx.cover(nextCol)
      stack.push({
        col: nextCol,
        rows: dlx.rowsInOrder(nextCol, order, rng),
        index: 0,
        current: null,
      })
    }
  }

  /** Abandonne un frame : restore sa ligne courante et sa colonne. */
  function popFrame(frame: Frame): void {
    if (frame.current) {
      dlx.uncoverRow(frame.current, frame.col)
      backtracks++
      assignment.pop()
    }
    dlx.uncover(frame.col)
  }

  // Première décision (si la grille n'est pas déjà complète).
  if (dlx.root.R !== dlx.root) {
    const col = dlx.selectColumn()
    dlx.cover(col)
    stack.push({ col, rows: dlx.rowsInOrder(col, order, rng), index: 0, current: null })
  }

  while (true) {
    if (cancel?.()) {
      cancelled = true
      break
    }

    if (dlx.root.R === dlx.root) {
      // Toutes les colonnes couvertes : solution trouvée.
      recordSolution()
      if (solutions.length >= maxSolutions) {
        // Recherche terminée : on restaure toute la pile.
        while (stack.length > 0) {
          const frame = stack.pop()
          if (frame) {
            popFrame(frame)
          }
        }
        break
      }
      // Poursuite : remonter la pile jusqu'à un frame avec un candidat suivant.
      let advanced = false
      while (stack.length > 0) {
        const frame = stack[stack.length - 1]
        if (frame.index < frame.rows.length) {
          advanceAndDescend(frame)
          advanced = true
          break
        }
        popFrame(frame)
        stack.pop()
      }
      if (!advanced) {
        break
      }
      continue
    }

    // Pas de solution : le frame du haut est la colonne active ; on avance.
    const frame = stack[stack.length - 1]
    if (frame === undefined) {
      // Pile vide et colonnes restantes : recherche épuisée.
      break
    }
    if (frame.index < frame.rows.length) {
      advanceAndDescend(frame)
      continue
    }
    // Plus de candidat pour ce frame : on remonte.
    popFrame(frame)
    stack.pop()
  }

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
