import { describe, expect, it } from 'vitest'
import { solveSudokuIterative } from './solverIterative'
import { solveSudokuRecursive } from './solverRecursive'
import { isValidGrid } from './sudoku'
import { regionSize } from './sizes'

/** Grille 4×4 valide (solution unique). */
const VALID_4x4 = [1, 2, 3, 4, 3, 4, 1, 2, 2, 3, 4, 1, 4, 1, 2, 3]

/** Grille 9×9 à solution unique (voir tasks/03-dancing-links-core.md). */
const GRID_9x9 = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 5, 6, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 3, 4, 0, 0, 0, 2, 3, 4, 5, 6, 7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 3, 4, 5, 0, 0, 2, 3, 4, 5, 6, 7, 8,
]

/** Solution connue (unique) de GRID_9x9. */
const SOLUTION_9x9 = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 4, 5, 6, 7, 8, 9, 1, 2, 3, 7, 8, 9, 1, 2, 3, 4, 5, 6, 2, 3, 4, 5, 6, 7,
  8, 9, 1, 5, 6, 7, 8, 9, 1, 2, 3, 4, 8, 9, 1, 2, 3, 4, 5, 6, 7, 3, 4, 5, 6, 7, 8, 9, 1, 2, 6, 7, 8,
  9, 1, 2, 3, 4, 5, 9, 1, 2, 3, 4, 5, 6, 7, 8,
]

/** Grille 4×4 sans solution (pas de conflit immédiat). */
const NO_SOLUTION_4x4 = [1, 2, 3, 0, 3, 4, 1, 0, 4, 1, 2, 0, 2, 3, 0, 4]

/** Grille 4×4 à solutions multiples. */
const MULTI_4x4 = [1, 2, 3, 4, 3, 4, 1, 2, 0, 0, 0, 0, 0, 0, 0, 0]

/**
 * Grille complète générée par le motif v(r,c) = (c + R*(r mod R) + (r div R)) mod N + 1.
 */
function fullGrid(size: number): number[] {
  const R = regionSize(size)
  const grid: number[] = []
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      grid.push(((c + R * (r % R) + Math.floor(r / R)) % size) + 1)
    }
  }
  return grid
}

/** Représentation compacte d'une liste de solutions, pour comparaison. */
function solutionsKey(solutions: number[][] | null): string {
  if (!solutions) {
    return 'null'
  }
  return solutions.map((s) => s.join('')).join('|')
}

describe('solveSudokuIterative', () => {
  it('résout une grille 4×4 à solution unique', () => {
    const r = solveSudokuIterative(VALID_4x4, 4)
    expect(r.status).toBe('solved')
    expect(r.solutions?.[0]).toEqual(VALID_4x4)
    expect(isValidGrid(r.solutions![0], 4)).toBe(true)
  })

  it('4×4 avec (2,2) supprimé : solution unique, (2,2) forcé à 4', () => {
    const grid = [...VALID_4x4]
    grid[10] = 0 // (2,2)
    const r = solveSudokuIterative(grid, 4)
    expect(r.status).toBe('solved')
    expect(r.solutions?.[0]?.[10]).toBe(4)
    expect(r.solutions?.[0]).toEqual(VALID_4x4)
  })

  it('résout la grille 9×9 et correspond à la solution connue', () => {
    const r = solveSudokuIterative(GRID_9x9, 9)
    expect(r.status).toBe('solved')
    expect(r.solutions?.[0]).toEqual(SOLUTION_9x9)
    expect(isValidGrid(r.solutions![0], 9)).toBe(true)
  })

  it('résout 16×16 et 25×25 (grille quasi complète) en respectant les valeurs données', () => {
    for (const size of [16, 25] as const) {
      const grid = fullGrid(size)
      grid[0] = 0
      grid[size * 3 + 3] = 0
      grid[size * (size - 1) + (size - 1)] = 0
      const r = solveSudokuIterative(grid, size)
      expect(r.status).toBe('solved')
      expect(isValidGrid(r.solutions![0], size)).toBe(true)
      expect(grid.every((v, i) => v === 0 || r.solutions![0][i] === v)).toBe(true)
    }
  })

  it('grille sans solution (4×4) → no-solution', () => {
    const r = solveSudokuIterative(NO_SOLUTION_4x4, 4)
    expect(r.status).toBe('no-solution')
    expect(r.solutions).toBe(null)
  })

  it('grille à solutions multiples : maxSolutions=2 → 2 solutions distinctes et valides', () => {
    const r = solveSudokuIterative(MULTI_4x4, 4, { maxSolutions: 2 })
    expect(r.status).toBe('solved')
    expect(r.solutions?.length).toBe(2)
    expect(r.solutions![0].join('')).not.toBe(r.solutions![1].join(''))
    expect(isValidGrid(r.solutions![0], 4)).toBe(true)
    expect(isValidGrid(r.solutions![1], 4)).toBe(true)
  })

  it('poursuit la recherche après la première solution (maxSolutions=10 → toutes les solutions)', () => {
    const r = solveSudokuIterative(MULTI_4x4, 4, { maxSolutions: 10 })
    expect(r.status).toBe('solved')
    // 4 solutions distinctes au total pour cette grille.
    expect(r.solutions?.length).toBe(4)
    const keys = new Set(r.solutions?.map((s) => s.join('')))
    expect(keys.size).toBe(4)
  })

  it('annulation coopérative (25×25 partiellement remplie) → cancelled', () => {
    const grid = fullGrid(25)
    for (let r = 0; r < 25; r++) {
      for (let c = 0; c < 25; c++) {
        if ((r + c) % 2 === 0) {
          grid[r * 25 + c] = 0
        }
      }
    }
    let steps = 0
    const cancel = () => {
      steps++
      return steps > 10
    }
    const r = solveSudokuIterative(grid, 25, { cancel })
    expect(r.status).toBe('cancelled')
    expect(r.solutions).toBe(null)
  })

  it('statistiques cohérentes : candidatesExplored > 0 si solution, backtracks ≥ 0', () => {
    const r = solveSudokuIterative(GRID_9x9, 9)
    expect(r.stats.candidatesExplored).toBeGreaterThan(0)
    expect(r.stats.backtracks).toBeGreaterThanOrEqual(0)
    expect(r.stats.timeMs).toBeGreaterThanOrEqual(0)
  })

  it('grille invalide (conflit / longueur / hors domaine) → no-solution', () => {
    const grid = [...VALID_4x4]
    grid[1] = 1
    expect(solveSudokuIterative(grid, 4).status).toBe('no-solution')
    expect(solveSudokuIterative([1, 2, 3], 4).status).toBe('no-solution')
    grid[0] = 9
    expect(solveSudokuIterative(grid, 4).status).toBe('no-solution')
  })

  it('ordre reverse et random résolvent la grille 9×9', () => {
    const r = solveSudokuIterative(GRID_9x9, 9, { order: 'reverse' })
    expect(r.status).toBe('solved')
    expect(r.solutions?.[0]).toEqual(SOLUTION_9x9)
    const r2 = solveSudokuIterative(GRID_9x9, 9, { order: 'random', rng: () => 0.5 })
    expect(r2.status).toBe('solved')
    expect(isValidGrid(r2.solutions![0], 9)).toBe(true)
  })

  it('résout 25×25 dans un délai raisonnable', () => {
    const grid = fullGrid(25)
    for (let r = 0; r < 25; r++) {
      for (let c = 0; c < 25; c++) {
        if ((r + c) % 3 === 0) {
          grid[r * 25 + c] = 0
        }
      }
    }
    const r = solveSudokuIterative(grid, 25)
    expect(r.status).toBe('solved')
    expect(r.stats.timeMs).toBeLessThan(5000)
  })
})

describe('récursif vs non récursif', () => {
  it('mêmes solutions sur les mêmes grilles, même ordre (forward)', () => {
    const grids: Array<[number[], number]> = [
      [VALID_4x4, 4],
      [GRID_9x9, 9],
      [NO_SOLUTION_4x4, 4],
      [MULTI_4x4, 4],
    ]
    for (const [grid, size] of grids) {
      const r = solveSudokuRecursive(grid, size, { maxSolutions: 3 })
      const i = solveSudokuIterative(grid, size, { maxSolutions: 3 })
      expect(r.status).toBe(i.status)
      expect(solutionsKey(r.solutions)).toBe(solutionsKey(i.solutions))
    }
  })

  it('mêmes solutions pour l’ordre reverse', () => {
    const r = solveSudokuRecursive(MULTI_4x4, 4, { order: 'reverse', maxSolutions: 5 })
    const i = solveSudokuIterative(MULTI_4x4, 4, { order: 'reverse', maxSolutions: 5 })
    expect(r.status).toBe(i.status)
    expect(solutionsKey(r.solutions)).toBe(solutionsKey(i.solutions))
  })

  it('mêmes solutions pour l’ordre random (rng fixe)', () => {
    const r = solveSudokuRecursive(MULTI_4x4, 4, {
      order: 'random',
      rng: () => 0.5,
      maxSolutions: 5,
    })
    const i = solveSudokuIterative(MULTI_4x4, 4, {
      order: 'random',
      rng: () => 0.5,
      maxSolutions: 5,
    })
    expect(r.status).toBe(i.status)
    expect(solutionsKey(r.solutions)).toBe(solutionsKey(i.solutions))
  })

  it('statistiques cohérentes entre les deux variantes (9×9)', () => {
    const r = solveSudokuRecursive(GRID_9x9, 9)
    const i = solveSudokuIterative(GRID_9x9, 9)
    expect(r.stats.candidatesExplored).toBe(i.stats.candidatesExplored)
    expect(r.stats.backtracks).toBe(i.stats.backtracks)
  })
})
