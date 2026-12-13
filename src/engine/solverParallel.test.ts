import { describe, expect, it } from 'vitest'
import { solveSudokuParallel } from './solverParallel'
import { solveSudokuIterative, IterativeSudokuSearch } from './solverIterative'
import { isValidGrid, hasConflicts } from './sudoku'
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

/** Grille quasi complète : on laisse vides les cellules où (r+c) % mod === 0. */
function sparseGrid(size: number, mod: number): number[] {
  const grid = fullGrid(size)
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if ((r + c) % mod === 0) {
        grid[r * size + c] = 0
      }
    }
  }
  return grid
}

describe('solveSudokuParallel', () => {
  it('résout une grille 4×4 solvable : solution valide', () => {
    const r = solveSudokuParallel(VALID_4x4, 4)
    expect(r.status).toBe('solved')
    expect(r.solutions?.length).toBeGreaterThan(0)
    expect(isValidGrid(r.solutions![0], 4)).toBe(true)
    expect(hasConflicts(r.solutions![0], 4)).toBe(false)
    expect(r.solutions?.[0]).toEqual(VALID_4x4)
  })

  it('résout la grille 9×9 : solution valide et connue', () => {
    const r = solveSudokuParallel(GRID_9x9, 9)
    expect(r.status).toBe('solved')
    expect(isValidGrid(r.solutions![0], 9)).toBe(true)
    expect(hasConflicts(r.solutions![0], 9)).toBe(false)
    expect(r.solutions?.[0]).toEqual(SOLUTION_9x9)
  })

  it('résout les grilles 16×16 et 25×25 : solution valide respectant les valeurs données', () => {
    for (const size of [16, 25] as const) {
      const grid = fullGrid(size)
      grid[0] = 0
      grid[size * 3 + 3] = 0
      grid[size * (size - 1) + (size - 1)] = 0
      const r = solveSudokuParallel(grid, size)
      expect(r.status).toBe('solved')
      expect(isValidGrid(r.solutions![0], size)).toBe(true)
      expect(grid.every((v, i) => v === 0 || r.solutions![0][i] === v)).toBe(true)
    }
  })

  it('grille à solutions multiples : trouve une solution valide', () => {
    const r = solveSudokuParallel(MULTI_4x4, 4)
    expect(r.status).toBe('solved')
    expect(isValidGrid(r.solutions![0], 4)).toBe(true)
    expect(hasConflicts(r.solutions![0], 4)).toBe(false)
  })

  it('grille sans solution : statut no-solution', () => {
    const r = solveSudokuParallel(NO_SOLUTION_4x4, 4)
    expect(r.status).toBe('no-solution')
    expect(r.solutions).toBe(null)
  })

  it('grille invalide (conflit / longueur / hors domaine) : no-solution', () => {
    const grid = [...VALID_4x4]
    grid[1] = 1
    expect(solveSudokuParallel(grid, 4).status).toBe('no-solution')
    expect(solveSudokuParallel([1, 2, 3], 4).status).toBe('no-solution')
    grid[0] = 9
    expect(solveSudokuParallel(grid, 4).status).toBe('no-solution')
  })

  it('annulation coopérative (25×25) : statut cancelled', () => {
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
    const r = solveSudokuParallel(grid, 25, { cancel })
    expect(r.status).toBe('cancelled')
    expect(r.solutions).toBe(null)
  })

  it('la recherche gagnante et la perdante sont toutes avancées (candidatesExplored > 0)', () => {
    const r = solveSudokuParallel(GRID_9x9, 9)
    expect(r.status).toBe('solved')
    // Les deux recherches doivent avoir été avancées de façon alternée : chacune
    // doit avoir exploré au moins un candidat avant la fin.
    expect(r.winnerStats?.candidatesExplored).toBeGreaterThan(0)
    expect(r.loserStats?.candidatesExplored).toBeGreaterThan(0)
  })

  it('performance : le parallèle ne fait pas plus de travail que les deux recherches isolées', () => {
    const grid = sparseGrid(25, 3)
    const forward = solveSudokuIterative(grid, 25, { order: 'forward' })
    const reverse = solveSudokuIterative(grid, 25, { order: 'reverse' })
    const parallel = solveSudokuParallel(grid, 25)
    expect(parallel.status).toBe('solved')

    // La recherche gagnante ne fait pas plus de travail que la meilleure des deux
    // recherches isolées (c'est l'objectif du parallèle : trouver une solution
    // aussi vite que le meilleur ordre).
    const bestIsolated = Math.min(
      forward.stats.candidatesExplored,
      reverse.stats.candidatesExplored,
    )
    expect(parallel.winnerStats?.candidatesExplored).toBeLessThanOrEqual(bestIsolated)

    // Le travail total du parallèle (gagnante + perdante interrompue) ne dépasse
    // pas celui de l'exécution séquentielle des deux recherches isolées.
    const parallelWork =
      (parallel.winnerStats?.candidatesExplored ?? 0) +
      (parallel.loserStats?.candidatesExplored ?? 0)
    const isolatedWork = forward.stats.candidatesExplored + reverse.stats.candidatesExplored
    expect(parallelWork).toBeLessThanOrEqual(isolatedWork)

    // Le temps de résolution reste raisonnable.
    expect(parallel.stats.timeMs).toBeLessThan(5000)
  })

  it('libère les structures des deux recherches (références passées à null)', () => {
    // Vérification du mécanisme de libération utilisé par solveSudokuParallel :
    // IterativeSudokuSearch.free() met à null la matrice DLX et vide la pile.
    const search = new IterativeSudokuSearch(
      VALID_4x4,
      4,
      'forward',
      1,
      undefined,
      Math.random,
      performance.now(),
    )
    while (search.step()) {
      // Avance la recherche jusqu'à sa fin.
    }
    // Les structures DLX comportent des références circulaires (L/R/U/D/col) :
    // on compare les références par booléens plutôt qu'en passant l'objet à
    // expect() (qui le sérialiserait).
    expect(search.dlx !== null).toBe(true)
    expect(search.solutions.length).toBeGreaterThan(0)

    search.free()

    // Après free() : les références sont libérées.
    expect(search.dlx).toBe(null)
    expect(search.stack.length).toBe(0)
    expect(search.solutions.length).toBe(0)
  })

  it('les deux recherches utilisent des structures DLX indépendantes', () => {
    const grid = sparseGrid(9, 3)
    const forward = new IterativeSudokuSearch(
      grid,
      9,
      'forward',
      1,
      undefined,
      Math.random,
      performance.now(),
    )
    const reverse = new IterativeSudokuSearch(
      grid,
      9,
      'reverse',
      1,
      undefined,
      Math.random,
      performance.now(),
    )
    // Chaque recherche possède sa propre matrice DLX (références distinctes).
    // Les structures DLX comportent des références circulaires (L/R/U/D/col) :
    // on compare les références par booléens plutôt qu'en passant l'objet à
    // expect() (qui le sérialiserait en boucle infinie).
    expect(forward.dlx === reverse.dlx).toBe(false)
    expect(forward.dlx !== null).toBe(true)
    expect(reverse.dlx !== null).toBe(true)
    // Et leurs piles sont indépendantes.
    expect(forward.stack === reverse.stack).toBe(false)
    // On libère pour ne pas laisser de ressources.
    forward.free()
    reverse.free()
  })
})
