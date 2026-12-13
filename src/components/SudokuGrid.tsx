import { regionSize } from '../engine/sizes'
import { cellsInConflict } from '../engine/sudoku'

/**
 * Composant de grille de Sudoku réutilisable.
 *
 * Affiche la grille, gère la sélection des cases et la saisie des valeurs.
 * Utilisé par l'écran « Jouer » (T08) en mode édition, et par les écrans
 * « Résoudre » (T09) et « Vérifier » (T10) en mode lecture seule
 * (`readonly`).
 *
 * Schéma de saisie au clavier (la sélection suit la dernière case cliquée
 * ou déplacée) :
 * - La grille elle-même est focusable (Tab) : tant qu'aucune case n'est
 *   sélectionnée, la première flèche sélectionne la case supérieure gauche
 *   puis se déplace dans la direction demandée.
 * - Flèches ← → ↑ ↓ : déplacer la sélection de case en case (avec repli à
 *   la frontière de la grille).
 * - Touches numériques 1-9 : saisir la valeur 1-9 dans la case sélectionnée.
 * - Pour 16×16 : touches A-G (majuscules ou minuscules) pour les valeurs 10-16.
 * - Backspace / Suppr : effacer la case sélectionnée.
 *
 * Détection des erreurs : une case dont la valeur est en doublon dans sa
 * ligne, sa colonne ou sa région est surlignée en rouge (classe
 * `sudoku-cell--error`), en temps réel.
 */

export interface SudokuGridProps {
  /** Grille plate de longueur N² : `0` = case vide, sinon `1..N`. */
  grid: number[]
  /** Taille du Sudoku (4, 9, 16 ou 25). */
  size: number
  /**
   * Cases immuables (valeurs initiales), tableau booléen de longueur N².
   * Si `undefined`, aucune case n'est immuable.
   */
  given?: boolean[]
  /** Index de la case sélectionnée (0..N²-1), ou `null` si aucune. */
  selected?: number | null
  /** Appelé lorsque l'utilisateur sélectionne une case. */
  onSelect?: (index: number) => void
  /** Appelé lorsque l'utilisateur modifie la valeur d'une case (`0` = effacer). */
  onChange?: (index: number, value: number) => void
  /**
   * Indices des cases en conflit. Si omis, calculé automatiquement depuis la
   * grille via `cellsInConflict`.
   */
  conflicts?: Set<number>
  /**
   * Indices des cases à mettre en évidence (différences entre deux solutions,
   * écran « Vérifier »). Si omis, aucune case n'est mise en évidence.
   */
  highlights?: Set<number>
  /**
   * Mode lecture seule : aucune sélection ni modification possible
   * (affichage de solutions, écrans « Résoudre » / « Vérifier »).
   */
  readonly?: boolean
}

export default function SudokuGrid({
  grid,
  size,
  given,
  selected,
  onSelect,
  onChange,
  conflicts,
  highlights,
  readonly,
}: SudokuGridProps) {
  const R = regionSize(size)
  // Le calcul est trivial pour N ≤ 25 ; la prop `conflicts` (lorsqu'elle est
  // fournie) permet de le partager avec l'écran parent.
  const conflictSet = conflicts ?? cellsInConflict(grid, size)
  const highlightSet = highlights ?? new Set<number>()

  const isGiven = (index: number) => given?.[index] ?? false

  const handleSelect = (index: number) => {
    if (readonly || isGiven(index)) {
      return
    }
    onSelect?.(index)
  }

  const handleChangeAt = (index: number, value: number) => {
    if (readonly || isGiven(index)) {
      return
    }
    onChange?.(index, value)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (readonly) {
      return
    }
    const key = event.key

    if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown') {
      event.preventDefault()
      // Aucune case sélectionnée : la première flèche sélectionne la case
      // supérieure gauche, puis le déplacement dans la direction demandée.
      const current = selected ?? 0
      const r = Math.floor(current / size)
      const c = current % size
      let nr = r
      let nc = c
      if (key === 'ArrowLeft') {
        nc = (c - 1 + size) % size
      } else if (key === 'ArrowRight') {
        nc = (c + 1) % size
      } else if (key === 'ArrowUp') {
        nr = (r - 1 + size) % size
      } else if (key === 'ArrowDown') {
        nr = (r + 1) % size
      }
      onSelect?.(nr * size + nc)
      return
    }
    if (selected == null) {
      return
    }
    if (key === 'Backspace' || key === 'Delete') {
      event.preventDefault()
      handleChangeAt(selected, 0)
    } else if (/^[1-9]$/.test(key)) {
      handleChangeAt(selected, Number(key))
    } else if (size > 9 && /^[a-g]$/i.test(key)) {
      // 16×16 : A-G pour les valeurs 10-16
      handleChangeAt(selected, 10 + (key.toLowerCase().charCodeAt(0) - 97))
    }
  }

  return (
    <div
      className={size > 9 ? 'sudoku-grid sudoku-grid--wide' : 'sudoku-grid'}
      style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}
      onKeyDown={handleKeyDown}
      tabIndex={readonly ? -1 : 0}
      aria-label={`Grille de Sudoku ${size}×${size}`}
    >
      {grid.map((value, index) => {
        const r = Math.floor(index / size)
        const c = index % size
        const isGivenCell = isGiven(index)
        const classes = [
          'sudoku-cell',
          isGivenCell ? 'sudoku-cell--given' : '',
          selected === index ? 'sudoku-cell--selected' : '',
          conflictSet.has(index) ? 'sudoku-cell--error' : '',
          highlightSet.has(index) ? 'sudoku-cell--diff' : '',
          c + 1 < size && (c + 1) % R === 0 ? 'sudoku-cell--region-right' : '',
          r + 1 < size && (r + 1) % R === 0 ? 'sudoku-cell--region-bottom' : '',
        ].filter(Boolean)
        return (
          <button
            key={index}
            type="button"
            className={classes.join(' ')}
            data-testid="sudoku-cell"
            data-index={index}
            data-value={value}
            data-given={isGivenCell ? 'true' : undefined}
            tabIndex={selected === index ? 0 : -1}
            aria-label={`Case ligne ${r + 1}, colonne ${c + 1} : ${value === 0 ? 'vide' : String(value)}`}
            disabled={readonly}
            onClick={() => handleSelect(index)}
          >
            {value === 0 ? '' : value}
          </button>
        )
      })}
    </div>
  )
}
