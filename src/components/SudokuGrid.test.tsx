import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, afterEach, vi } from 'vitest'
import SudokuGrid from './SudokuGrid'

afterEach(() => {
  cleanup()
})

describe('SudokuGrid', () => {
  it('affiche N² cases avec leurs valeurs', () => {
    const grid = new Array(81).fill(0)
    grid[10] = 4
    grid[80] = 9
    render(<SudokuGrid grid={grid} size={9} />)

    const cells = screen.getAllByTestId('sudoku-cell')
    expect(cells).toHaveLength(81)
    expect(cells[10].getAttribute('data-value')).toBe('4')
    expect(cells[10].textContent).toBe('4')
    expect(cells[80].getAttribute('data-value')).toBe('9')
    expect(cells[0].getAttribute('data-value')).toBe('0')
    expect(cells[0].textContent).toBe('')
  })

  it('sélectionne la case cliquée et ignore les cases initiales', async () => {
    const onSelect = vi.fn()
    const grid = new Array(81).fill(0)
    grid[5] = 3
    render(
      <SudokuGrid
        grid={grid}
        size={9}
        given={grid.map((value) => value !== 0)}
        onSelect={onSelect}
      />,
    )

    const cells = screen.getAllByTestId('sudoku-cell')
    await userEvent.click(cells[4])
    expect(onSelect).toHaveBeenCalledWith(4)
    await userEvent.click(cells[5])
    expect(onSelect).not.toHaveBeenCalledWith(5)
  })

  it('saisit la valeur au clavier dans la case sélectionnée (chiffres, Backspace)', async () => {
    const onChange = vi.fn()
    render(<SudokuGrid grid={new Array(81).fill(0)} size={9} selected={4} onChange={onChange} />)

    const cells = screen.getAllByTestId('sudoku-cell')
    cells[4].focus()
    await userEvent.keyboard('7')
    expect(onChange).toHaveBeenCalledWith(4, 7)
    cells[4].focus()
    await userEvent.keyboard('{Backspace}')
    expect(onChange).toHaveBeenLastCalledWith(4, 0)
  })

  it('mappe les touches A-G aux valeurs 10-16 en 16×16', async () => {
    const onChange = vi.fn()
    render(<SudokuGrid grid={new Array(256).fill(0)} size={16} selected={0} onChange={onChange} />)

    const cells = screen.getAllByTestId('sudoku-cell')
    cells[0].focus()
    await userEvent.keyboard('a')
    expect(onChange).toHaveBeenCalledWith(0, 10)
    cells[0].focus()
    await userEvent.keyboard('G')
    expect(onChange).toHaveBeenLastCalledWith(0, 16)
  })

  it('déplace la sélection avec les flèches (avec repli à la frontière)', async () => {
    const onSelect = vi.fn()
    render(<SudokuGrid grid={new Array(81).fill(0)} size={9} selected={0} onSelect={onSelect} />)

    const cells = screen.getAllByTestId('sudoku-cell')
    cells[0].focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(onSelect).toHaveBeenLastCalledWith(1)
    cells[0].focus()
    await userEvent.keyboard('{ArrowLeft}')
    expect(onSelect).toHaveBeenLastCalledWith(8) // repli : colonne 0 → colonne 8
    cells[0].focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(onSelect).toHaveBeenLastCalledWith(9)
    cells[0].focus()
    await userEvent.keyboard('{ArrowUp}')
    expect(onSelect).toHaveBeenLastCalledWith(72) // repli : ligne 0 → ligne 8
  })

  it('ne modifie pas les cases initiales au clavier', async () => {
    const onChange = vi.fn()
    const grid = new Array(81).fill(0)
    grid[5] = 3
    render(
      <SudokuGrid
        grid={grid}
        size={9}
        given={grid.map((value) => value !== 0)}
        selected={5}
        onChange={onChange}
      />,
    )

    const cells = screen.getAllByTestId('sudoku-cell')
    cells[5].focus()
    await userEvent.keyboard('9')
    cells[5].focus()
    await userEvent.keyboard('{Backspace}')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('mode lecture seule : aucune sélection, aucune modification', async () => {
    const onSelect = vi.fn()
    const onChange = vi.fn()
    render(
      <SudokuGrid
        grid={new Array(81).fill(0)}
        size={9}
        selected={0}
        readonly
        onSelect={onSelect}
        onChange={onChange}
      />,
    )

    const cells = screen.getAllByTestId('sudoku-cell') as HTMLButtonElement[]
    expect(cells[0].disabled).toBe(true)
    await userEvent.click(cells[0])
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('surligne en rouge les cases dont la valeur est en conflit', () => {
    const grid = new Array(81).fill(0)
    grid[0] = 5
    grid[1] = 5 // doublon en ligne
    render(<SudokuGrid grid={grid} size={9} />)

    const cells = screen.getAllByTestId('sudoku-cell')
    expect(cells[0].classList.contains('sudoku-cell--error')).toBe(true)
    expect(cells[1].classList.contains('sudoku-cell--error')).toBe(true)
    expect(cells[2].classList.contains('sudoku-cell--error')).toBe(false)
  })

  it('utilise le prop `conflicts` s’il est fourni', () => {
    render(<SudokuGrid grid={new Array(81).fill(0)} size={9} conflicts={new Set([3])} />)

    const cells = screen.getAllByTestId('sudoku-cell')
    expect(cells[3].classList.contains('sudoku-cell--error')).toBe(true)
    expect(cells[0].classList.contains('sudoku-cell--error')).toBe(false)
  })
})
