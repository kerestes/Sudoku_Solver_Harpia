import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import PlayScreen from './PlayScreen'
import { parseGridString } from '../engine/parse'
import { getPuzzlesByDifficulty } from '../engine/puzzles'

/**
 * Pour un comportement déterministe, `Math.random` est forcé à retourner 0 :
 * « Nouvelle partie » charge alors toujours la première grille de la liste
 * de la difficulté sélectionnée.
 */
const originalRandom = Math.random

beforeEach(() => {
  Math.random = () => 0
})

afterEach(() => {
  Math.random = originalRandom
  cleanup()
})

describe('PlayScreen', () => {
  it('affiche les contrôles et aucune grille avant le début de partie', () => {
    render(<PlayScreen />)

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeTruthy()
    expect(
      (screen.getByRole('button', { name: 'Réinitialiser' }) as HTMLButtonElement).disabled,
    ).toBe(true)
    expect(screen.queryAllByTestId('sudoku-cell')).toHaveLength(0)
  })

  it('affiche les deux dimensions et les quatre difficultés', () => {
    render(<PlayScreen />)

    const sizeSelect = screen.getByRole('combobox', { name: 'Dimension' }) as HTMLSelectElement
    expect(Array.from(sizeSelect.options).map((option) => option.textContent)).toEqual([
      '9×9',
      '16×16',
    ])

    const difficultySelect = screen.getByRole('combobox', {
      name: 'Difficulté',
    }) as HTMLSelectElement
    expect(Array.from(difficultySelect.options).map((option) => option.textContent)).toEqual([
      'Facile',
      'Moyen',
      'Difficile',
      'Expert',
    ])
  })

  it('charge la grille au clic sur « Nouvelle partie » (9×9)', async () => {
    const user = userEvent.setup()
    render(<PlayScreen />)

    await user.click(screen.getByRole('button', { name: 'Nouvelle partie' }))

    const cells = screen.getAllByTestId('sudoku-cell')
    expect(cells).toHaveLength(81)

    const values = cells.map((cell) => Number(cell.getAttribute('data-value')))
    const puzzles = getPuzzlesByDifficulty(9, 'facile')
    expect(puzzles.some((puzzle) => values.join('') === puzzle.grid)).toBe(true)
  })

  it('charge la grille au clic sur « Nouvelle partie » (16×16)', async () => {
    const user = userEvent.setup()
    render(<PlayScreen />)

    const sizeSelect = screen.getByRole('combobox', { name: 'Dimension' })
    await user.selectOptions(sizeSelect, '16')
    await user.click(screen.getByRole('button', { name: 'Nouvelle partie' }))

    const cells = screen.getAllByTestId('sudoku-cell')
    expect(cells).toHaveLength(256)

    const values = cells.map((cell) => Number(cell.getAttribute('data-value')))
    const puzzles = getPuzzlesByDifficulty(16, 'facile')
    expect(puzzles.some((puzzle) => values.join(' ') === puzzle.grid)).toBe(true)
  })

  it('annule la partie en cours si la dimension change', async () => {
    const user = userEvent.setup()
    render(<PlayScreen />)

    await user.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
    expect(screen.getAllByTestId('sudoku-cell')).toHaveLength(81)

    const sizeSelect = screen.getByRole('combobox', { name: 'Dimension' }) as HTMLSelectElement
    await user.selectOptions(sizeSelect, '16')

    expect(screen.queryAllByTestId('sudoku-cell')).toHaveLength(0)
    expect(
      (screen.getByRole('button', { name: 'Réinitialiser' }) as HTMLButtonElement).disabled,
    ).toBe(true)
  })

  it('ne modifie pas les cases initiales (indices)', async () => {
    const user = userEvent.setup()
    render(<PlayScreen />)

    await user.click(screen.getByRole('button', { name: 'Nouvelle partie' }))

    const puzzle = getPuzzlesByDifficulty(9, 'facile')[0]
    const grid = parseGridString(puzzle.grid, 9)
    expect(grid).not.toBeNull()
    const initial = grid!

    const cells = screen.getAllByTestId('sudoku-cell')
    const givenIndex = initial.findIndex((value) => value !== 0)
    const givenCell = cells[givenIndex]
    expect(givenCell.getAttribute('data-given')).toBe('true')
    expect(givenCell.getAttribute('data-value')).toBe(String(initial[givenIndex]))

    // Une case libre reste sélectionnée au clic sur une case initiale.
    const emptyIndex = initial.findIndex((value) => value === 0)
    await user.click(cells[emptyIndex])
    expect(cells[emptyIndex].classList.contains('sudoku-cell--selected')).toBe(true)
    await user.click(givenCell)
    expect(cells[emptyIndex].classList.contains('sudoku-cell--selected')).toBe(true)
    expect(givenCell.classList.contains('sudoku-cell--selected')).toBe(false)

    // Saisir une valeur n'affecte pas la case initiale.
    await user.keyboard('5')
    expect(givenCell.getAttribute('data-value')).toBe(String(initial[givenIndex]))
  })

  it('surligne en rouge la case dont la valeur crée un conflit', async () => {
    const user = userEvent.setup()
    render(<PlayScreen />)

    await user.click(screen.getByRole('button', { name: 'Nouvelle partie' }))

    const puzzle = getPuzzlesByDifficulty(9, 'facile')[0]
    const grid = parseGridString(puzzle.grid, 9)
    expect(grid).not.toBeNull()
    const initial = grid!

    // Une case libre de la ligne d'une valeur initiale.
    let emptyIndex = -1
    let conflictValue = 0
    for (let r = 0; r < 9 && emptyIndex === -1; r++) {
      const row = initial.slice(r * 9, r * 9 + 9)
      const givenValue = row.find((value) => value !== 0)
      if (!givenValue) {
        continue
      }
      const emptyInRow = row.findIndex((value) => value === 0)
      if (emptyInRow !== -1) {
        emptyIndex = r * 9 + emptyInRow
        conflictValue = givenValue
      }
    }
    expect(emptyIndex).toBeGreaterThanOrEqual(0)

    const cells = screen.getAllByTestId('sudoku-cell')
    await user.click(cells[emptyIndex])
    await user.keyboard(String(conflictValue))

    expect(cells[emptyIndex].getAttribute('data-value')).toBe(String(conflictValue))
    expect(cells[emptyIndex].classList.contains('sudoku-cell--error')).toBe(true)
  })

  it('affiche le message de succès quand la grille est remplie sans conflit', async () => {
    const user = userEvent.setup()
    render(<PlayScreen />)

    await user.click(screen.getByRole('button', { name: 'Nouvelle partie' }))

    const puzzle = getPuzzlesByDifficulty(9, 'facile')[0]
    const initial = parseGridString(puzzle.grid, 9)
    expect(initial).not.toBeNull()
    const solution = parseGridString(puzzle.solution, 9)
    expect(solution).not.toBeNull()

    const cells = screen.getAllByTestId('sudoku-cell')
    for (let i = 0; i < cells.length; i++) {
      if (initial![i] !== 0) {
        continue
      }
      await user.click(cells[i])
      await user.keyboard(String(solution![i]))
    }

    expect(screen.getByText('Résolu !')).toBeTruthy()
  })

  it('réinitialise la partie en rechargeant la grille d’origine', async () => {
    const user = userEvent.setup()
    render(<PlayScreen />)

    await user.click(screen.getByRole('button', { name: 'Nouvelle partie' }))

    const puzzle = getPuzzlesByDifficulty(9, 'facile')[0]
    const grid = parseGridString(puzzle.grid, 9)
    expect(grid).not.toBeNull()
    const initial = grid!

    const cells = screen.getAllByTestId('sudoku-cell')
    const emptyIndex = initial.findIndex((value) => value === 0)
    await user.click(cells[emptyIndex])
    await user.keyboard('1')
    expect(cells[emptyIndex].getAttribute('data-value')).toBe('1')

    await user.click(screen.getByRole('button', { name: 'Réinitialiser' }))

    const cellsAfter = screen.getAllByTestId('sudoku-cell')
    expect(cellsAfter[emptyIndex].getAttribute('data-value')).toBe('0')
  })
})
