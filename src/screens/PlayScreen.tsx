import { useMemo, useState } from 'react'
import DifficultySelect from '../components/DifficultySelect'
import SudokuGrid from '../components/SudokuGrid'
import { parseGridString } from '../engine/parse'
import { getPuzzlesByDifficulty, type Puzzle, type PuzzleDifficulty } from '../engine/puzzles'
import { cellsInConflict, hasConflicts } from '../engine/sudoku'
import { type SudokuSize } from '../engine/sizes'

/**
 * Écran « Jouer » (T08).
 *
 * L'utilisateur choisit une dimension (9×9 ou 16×16) et une difficulté, puis
 * lance une partie : une grille prédéfinie aléatoire (solution unique) est
 * chargée via `getPuzzlesByDifficulty`. L'utilisateur remplit les cases libres
 * au clavier ou à la souris ; les valeurs initiales sont immuables. Les erreurs
 * (doublons ligne/colonne/région) sont surlignées en rouge en temps réel et la
 * complétion sans conflit est annoncée.
 *
 * État : la grille est un tableau plat `number[]` (0 = vide) et les cases
 * immuables (`given`) sont dérivées de la grille d'origine de la partie.
 */

const PLAY_SIZES: readonly SudokuSize[] = [9, 16]
const PLAY_DIFFICULTIES: readonly PuzzleDifficulty[] = ['facile', 'moyen', 'difficile', 'expert']
const SIZE_LABELS: Record<number, string> = { 9: '9×9', 16: '16×16' }

export default function PlayScreen() {
  const [size, setSize] = useState<SudokuSize>(9)
  const [difficulty, setDifficulty] = useState<PuzzleDifficulty>('facile')
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null)
  const [grid, setGrid] = useState<number[]>([])
  const [selected, setSelected] = useState<number | null>(null)

  /** Grille d'origine de la partie en cours (sources des cases immuables). */
  const initialGrid = useMemo(
    () => (puzzle ? (parseGridString(puzzle.grid, size) ?? null) : null),
    [puzzle, size],
  )
  const given = useMemo(
    () => (initialGrid ? initialGrid.map((value) => value !== 0) : undefined),
    [initialGrid],
  )

  /** Complétion : toutes les cases remplies et aucun conflit. */
  const isSolved = useMemo(() => {
    if (!puzzle || grid.length !== size * size) {
      return false
    }
    return grid.every((value) => value !== 0) && !hasConflicts(grid, size)
  }, [puzzle, grid, size])

  const conflicts = useMemo(
    () => (puzzle && grid.length === size * size ? cellsInConflict(grid, size) : new Set<number>()),
    [puzzle, grid, size],
  )

  /** Charge une grille prédéfinie aléatoire de la dimension + difficulté choisies. */
  const startGame = () => {
    const puzzles = getPuzzlesByDifficulty(size, difficulty)
    if (puzzles.length === 0) {
      return
    }
    const next = puzzles[Math.floor(Math.random() * puzzles.length)]
    const parsed = parseGridString(next.grid, size)
    if (!parsed) {
      return
    }
    setPuzzle(next)
    setGrid(parsed)
    setSelected(null)
  }

  /**
   * Change la dimension : une partie en cours est annulée (sa grille ne
   * correspond plus à la nouvelle dimension).
   */
  const handleChangeSize = (nextSize: SudokuSize) => {
    setSize(nextSize)
    if (puzzle) {
      setPuzzle(null)
      setGrid([])
      setSelected(null)
    }
  }

  /** Réinitialise la partie : recharge la grille d'origine. */
  const resetGame = () => {
    if (!puzzle) {
      return
    }
    const parsed = parseGridString(puzzle.grid, size)
    if (parsed) {
      setGrid(parsed)
      setSelected(null)
    }
  }

  const handleChange = (index: number, value: number) => {
    if (!puzzle || !initialGrid) {
      return
    }
    if (value < 0 || value > size) {
      return
    }
    setGrid((prev) => {
      // Une partie résolue ne se modifie plus.
      if (prev.length !== size * size || isSolved) {
        return prev
      }
      // Les cases initiales sont immuables.
      if (initialGrid[index] !== 0) {
        return prev
      }
      const next = [...prev]
      next[index] = value
      return next
    })
  }

  return (
    <section className="screen">
      <h2>Jouer</h2>

      <div className="play-controls">
        <div className="play-control">
          <label className="play-control__label" htmlFor="play-size">
            Dimension
          </label>
          <select
            id="play-size"
            className="play-control__select"
            value={size}
            onChange={(event) => handleChangeSize(Number(event.target.value) as SudokuSize)}
          >
            {PLAY_SIZES.map((s) => (
              <option key={s} value={s}>
                {SIZE_LABELS[s]}
              </option>
            ))}
          </select>
        </div>

        <DifficultySelect
          value={difficulty}
          onChange={setDifficulty}
          difficulties={PLAY_DIFFICULTIES}
        />

        <div className="play-actions">
          <button type="button" className="play-action play-action--primary" onClick={startGame}>
            Nouvelle partie
          </button>
          <button type="button" className="play-action" onClick={resetGame} disabled={!puzzle}>
            Réinitialiser
          </button>
        </div>
      </div>

      {puzzle ? (
        <>
          <SudokuGrid
            grid={grid}
            size={size}
            given={given}
            selected={selected}
            onSelect={setSelected}
            onChange={handleChange}
            conflicts={conflicts}
            readonly={isSolved}
          />
          <div className="play-status" role="status">
            {isSolved ? (
              <span className="play-status--success">Résolu !</span>
            ) : (
              <span className="play-status--hint">
                {conflicts.size > 0
                  ? `${conflicts.size} case(s) en conflit`
                  : 'Remplissez les cases vides. Clavier : flèches pour se déplacer, 1-9 (A-G en 16×16) pour saisir, Backspace pour effacer.'}
              </span>
            )}
          </div>
        </>
      ) : (
        <p className="screen-placeholder">
          Choisissez une dimension et une difficulté, puis cliquez sur « Nouvelle partie ».
        </p>
      )}
    </section>
  )
}
