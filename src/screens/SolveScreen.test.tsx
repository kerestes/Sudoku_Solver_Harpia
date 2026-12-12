import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import SolveScreen from './SolveScreen'
import { gridToString, parseGridString } from '../engine/parse'
import { loadPuzzles } from '../engine/puzzles'

/**
 * Faux Worker pour tester l'écran « Résoudre » sans navigateur : le moteur
 * réel s'exécute dans un vrai web worker (vérifié en intégration, T11).
 */
class FakeWorker {
  static instances: FakeWorker[] = []
  url: URL
  opts: { type: string }
  lastMessage: unknown = null
  terminated = false
  private onMessageHandler?: (e: { data?: unknown }) => void
  private onErrorHandler?: (e: { error?: Error }) => void

  constructor(url: URL, opts: { type: string }) {
    this.url = url
    this.opts = opts
    FakeWorker.instances.push(this)
  }

  postMessage(msg: unknown): void {
    this.lastMessage = msg
  }

  addEventListener(type: string, handler: (e: { data?: unknown; error?: Error }) => void): void {
    if (type === 'message') {
      this.onMessageHandler = handler
    }
    if (type === 'error') {
      this.onErrorHandler = handler
    }
  }

  removeEventListener(): void {}

  terminate(): void {
    this.terminated = true
  }

  /** Simule le worker qui renvoie un message. */
  simulateMessage(data: unknown): void {
    this.onMessageHandler?.({ data })
  }

  /** Simule le worker qui renvoie une erreur. */
  simulateError(error: Error): void {
    this.onErrorHandler?.({ error })
  }
}

const GRID_4X4 = '0132320000401020'
const SOLUTION_4X4 = [1, 2, 3, 4, 3, 4, 1, 2, 2, 3, 4, 1, 4, 1, 2, 3]
const STATS = { timeMs: 12, candidatesExplored: 45, backtracks: 3 }

const ALGORITHM_NAMES: Record<string, string> = {
  recursive: 'Dancing Links récursif',
  iterative: 'Dancing Links non récursif',
  parallel: 'Dancing Links parallèle non récursif',
}

function lastWorker(): FakeWorker {
  return FakeWorker.instances[FakeWorker.instances.length - 1]
}

/** Saisit une grille 4×4 en saisie manuelle et l'applique. */
async function loadGrid4x4(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  const textarea = screen.getByRole('textbox', { name: 'Grille' })
  await user.type(textarea, GRID_4X4)
  await user.click(screen.getByRole('button', { name: 'Appliquer' }))
}

beforeEach(() => {
  globalThis.Worker = FakeWorker as unknown as typeof Worker
  FakeWorker.instances = []
})

afterEach(() => {
  delete (globalThis as Record<string, unknown>).Worker
  cleanup()
})

describe('SolveScreen', () => {
  it('affiche les contrôles et les boutons désactivés sans grille', () => {
    render(<SolveScreen />)

    expect(screen.getByRole('button', { name: 'Résoudre' })).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Résoudre' }) as HTMLButtonElement).disabled).toBe(
      true,
    )
    expect(
      (screen.getByRole('button', { name: 'Interrompre' }) as HTMLButtonElement).disabled,
    ).toBe(true)
    expect(screen.queryAllByTestId('sudoku-cell')).toHaveLength(0)
  })

  it('saisie manuelle : une grille valide est parsée et affichée', async () => {
    const user = userEvent.setup()
    render(<SolveScreen />)

    await loadGrid4x4(user)

    const cells = screen.getAllByTestId('sudoku-cell')
    expect(cells).toHaveLength(16)
    expect(cells.map((cell) => Number(cell.getAttribute('data-value'))).join('')).toBe(GRID_4X4)
  })

  it('saisie manuelle : affiche une erreur si la grille est invalide', async () => {
    const user = userEvent.setup()
    render(<SolveScreen />)

    const textarea = screen.getByRole('textbox', { name: 'Grille' })
    await user.type(textarea, '12345')
    await user.click(screen.getByRole('button', { name: 'Appliquer' }))

    expect(screen.getByText('Dimension non reconnue : 4×4, 9×9, 16×16 ou 25×25.')).toBeTruthy()
    expect(screen.queryAllByTestId('sudoku-cell')).toHaveLength(0)
  })

  it('saisie manuelle : détecte la dimension automatiquement depuis le texte (16×16)', async () => {
    const user = userEvent.setup()
    render(<SolveScreen />)

    const puzzle = loadPuzzles(16)[0]
    const grid = parseGridString(puzzle.grid, 16)
    expect(grid).not.toBeNull()
    const text = gridToString(grid!)

    const textarea = screen.getByRole('textbox', { name: 'Grille' })
    fireEvent.change(textarea, { target: { value: text } })
    await user.click(screen.getByRole('button', { name: 'Appliquer' }))

    const cells = screen.getAllByTestId('sudoku-cell')
    expect(cells).toHaveLength(256)
    expect(cells.map((cell) => Number(cell.getAttribute('data-value'))).join(' ')).toBe(puzzle.grid)
  })

  it('chargement d\u2019une grille prédéfinie fonctionne', async () => {
    const user = userEvent.setup()
    render(<SolveScreen />)

    const sizeSelect = screen.getByRole('combobox', { name: 'Dimension' }) as HTMLSelectElement
    await user.selectOptions(sizeSelect, '4')
    await user.click(screen.getByRole('tab', { name: 'Prédéfinie' }))

    const puzzles = loadPuzzles(4)
    await user.click(screen.getByRole('button', { name: 'G1 · Normal' }))

    const cells = screen.getAllByTestId('sudoku-cell')
    expect(cells).toHaveLength(16)
    expect(cells.map((cell) => Number(cell.getAttribute('data-value'))).join('')).toBe(
      puzzles[0].grid,
    )
  })

  it('import d\u2019un fichier fonctionne', async () => {
    const user = userEvent.setup()
    render(<SolveScreen />)

    await user.click(screen.getByRole('tab', { name: 'Importer un fichier' }))
    const file = new File([GRID_4X4], 'grid.txt', { type: 'text/plain' })
    const input = screen.getByTestId('grid-input-file') as HTMLInputElement
    fireEvent.change(input, { target: { files: [file] } })

    await waitFor(() => expect(screen.getAllByTestId('sudoku-cell')).toHaveLength(16))
    const cells = screen.getAllByTestId('sudoku-cell')
    expect(cells.map((cell) => Number(cell.getAttribute('data-value'))).join('')).toBe(GRID_4X4)
  })

  it('lance la résolution avec chaque algorithme et affiche la solution et les statistiques', async () => {
    const user = userEvent.setup()
    render(<SolveScreen />)

    await loadGrid4x4(user)

    const algorithms = ['recursive', 'iterative', 'parallel'] as const
    for (let i = 0; i < algorithms.length; i++) {
      const algorithm = algorithms[i]
      await user.click(screen.getByRole('radio', { name: ALGORITHM_NAMES[algorithm] }))
      await user.click(screen.getByRole('button', { name: 'Résoudre' }))
      lastWorker().simulateMessage({ status: 'solved', solutions: [SOLUTION_4X4], stats: STATS })
      await waitFor(() => expect(screen.getAllByTestId('performance-row')).toHaveLength(i + 1))
    }

    // La solution est affichée.
    const cells = screen.getAllByTestId('sudoku-cell')
    expect(cells).toHaveLength(16)
    expect(cells.map((cell) => Number(cell.getAttribute('data-value'))).join('')).toBe(
      SOLUTION_4X4.join(''),
    )

    // Le tableau de comparaison est rempli après 3 exécutions.
    const rows = screen.getAllByTestId('performance-row')
    expect(rows).toHaveLength(3)
    expect(rows[0].textContent).toContain('Dancing Links récursif')
    expect(rows[0].textContent).toContain('Solution')
    expect(rows[0].textContent).toContain('12 ms')
    expect(rows[0].textContent).toContain('45')
    expect(rows[0].textContent).toContain('3')
    expect(rows[1].textContent).toContain('Dancing Links non récursif')
    expect(rows[2].textContent).toContain('Dancing Links parallèle non récursif')
  })

  it('affiche « aucune solution » quand le worker le signale', async () => {
    const user = userEvent.setup()
    render(<SolveScreen />)

    await loadGrid4x4(user)
    await user.click(screen.getByRole('button', { name: 'Résoudre' }))
    lastWorker().simulateMessage({ status: 'no-solution', solutions: null, stats: STATS })

    await waitFor(() => expect(screen.getByText('Aucune solution trouvée')).toBeTruthy())
    // La solution n'est pas affichée : seule la grille saisie reste visible.
    const cells = screen.getAllByTestId('sudoku-cell')
    expect(cells).toHaveLength(16)
    expect(cells.map((cell) => Number(cell.getAttribute('data-value'))).join('')).toBe(GRID_4X4)
  })

  it('le bouton « Interrompre » appelle cancel et affiche un résultat non concluant', async () => {
    const user = userEvent.setup()
    render(<SolveScreen />)

    await loadGrid4x4(user)
    await user.click(screen.getByRole('button', { name: 'Résoudre' }))
    const worker = lastWorker()

    await user.click(screen.getByRole('button', { name: 'Interrompre' }))

    expect(worker.lastMessage).toEqual({})
    worker.simulateMessage({ status: 'cancelled' })
    await waitFor(() =>
      expect(screen.getByText('Recherche interrompue — aucun résultat concluant')).toBeTruthy(),
    )
    // Le résultat interrompu n'est pas interprété comme absence de solution.
    expect(screen.queryByText('Aucune solution trouvée')).toBeNull()
  })

  it('réinitialise les résultats quand une nouvelle grille est appliquée', async () => {
    const user = userEvent.setup()
    render(<SolveScreen />)

    await loadGrid4x4(user)
    await user.click(screen.getByRole('button', { name: 'Résoudre' }))
    lastWorker().simulateMessage({ status: 'solved', solutions: [SOLUTION_4X4], stats: STATS })
    await waitFor(() => expect(screen.getAllByTestId('performance-row')).toHaveLength(1))

    // La dimension détectée est 4×4 : on passe en 9×9 avant de saisir la nouvelle grille.
    const sizeSelect = screen.getByRole('combobox', { name: 'Dimension' }) as HTMLSelectElement
    await user.selectOptions(sizeSelect, '9')
    const textarea = screen.getByRole('textbox', { name: 'Grille' })
    const puzzle = loadPuzzles(9)[0]
    fireEvent.change(textarea, { target: { value: puzzle.grid } })
    await user.click(screen.getByRole('button', { name: 'Appliquer' }))

    expect(screen.getAllByTestId('sudoku-cell')).toHaveLength(81)
    expect(screen.queryByTestId('performance-row')).toBeNull()
    expect(screen.queryByText('Solution trouvée')).toBeNull()
  })
})
