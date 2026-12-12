import { describe, expect, it } from 'vitest'
import { executeRequest } from './solveWorker'
import type { RunRequest } from './protocol'
import { isValidGrid } from '../engine/sudoku'

/** Grille 4×4 à solution unique. */
const VALID_4x4 = [1, 2, 3, 4, 3, 4, 1, 2, 2, 3, 4, 1, 4, 1, 2, 3]

/** Grille 9×9 à solution unique (identique à celle de src/engine/solverIterative.test.ts). */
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

/** Grille 4×4 sans solution. */
const NO_SOLUTION_4x4 = [1, 2, 3, 0, 3, 4, 1, 0, 4, 1, 2, 0, 2, 3, 0, 4]

/** Grille 4×4 invalide (conflit immédiat). */
const INVALID_4x4 = [1, 1, 3, 4, 3, 4, 1, 2, 2, 3, 4, 1, 4, 1, 2, 3]

/** Grille 4×4 à solutions multiples. */
const MULTI_4x4 = [1, 2, 3, 4, 3, 4, 1, 2, 0, 0, 0, 0, 0, 0, 0, 0]

/** Demande de résolution standard. */
function makeRequest(
  grid: number[],
  size: number,
  algorithm: 'recursive' | 'iterative' | 'parallel' | 'uniqueness',
): RunRequest {
  return { algorithm, grid, size }
}

describe('executeRequest (worker)', () => {
  it('récursif : résout une grille 4×4', async () => {
    const r = await executeRequest(makeRequest(VALID_4x4, 4, 'recursive'), () => false)
    expect(r.status).toBe('solved')
    expect(r.solutions?.[0]).toEqual(VALID_4x4)
    expect(isValidGrid(r.solutions![0], 4)).toBe(true)
  })

  it('récursif : résout la grille 9×9', async () => {
    const r = await executeRequest(makeRequest(GRID_9x9, 9, 'recursive'), () => false)
    expect(r.status).toBe('solved')
    expect(r.solutions?.[0]).toEqual(SOLUTION_9x9)
  })

  it('itératif : résout la grille 9×9', async () => {
    const r = await executeRequest(makeRequest(GRID_9x9, 9, 'iterative'), () => false)
    expect(r.status).toBe('solved')
    expect(r.solutions?.[0]).toEqual(SOLUTION_9x9)
  })

  it('parallèle : résout la grille 9×9', async () => {
    const r = await executeRequest(makeRequest(GRID_9x9, 9, 'parallel'), () => false)
    expect(r.status).toBe('solved')
    expect(r.solutions?.[0]).toEqual(SOLUTION_9x9)
  })

  it('récursif : grille sans solution → no-solution', async () => {
    const r = await executeRequest(makeRequest(NO_SOLUTION_4x4, 4, 'recursive'), () => false)
    expect(r.status).toBe('no-solution')
    expect(r.solutions).toBe(null)
  })

  it('uniqueness : solution unique → unique', async () => {
    const r = await executeRequest(makeRequest(VALID_4x4, 4, 'uniqueness'), () => false)
    expect(r.status).toBe('unique')
    expect(r.solutions?.length).toBe(1)
    expect(r.differences).toBe(null)
  })

  it('uniqueness : solutions multiples → multiple avec différences', async () => {
    const r = await executeRequest(makeRequest(MULTI_4x4, 4, 'uniqueness'), () => false)
    expect(r.status).toBe('multiple')
    expect(r.solutions?.length).toBe(2)
    expect(r.differences?.length).toBeGreaterThan(0)
  })

  it('uniqueness : grille invalide → invalid', async () => {
    const r = await executeRequest(makeRequest(INVALID_4x4, 4, 'uniqueness'), () => false)
    expect(r.status).toBe('invalid')
    expect(r.solutions).toBe(null)
  })

  it('uniqueness : grille sans solution → no-solution', async () => {
    const r = await executeRequest(makeRequest(NO_SOLUTION_4x4, 4, 'uniqueness'), () => false)
    expect(r.status).toBe('no-solution')
    expect(r.solutions).toBe(null)
  })

  it('annulation coopérative : tous les algorithmes renvoient cancelled si le flag passe à true', async () => {
    for (const algorithm of ['recursive', 'iterative', 'parallel', 'uniqueness'] as const) {
      let calls = 0
      const cancel = () => {
        calls++
        // Interrompre après quelques points de décision (la recherche est bien en cours).
        return calls >= 5
      }
      const r = await executeRequest(makeRequest(GRID_9x9, 9, algorithm), cancel)
      expect(r.status).toBe('cancelled')
      expect(r.solutions).toBe(null)
    }
  })

  it('annulation coopérative : une recherche interrompue ne doit pas rapporter de solutions', async () => {
    let calls = 0
    const cancel = () => {
      calls++
      return calls >= 10
    }
    const r = await executeRequest(makeRequest(GRID_9x9, 9, 'iterative'), cancel)
    expect(r.status).toBe('cancelled')
    expect(r.solutions).toBe(null)
  })
})
