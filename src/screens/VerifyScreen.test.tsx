import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import VerifyScreen from './VerifyScreen'
import { loadPuzzles } from '../engine/puzzles'

/**
 * Faux Worker pour tester l'écran « Vérifier » sans navigateur : le moteur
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

const GRID_4X4_INVALID = '1134341223414123'
const GRID_4X4_NO_SOLUTION = '1230341041202304'
const GRID_4X4_UNIQUE = '1234341223014123'
const GRID_4X4_MULTI = '1234341200000000'

const SOLUTION_4X4_UNIQUE = [1, 2, 3, 4, 3, 4, 1, 2, 2, 3, 4, 1, 4, 1, 2, 3]

/** Deux solutions de GRID_4X4_MULTI (ordre renvoyé par `checkUniqueness`). */
const SOLUTIONS_4X4_MULTI: number[][] = [
  [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1],
  [1, 2, 3, 4, 3, 4, 1, 2, 2, 3, 4, 1, 4, 1, 2, 3],
]

/** Indices des cellules où les deux solutions de GRID_4X4_MULTI diffèrent. */
const DIFFERENCES_4X4_MULTI = [9, 11, 13, 15]

const STATS = { timeMs: 12, candidatesExplored: 45, backtracks: 3 }

function lastWorker(): FakeWorker {
  return FakeWorker.instances[FakeWorker.instances.length - 1]
}

/** Saisit une grille en saisie manuelle et l'applique. */
async function loadGrid(user: ReturnType<typeof userEvent.setup>, text: string): Promise<void> {
  const textarea = screen.getByRole('textbox', { name: 'Grille' })
  await user.type(textarea, text)
  await user.click(screen.getByRole('button', { name: 'Appliquer' }))
}

/** Clique sur « Vérifier » et simule le message de résultat du worker. */
function runVerification(message: unknown): void {
  screen.getByRole('button', { name: 'Vérifier' }).click()
  lastWorker().simulateMessage(message)
}

beforeEach(() => {
  globalThis.Worker = FakeWorker as unknown as typeof Worker
  FakeWorker.instances = []
})

afterEach(() => {
  delete (globalThis as Record<string, unknown>).Worker
  cleanup()
})

describe('VerifyScreen', () => {
  it('affiche les contrôles et les boutons désactivés sans grille', () => {
    render(<VerifyScreen />)

    expect(screen.getByRole('button', { name: 'Vérifier' })).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Vérifier' }) as HTMLButtonElement).disabled).toBe(
      true,
    )
    expect(
      (screen.getByRole('button', { name: 'Interrompre' }) as HTMLButtonElement).disabled,
    ).toBe(true)
    expect(screen.queryAllByTestId('sudoku-cell')).toHaveLength(0)
  })

  it('propose les dimensions 4×4, 9×9, 16×16 et 25×25', () => {
    render(<VerifyScreen />)

    const sizeSelect = screen.getByRole('combobox', { name: 'Dimension' }) as HTMLSelectElement
    expect(Array.from(sizeSelect.options).map((option) => option.value)).toEqual([
      'auto',
      '4',
      '9',
      '16',
      '25',
    ])
  })

  it('saisie d’une grille invalide → résultat « invalide » (conflits surlignés)', async () => {
    const user = userEvent.setup()
    render(<VerifyScreen />)

    await loadGrid(user, GRID_4X4_INVALID)
    runVerification({ status: 'invalid', solutions: null, stats: STATS, differences: null })

    await waitFor(() =>
      expect(
        screen.getByText('Grille invalide — les valeurs initiales contiennent des contradictions.'),
      ).toBeTruthy(),
    )
    // Les cellules en conflit sont surlignées sur la grille saisie.
    const cells = screen.getAllByTestId('sudoku-cell')
    expect(cells).toHaveLength(16)
    expect(cells[0].classList.contains('sudoku-cell--error')).toBe(true)
    expect(cells[1].classList.contains('sudoku-cell--error')).toBe(true)
    expect(cells[2].classList.contains('sudoku-cell--error')).toBe(false)
  })

  it('saisie d’une grille sans solution → résultat « aucune solution »', async () => {
    const user = userEvent.setup()
    render(<VerifyScreen />)

    await loadGrid(user, GRID_4X4_NO_SOLUTION)
    runVerification({ status: 'no-solution', solutions: null, stats: STATS, differences: null })

    await waitFor(() =>
      expect(
        screen.getByText('Aucune solution — le problème n’admet aucune solution complète.'),
      ).toBeTruthy(),
    )
    // La solution n'est pas affichée : seule la grille saisie reste visible.
    const cells = screen.getAllByTestId('sudoku-cell')
    expect(cells).toHaveLength(16)
    expect(cells.map((cell) => cell.getAttribute('data-value')).join('')).toBe(GRID_4X4_NO_SOLUTION)
  })

  it('saisie d’une grille à solution unique → résultat « unique » + solution affichée', async () => {
    const user = userEvent.setup()
    render(<VerifyScreen />)

    await loadGrid(user, GRID_4X4_UNIQUE)
    runVerification({
      status: 'unique',
      solutions: [SOLUTION_4X4_UNIQUE],
      stats: STATS,
      differences: null,
    })

    await waitFor(() =>
      expect(
        screen.getByText('Solution unique — le problème admet exactement une solution.'),
      ).toBeTruthy(),
    )
    // La solution trouvée est affichée.
    const cells = screen.getAllByTestId('sudoku-cell')
    expect(cells).toHaveLength(16)
    expect(cells.map((cell) => cell.getAttribute('data-value')).join('')).toBe(
      SOLUTION_4X4_UNIQUE.join(''),
    )
    // Le temps de la vérification est affiché.
    expect(screen.getByText('Vérification en 12 ms')).toBeTruthy()
  })

  it('saisie d’une grille à solutions multiples → résultat « multiples » + 2 solutions + différences en évidence', async () => {
    const user = userEvent.setup()
    render(<VerifyScreen />)

    await loadGrid(user, GRID_4X4_MULTI)
    runVerification({
      status: 'multiple',
      solutions: SOLUTIONS_4X4_MULTI,
      stats: STATS,
      differences: DIFFERENCES_4X4_MULTI,
    })

    await waitFor(() =>
      expect(
        screen.getByText('Solutions multiples — au moins deux solutions distinctes existent.'),
      ).toBeTruthy(),
    )
    // Les deux solutions sont affichées côte à côte.
    const cells = screen.getAllByTestId('sudoku-cell')
    expect(cells).toHaveLength(32)
    const first = cells.slice(0, 16)
    const second = cells.slice(16, 32)
    expect(first.map((cell) => cell.getAttribute('data-value')).join('')).toBe(
      SOLUTIONS_4X4_MULTI[0].join(''),
    )
    expect(second.map((cell) => cell.getAttribute('data-value')).join('')).toBe(
      SOLUTIONS_4X4_MULTI[1].join(''),
    )
    // Les cellules différentes sont mises en évidence dans les deux grilles.
    for (const index of DIFFERENCES_4X4_MULTI) {
      expect(first[index].classList.contains('sudoku-cell--diff')).toBe(true)
      expect(second[index].classList.contains('sudoku-cell--diff')).toBe(true)
    }
    // Les autres cellules ne sont pas en évidence.
    for (let i = 0; i < 16; i++) {
      if (!DIFFERENCES_4X4_MULTI.includes(i)) {
        expect(first[i].classList.contains('sudoku-cell--diff')).toBe(false)
        expect(second[i].classList.contains('sudoku-cell--diff')).toBe(false)
      }
    }
  })

  it('le bouton « Interrompre » appelle cancel et affiche un résultat non concluant', async () => {
    const user = userEvent.setup()
    render(<VerifyScreen />)

    await loadGrid(user, GRID_4X4_MULTI)
    await user.click(screen.getByRole('button', { name: 'Vérifier' }))
    const worker = lastWorker()

    await user.click(screen.getByRole('button', { name: 'Interrompre' }))

    expect(worker.lastMessage).toEqual({})
    worker.simulateMessage({ status: 'cancelled' })
    await waitFor(() =>
      expect(screen.getByText('Recherche interrompue — aucun résultat concluant')).toBeTruthy(),
    )
    // Le résultat interrompu n'est pas interprété comme absence de solution.
    expect(
      screen.queryByText('Aucune solution — le problème n’admet aucune solution complète.'),
    ).toBeNull()
  })

  it('réinitialise les résultats quand une nouvelle grille est appliquée', async () => {
    const user = userEvent.setup()
    render(<VerifyScreen />)

    await loadGrid(user, GRID_4X4_UNIQUE)
    runVerification({
      status: 'unique',
      solutions: [SOLUTION_4X4_UNIQUE],
      stats: STATS,
      differences: null,
    })
    await waitFor(() =>
      expect(
        screen.getByText('Solution unique — le problème admet exactement une solution.'),
      ).toBeTruthy(),
    )

    // La dimension détectée est 4×4 : on passe en 9×9 avant de saisir la nouvelle grille.
    const sizeSelect = screen.getByRole('combobox', { name: 'Dimension' }) as HTMLSelectElement
    await user.selectOptions(sizeSelect, '9')
    const textarea = screen.getByRole('textbox', { name: 'Grille' })
    const puzzle = loadPuzzles(9)[0]
    fireEvent.change(textarea, { target: { value: puzzle.grid } })
    await user.click(screen.getByRole('button', { name: 'Appliquer' }))

    expect(screen.getAllByTestId('sudoku-cell')).toHaveLength(81)
    expect(
      screen.queryByText('Solution unique — le problème admet exactement une solution.'),
    ).toBeNull()
  })
})
