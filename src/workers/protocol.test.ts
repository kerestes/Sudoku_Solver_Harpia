import { describe, expect, it } from 'vitest'
import type { RunRequest, CancelRequest, ResultMessage, SolverAlgorithm } from './protocol'

/** Vérifie la forme des messages partagés main ↔ worker (T07). */
describe('protocol', () => {
  it('RunRequest a les champs attendus', () => {
    const req: RunRequest = {
      algorithm: 'recursive',
      grid: [1, 2, 3, 4, 3, 4, 1, 2, 2, 3, 4, 1, 4, 1, 2, 3],
      size: 4,
    }
    expect(req.algorithm).toBe('recursive')
    expect(req.size).toBe(4)
    expect(req.grid.length).toBe(16)
    // Champs optionnels absents.
    expect('order' in req).toBe(false)
    expect('maxSolutions' in req).toBe(false)
  })

  it('RunRequest accepte les champs optionnels', () => {
    const req: RunRequest = {
      algorithm: 'iterative',
      grid: [0],
      size: 4,
      order: 'reverse',
      maxSolutions: 2,
    }
    expect(req.order).toBe('reverse')
    expect(req.maxSolutions).toBe(2)
  })

  it('CancelRequest est un objet vide', () => {
    const req: CancelRequest = {}
    expect(req).toEqual({})
  })

  it('les algorithmes sont les quatre attendus', () => {
    const algorithms: SolverAlgorithm[] = ['recursive', 'iterative', 'parallel', 'uniqueness']
    expect(algorithms).toEqual(['recursive', 'iterative', 'parallel', 'uniqueness'])
  })

  it('un message result contient status/solutions/stats', () => {
    const msg: ResultMessage = {
      status: 'solved',
      solutions: [[1, 2, 3, 4]],
      stats: { timeMs: 1, candidatesExplored: 2, backtracks: 3 },
    }
    expect(msg.status).toBe('solved')
    expect(msg.solutions).toEqual([[1, 2, 3, 4]])
    expect(msg.stats).toEqual({ timeMs: 1, candidatesExplored: 2, backtracks: 3 })
  })

  it('un message uniqueness contient differences', () => {
    const msg: ResultMessage = {
      status: 'multiple',
      solutions: [
        [1, 2, 3, 4],
        [1, 2, 4, 3],
      ],
      stats: { timeMs: 1, candidatesExplored: 2, backtracks: 3 },
      differences: [2, 3],
    }
    expect(msg.status).toBe('multiple')
    expect(msg.differences).toEqual([2, 3])
  })

  it('un message cancelled ne contient que le status', () => {
    const msg: ResultMessage = { status: 'cancelled' }
    expect(msg).toEqual({ status: 'cancelled' })
  })
})
