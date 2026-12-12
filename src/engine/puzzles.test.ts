import { describe, expect, it } from 'vitest'
import { parseGridString } from './parse'
import { loadPuzzles, getPuzzlesByDifficulty } from './puzzles'
import { checkUniqueness } from './uniqueness'
import { isValidGrid } from './sudoku'

/**
 * Tests des grilles prédéfinies (T06).
 *
 * Vérifie que les fichiers JSON de `src/data/` sont chargés correctement, que
 * chaque grille est valide, et que (sur un échantillon) l'unicité de la
 * solution est conservée.
 */

const SIZES = [4, 9, 16, 25] as const

describe('puzzles (données prédéfinies)', () => {
  it('chaque fichier JSON est chargé correctement', () => {
    for (const size of SIZES) {
      const puzzles = loadPuzzles(size)
      expect(puzzles.length).toBeGreaterThan(0)
      for (const puzzle of puzzles) {
        expect(puzzle.size).toBe(size)
        expect(puzzle.difficulty).toBeDefined()
        expect(typeof puzzle.grid).toBe('string')
        expect(typeof puzzle.solution).toBe('string')
      }
    }
  })

  it('chaque grille se parse et est valide', () => {
    for (const size of SIZES) {
      for (const puzzle of loadPuzzles(size)) {
        const grid = parseGridString(puzzle.grid, size)
        expect(grid, `grille ${size}×${size} (${puzzle.difficulty})`).not.toBeNull()
        expect(isValidGrid(grid!, size), `grille ${size}×${size} (${puzzle.difficulty})`).toBe(true)

        const solution = parseGridString(puzzle.solution, size)
        expect(solution, `solution ${size}×${size} (${puzzle.difficulty})`).not.toBeNull()
        expect(
          isValidGrid(solution!, size),
          `solution ${size}×${size} (${puzzle.difficulty})`,
        ).toBe(true)

        // La grille d'indices est un sous-ensemble de la solution.
        for (let i = 0; i < size * size; i++) {
          if (grid![i] !== 0) {
            expect(grid![i]).toBe(solution![i])
          }
        }
      }
    }
  })

  it('unicité : toutes les grilles 4×4', () => {
    for (const puzzle of loadPuzzles(4)) {
      const outcome = checkUniqueness(parseGridString(puzzle.grid, 4)!, 4)
      expect(outcome.result, `4×4 (${puzzle.difficulty})`).toBe('unique')
    }
  })

  it('unicité : un sous-ensemble 9×9 (une grille par difficulté)', () => {
    for (const difficulty of ['facile', 'moyen', 'difficile', 'expert'] as const) {
      const puzzles = getPuzzlesByDifficulty(9, difficulty)
      expect(puzzles.length, `9×9 ${difficulty}`).toBeGreaterThanOrEqual(1)
      const puzzle = puzzles[0]
      const outcome = checkUniqueness(parseGridString(puzzle.grid, 9)!, 9)
      expect(outcome.result, `9×9 ${difficulty}`).toBe('unique')
    }
  })

  it('unicité : un sous-ensemble 16×16 (une grille par difficulté)', () => {
    for (const difficulty of ['facile', 'moyen', 'difficile', 'expert'] as const) {
      const puzzles = getPuzzlesByDifficulty(16, difficulty)
      expect(puzzles.length, `16×16 ${difficulty}`).toBeGreaterThanOrEqual(1)
      const puzzle = puzzles[0]
      const outcome = checkUniqueness(parseGridString(puzzle.grid, 16)!, 16)
      expect(outcome.result, `16×16 ${difficulty}`).toBe('unique')
    }
  })

  it('unicité : une seule grille 25×25 (vérification coûteuse)', () => {
    const puzzles = loadPuzzles(25)
    expect(puzzles.length).toBeGreaterThan(0)
    const puzzle = puzzles[0]
    const outcome = checkUniqueness(parseGridString(puzzle.grid, 25)!, 25)
    expect(outcome.result, '25×25').toBe('unique')
  })

  it("le nombre de grilles par taille/difficulté correspond à l'objectif", () => {
    // 9×9 : 3 grilles par difficulté (12 au total).
    expect(loadPuzzles(9).length).toBe(12)
    for (const difficulty of ['facile', 'moyen', 'difficile', 'expert'] as const) {
      expect(getPuzzlesByDifficulty(9, difficulty).length).toBe(3)
    }
    // 16×16 : 3 grilles par difficulté (12 au total).
    expect(loadPuzzles(16).length).toBe(12)
    for (const difficulty of ['facile', 'moyen', 'difficile', 'expert'] as const) {
      expect(getPuzzlesByDifficulty(16, difficulty).length).toBe(3)
    }
    // 4×4 : 10 grilles.
    expect(loadPuzzles(4).length).toBe(10)
    // 25×25 : 3 à 5 grilles.
    expect(loadPuzzles(25).length).toBeGreaterThanOrEqual(3)
    expect(loadPuzzles(25).length).toBeLessThanOrEqual(5)
  })

  it('getPuzzlesByDifficulty ne retourne que les grilles demandées', () => {
    const facile = getPuzzlesByDifficulty(9, 'facile')
    expect(facile.length).toBe(3)
    for (const puzzle of facile) {
      expect(puzzle.size).toBe(9)
      expect(puzzle.difficulty).toBe('facile')
    }
    // Une difficulté qui n'existe pas pour 4×4 → vide.
    expect(getPuzzlesByDifficulty(4, 'facile').length).toBe(0)
  })
})
