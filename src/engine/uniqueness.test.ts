import { describe, expect, it } from 'vitest'
import { solveSudokuIterative } from './solverIterative'
import { isValidGrid } from './sudoku'
import { regionSize } from './sizes'
import { checkUniqueness } from './uniqueness'

/** Grille 4×4 invalide : la ligne 0 contient deux 1 (conflit immédiat). */
const INVALID_4x4 = [1, 1, 3, 4, 3, 4, 1, 2, 2, 3, 4, 1, 4, 1, 2, 3]

/** Grille 4×4 sans solution (pas de conflit immédiat). */
const NO_SOLUTION_4x4 = [1, 2, 3, 0, 3, 4, 1, 0, 4, 1, 2, 0, 2, 3, 0, 4]

/** Grille 4×4 à solution unique ((2,2) forcé à 4). */
const UNIQUE_4x4 = [1, 2, 3, 4, 3, 4, 1, 2, 2, 3, 0, 1, 4, 1, 2, 3]
/** Solution connue de UNIQUE_4x4. */
const UNIQUE_4x4_SOLUTION = [1, 2, 3, 4, 3, 4, 1, 2, 2, 3, 4, 1, 4, 1, 2, 3]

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

describe('checkUniqueness', () => {
  it('grille invalide (conflit immédiat) → invalid, sans recherche', () => {
    const r = checkUniqueness(INVALID_4x4, 4)
    expect(r.result).toBe('invalid')
    expect(r.solutions).toBe(null)
    expect(r.differences).toBe(null)
    expect(r.stats).toEqual({ timeMs: 0, candidatesExplored: 0, backtracks: 0 })
  })

  it('grille sans solution → no-solution', () => {
    const r = checkUniqueness(NO_SOLUTION_4x4, 4)
    expect(r.result).toBe('no-solution')
    expect(r.solutions).toBe(null)
    expect(r.differences).toBe(null)
    expect(r.stats.timeMs).toBeGreaterThanOrEqual(0)
    expect(r.stats.candidatesExplored).toBeGreaterThanOrEqual(0)
    expect(r.stats.backtracks).toBeGreaterThanOrEqual(0)
  })

  it('grille à solution unique → unique, une seule solution renvoyée', () => {
    const r = checkUniqueness(UNIQUE_4x4, 4)
    expect(r.result).toBe('unique')
    expect(r.solutions?.length).toBe(1)
    expect(r.solutions?.[0]).toEqual(UNIQUE_4x4_SOLUTION)
    expect(isValidGrid(r.solutions![0], 4)).toBe(true)
    expect(r.differences).toBe(null)
  })

  it('grille complète et valide → unique', () => {
    const grid = fullGrid(4)
    const r = checkUniqueness(grid, 4)
    expect(r.result).toBe('unique')
    expect(r.solutions?.[0]).toEqual(grid)
    expect(r.differences).toBe(null)
  })

  it('grille à solutions multiples → multiple, 2 solutions distinctes et valides', () => {
    const r = checkUniqueness(MULTI_4x4, 4)
    expect(r.result).toBe('multiple')
    expect(r.solutions?.length).toBe(2)
    const [s1, s2] = r.solutions!
    expect(isValidGrid(s1, 4)).toBe(true)
    expect(isValidGrid(s2, 4)).toBe(true)
    expect(s1.join('')).not.toBe(s2.join(''))
  })

  it('pour « multiple », differences correspond aux cellules où les 2 solutions diffèrent', () => {
    const r = checkUniqueness(MULTI_4x4, 4)
    expect(r.result).toBe('multiple')
    const [s1, s2] = r.solutions!
    const expectedDifferences: number[] = []
    for (let i = 0; i < s1.length; i++) {
      if (s1[i] !== s2[i]) {
        expectedDifferences.push(i)
      }
    }
    expect(expectedDifferences.length).toBeGreaterThan(0)
    expect(r.differences).toEqual(expectedDifferences)
  })

  it('la recherche s\'arrête dès la 2e solution (pas de comptage complet)', () => {
    const r = checkUniqueness(MULTI_4x4, 4)
    const full = solveSudokuIterative(MULTI_4x4, 4, { maxSolutions: 10 })
    // La grille possède 4 solutions : la recherche limitée à 2 explore moins.
    expect(full.solutions?.length).toBe(4)
    expect(r.stats.candidatesExplored).toBeLessThan(full.stats.candidatesExplored)
  })

  it('annulation coopérative (25×25) → cancelled, jamais interprété comme absence de solution', () => {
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
    const r = checkUniqueness(grid, 25, { cancel })
    expect(r.result).toBe('cancelled')
    expect(r.solutions).toBe(null)
    expect(r.differences).toBe(null)
  })

  it('statistiques renvoyées et cohérentes pour chaque résultat de recherche', () => {
    const grids: Array<[number[], number]> = [
      [NO_SOLUTION_4x4, 4],
      [UNIQUE_4x4, 4],
      [MULTI_4x4, 4],
    ]
    for (const [grid, size] of grids) {
      const r = checkUniqueness(grid, size)
      expect(r.stats.timeMs).toBeGreaterThanOrEqual(0)
      expect(r.stats.candidatesExplored).toBeGreaterThanOrEqual(0)
      expect(r.stats.backtracks).toBeGreaterThanOrEqual(0)
    }
  })
})
