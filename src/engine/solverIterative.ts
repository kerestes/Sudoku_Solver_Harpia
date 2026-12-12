import { DLX } from './dlx'
import type { DLXNode, DLXOrder, DLXOptions, DLXResult, SolverStats } from './dlx'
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

  const search = new IterativeSudokuSearch(grid, size, order, maxSolutions, cancel, rng, startTime)
  while (search.step()) {
    // Avance la recherche d'une itération (un « pas ») à la fois.
  }
  return search.finish()
}

/**
 * Recherche Dancing Links non récursive pilotable pas à pas.
 *
 * Encapsule la structure de données DLX **propre** à une recherche (sa propre
 * matrice et sa propre pile) ainsi que l'exploration itérative. L'exploration
 * s'avance via {@link IterativeSudokuSearch.step} : chaque appel fait avancer
 * la recherche d'une itération du cycle principal (un choix de candidat +
 * éventuelle descente en profondeur, ou un retour en arrière), ou signale la
 * fin de la recherche (solution trouvée / espace épuisé / annulation).
 *
 * Cette granularité est ce qui permet au solveur parallèle (T04) d'interleave
 * deux recherches indépendantes : chaque instance possède sa propre matrice
 * DLX et sa propre pile et peut être avancée de façon alternée.
 */
export class IterativeSudokuSearch {
  /** Grille d'origine (tableau plat N², 0 = vide). */
  readonly grid: number[]
  /** Taille du Sudoku. */
  readonly size: number
  /**
   * Structure DLX propre à cette recherche (matrice indépendante).
   * Mise à null par {@link IterativeSudokuSearch.free} pour libérer les
   * ressources.
   */
  dlx: DLX | null
  /** Ordre d'exploration des candidats. */
  readonly order: DLXOrder
  /** Nombre de solutions à chercher. */
  readonly maxSolutions: number
  /** Consultée à chaque pas ; si true, la recherche s'arrête en 'cancelled'. */
  readonly cancel?: () => boolean
  /** Générateur aléatoire pour l'ordre 'random'. */
  readonly rng: () => number
  /** Horloge de départ (performance.now). */
  readonly startTime: number

  /** Solutions trouvées (tableau plat N² par solution). */
  solutions: number[][]
  /** Décisions couvertes, dans l'ordre. */
  assignment: { cell: number; value: number }[]
  /** Pile de frames. */
  stack: Frame[]
  /** Nombre de candidats choisis et couverts. */
  candidatesExplored = 0
  /** Nombre de retours en arrière. */
  backtracks = 0
  /** True si la recherche a été annulée. */
  cancelled = false
  /** True si la recherche est terminée (solution trouvée, espace épuisé ou annulation). */
  finished = false

  constructor(
    grid: number[],
    size: number,
    order: DLXOrder,
    maxSolutions: number,
    cancel: (() => boolean) | undefined,
    rng: () => number,
    startTime: number,
  ) {
    this.grid = grid
    this.size = size
    this.order = order
    this.maxSolutions = maxSolutions
    this.cancel = cancel
    this.rng = rng
    this.startTime = startTime
    // Matrice DLX indépendante de cette recherche.
    this.dlx = DLX.buildSudoku(grid, size)
    this.solutions = []
    this.assignment = []
    this.stack = []

    // Première décision (si la grille n'est pas déjà complète).
    if (this.dlx.root.R !== this.dlx.root) {
      const col = this.dlx.selectColumn()
      this.dlx.cover(col)
      this.stack.push({ col, rows: this.dlx.rowsInOrder(col, order, rng), index: 0, current: null })
    }
  }

  /**
   * Avance la recherche d'une itération du cycle principal (un « pas »).
   *
   * @returns `true` si la recherche peut continuer (un pas a été effectué),
   *   `false` si la recherche est terminée (solution trouvée, espace épuisé
   *   ou annulation).
   */
  step(): boolean {
    if (this.finished || this.cancelled || this.dlx === null) {
      return false
    }
    const dlx = this.dlx
    if (this.cancel?.()) {
      this.cancelled = true
      return false
    }

    if (dlx.root.R === dlx.root) {
      // Toutes les colonnes couvertes : solution trouvée.
      this.recordSolution()
      if (this.solutions.length >= this.maxSolutions) {
        // Recherche terminée : on restaure toute la pile.
        this.restoreAll()
        this.finished = true
        return false
      }
      // Poursuite : remonter la pile jusqu'à un frame avec un candidat suivant.
      let advanced = false
      while (this.stack.length > 0) {
        const frame = this.stack[this.stack.length - 1]
        if (frame.index < frame.rows.length) {
          this.advanceAndDescend(frame)
          advanced = true
          break
        }
        this.popFrame(frame)
        this.stack.pop()
      }
      if (!advanced) {
        this.finished = true
        return false
      }
      return true
    }

    // Pas de solution : le frame du haut est la colonne active ; on avance.
    const frame = this.stack[this.stack.length - 1]
    if (frame === undefined) {
      // Pile vide et colonnes restantes : recherche épuisée.
      this.finished = true
      return false
    }
    if (frame.index < frame.rows.length) {
      this.advanceAndDescend(frame)
      return true
    }
    // Plus de candidat pour ce frame : on remonte.
    this.popFrame(frame)
    this.stack.pop()
    return true
  }

  /** Statistiques au moment de l'appel. */
  get stats(): SolverStats {
    return {
      timeMs: Math.round(performance.now() - this.startTime),
      candidatesExplored: this.candidatesExplored,
      backtracks: this.backtracks,
    }
  }

  /** Statut courant de la recherche. */
  get status(): 'solved' | 'no-solution' | 'cancelled' {
    if (this.cancelled) {
      return 'cancelled'
    }
    if (this.solutions.length > 0) {
      return 'solved'
    }
    return 'no-solution'
  }

  /**
   * Termine la recherche et retourne le résultat final.
   *
   * Doit être appelé une fois que {@link IterativeSudokuSearch.step} a retourné
   * `false`. Le temps `timeMs` est mesuré jusqu'ici.
   */
  finish(): DLXResult {
    const status: 'solved' | 'no-solution' | 'cancelled' = this.status
    return {
      status,
      solutions: this.solutions.length > 0 ? this.solutions : null,
      stats: this.stats,
    }
  }

  /**
   * Libère les ressources de cette recherche : met à null la matrice DLX et
   * vide la pile et les solutions. À appeler une fois la recherche terminée,
   * en particulier pour la recherche interrompue par le solveur parallèle.
   */
  free(): void {
    this.dlx = null
    this.stack = []
    this.assignment = []
    this.solutions = []
  }

  /** Récupère la solution courante : valeurs données + décisions couvertes. */
  private recordSolution(): void {
    const solution = [...this.grid]
    for (const { cell, value } of this.assignment) {
      solution[cell] = value
    }
    this.solutions.push(solution)
  }

  /**
   * Avance le frame sur son prochain candidat : restore la ligne courante
   * (si elle existe), couvre la ligne suivante, puis descend en couvrant la
   * colonne la plus contrainte (et en poussant un nouveau frame) si des
   * colonnes restent.
   */
  private advanceAndDescend(frame: Frame): void {
    const dlx = this.dlx
    if (!dlx) {
      return
    }
    if (frame.current) {
      dlx.uncoverRow(frame.current, frame.col)
      this.backtracks++
      this.assignment.pop()
    }
    const row = frame.rows[frame.index++]
    dlx.coverRow(row, frame.col)
    this.candidatesExplored++
    this.assignment.push({ cell: row.cell, value: row.val })
    frame.current = row
    // Desse : si des colonnes restent, sélectionner la plus contrainte.
    if (dlx.root.R !== dlx.root) {
      const nextCol = dlx.selectColumn()
      dlx.cover(nextCol)
      this.stack.push({
        col: nextCol,
        rows: dlx.rowsInOrder(nextCol, this.order, this.rng),
        index: 0,
        current: null,
      })
    }
  }

  /** Abandonne un frame : restore sa ligne courante et sa colonne. */
  private popFrame(frame: Frame): void {
    const dlx = this.dlx
    if (!dlx) {
      return
    }
    if (frame.current) {
      dlx.uncoverRow(frame.current, frame.col)
      this.backtracks++
      this.assignment.pop()
    }
    dlx.uncover(frame.col)
  }

  /** Restaure toute la pile (utilisé à la fin de la recherche). */
  private restoreAll(): void {
    while (this.stack.length > 0) {
      const frame = this.stack.pop()
      if (frame) {
        this.popFrame(frame)
      }
    }
  }
}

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
