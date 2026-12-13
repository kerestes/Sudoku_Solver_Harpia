import { describe, expect, it } from 'vitest'
import { isSudokuSize, regionSize, SIZES } from './sizes'
import {
  cellsInCol,
  cellsInRegion,
  cellsInConflict,
  cellsInRow,
  candidatesAt,
  hasConflicts,
  isValidGrid,
  regionOf,
} from './sudoku'

/** Grille 4×4 valide (solution unique), telle que dans tasks/02-mode-sudoku.md. */
const VALID_4x4 = [1, 2, 3, 4, 3, 4, 1, 2, 2, 3, 4, 1, 4, 1, 2, 3]

/**
 * Grille complète générée par le motif v(r,c) = (c + R*(r mod R) + (r div R)) mod N + 1.
 * Valide pour R = 2, 3, 4, 5.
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

describe('sizes', () => {
  it('regionSize = √N pour les 4 tailles', () => {
    expect(regionSize(4)).toBe(2)
    expect(regionSize(9)).toBe(3)
    expect(regionSize(16)).toBe(4)
    expect(regionSize(25)).toBe(5)
  })

  it('isSudokuSize ne retient que 4, 9, 16 et 25', () => {
    for (const size of SIZES) {
      expect(isSudokuSize(size)).toBe(true)
    }
    expect(isSudokuSize(3)).toBe(false)
    expect(isSudokuSize(10)).toBe(false)
    expect(isSudokuSize(25.5)).toBe(false)
  })
})

describe('mapping des régions', () => {
  it('regionOf : index valide et cohérent pour les 4 tailles', () => {
    for (const size of SIZES) {
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          const region = regionOf(r, c, size)
          expect(region).toBeGreaterThanOrEqual(0)
          expect(region).toBeLessThan(size)
          expect(cellsInRegion(region, size)).toContain(r * size + c)
        }
      }
    }
  })

  it('cellsInRegion : couvre exactement N² cellules, sans doublon', () => {
    for (const size of SIZES) {
      const all: number[] = []
      for (let region = 0; region < size; region++) {
        all.push(...cellsInRegion(region, size))
      }
      const expected = Array.from({ length: size * size }, (_, i) => i)
      expect([...all].sort((a, b) => a - b)).toEqual(expected)
    }
  })

  it('regionOf 4×4 : index de région par cellule', () => {
    const expected = [
      [0, 0, 1, 1],
      [0, 0, 1, 1],
      [2, 2, 3, 3],
      [2, 2, 3, 3],
    ]
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        expect(regionOf(r, c, 4)).toBe(expected[r][c])
      }
    }
  })

  it('cellsInRegion 4×4 : cellules de chaque région', () => {
    expect(cellsInRegion(0, 4)).toEqual([0, 1, 4, 5])
    expect(cellsInRegion(1, 4)).toEqual([2, 3, 6, 7])
    expect(cellsInRegion(2, 4)).toEqual([8, 9, 12, 13])
    expect(cellsInRegion(3, 4)).toEqual([10, 11, 14, 15])
  })

  it('cellsInRow / cellsInCol', () => {
    expect(cellsInRow(1, 4)).toEqual([4, 5, 6, 7])
    expect(cellsInCol(2, 4)).toEqual([2, 6, 10, 14])
    expect(cellsInRow(0, 9)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8])
    expect(cellsInCol(8, 9)).toEqual([8, 17, 26, 35, 44, 53, 62, 71, 80])
  })
})

describe('hasConflicts / isValidGrid', () => {
  it('grille valide : pas de conflit', () => {
    expect(hasConflicts(VALID_4x4, 4)).toBe(false)
    expect(isValidGrid(VALID_4x4, 4)).toBe(true)
  })

  it('grilles complètes générées par le motif : valides pour les 4 tailles', () => {
    for (const size of SIZES) {
      expect(isValidGrid(fullGrid(size), size)).toBe(true)
    }
  })

  it('conflit en ligne (sans conflit colonne/région)', () => {
    const grid = new Array(16).fill(0)
    grid[0] = 1
    grid[1] = 1
    expect(hasConflicts(grid, 4)).toBe(true)
    expect(isValidGrid(grid, 4)).toBe(false)
  })

  it('conflit en colonne (sans conflit ligne/région)', () => {
    const grid = new Array(16).fill(0)
    grid[0] = 1
    grid[4] = 1
    expect(hasConflicts(grid, 4)).toBe(true)
    expect(isValidGrid(grid, 4)).toBe(false)
  })

  it('conflit en région (sans conflit ligne/colonne)', () => {
    const grid = new Array(16).fill(0)
    grid[0] = 1
    grid[5] = 1
    expect(hasConflicts(grid, 4)).toBe(true)
    expect(isValidGrid(grid, 4)).toBe(false)
  })

  it('conflit détecté sur 9×9', () => {
    const grid = [...fullGrid(9)]
    grid[0] = 5
    // (0,0) était 1 ; il existe un 5 dans la ligne 0 ((0,4))
    expect(hasConflicts(grid, 9)).toBe(true)
  })

  it('valeurs hors domaine détectées par isValidGrid', () => {
    const grid = [...VALID_4x4]
    grid[0] = 5 // 5 > 4
    expect(isValidGrid(grid, 4)).toBe(false)

    grid[0] = -1
    expect(isValidGrid(grid, 4)).toBe(false)

    const grid9 = [...fullGrid(9)]
    grid9[0] = 10
    expect(isValidGrid(grid9, 9)).toBe(false)
  })

  it("une valeur hors domaine isolée n'est pas un conflit", () => {
    const grid = [...VALID_4x4]
    grid[0] = 5
    expect(hasConflicts(grid, 4)).toBe(false)
  })

  it('longueur invalide', () => {
    expect(isValidGrid([1, 2, 3, 4], 4)).toBe(false)
    expect(hasConflicts([1, 2, 3, 4], 4)).toBe(true)
  })
})

describe('cellsInConflict', () => {
  it('grille valide : aucune cellule en conflit', () => {
    expect(cellsInConflict(VALID_4x4, 4)).toEqual(new Set())
    expect(cellsInConflict(fullGrid(9), 9)).toEqual(new Set())
  })

  it('doublon en ligne : les deux cellules concernées sont en conflit', () => {
    const grid = new Array(16).fill(0)
    grid[0] = 1
    grid[1] = 1
    expect([...cellsInConflict(grid, 4)].sort((a, b) => a - b)).toEqual([0, 1])
  })

  it('doublon en colonne', () => {
    const grid = new Array(16).fill(0)
    grid[0] = 1
    grid[4] = 1
    expect([...cellsInConflict(grid, 4)].sort((a, b) => a - b)).toEqual([0, 4])
  })

  it('doublon en région', () => {
    const grid = new Array(16).fill(0)
    grid[0] = 1
    grid[5] = 1
    expect([...cellsInConflict(grid, 4)].sort((a, b) => a - b)).toEqual([0, 5])
  })

  it('cellules vides et valeurs sans doublon : aucune cellule en conflit', () => {
    const grid = new Array(81).fill(0)
    grid[0] = 5
    grid[80] = 9
    expect(cellsInConflict(grid, 9)).toEqual(new Set())
  })

  it('trois doublons : toutes les cellules impliquées sont marquées', () => {
    const grid = new Array(81).fill(0)
    grid[0] = 3
    grid[1] = 3
    grid[2] = 3
    expect([...cellsInConflict(grid, 9)].sort((a, b) => a - b)).toEqual([0, 1, 2])
  })

  it('longueur invalide : aucune cellule en conflit', () => {
    expect(cellsInConflict([1, 2, 3, 4], 4)).toEqual(new Set())
  })
})

describe('candidatesAt', () => {
  it('grille 4×4 quasi vide : contraintes par ligne, colonne et région', () => {
    const grid = new Array(16).fill(0)
    grid[0] = 1
    expect(candidatesAt(0, 1, grid, 4)).toEqual([2, 3, 4])
    expect(candidatesAt(2, 2, grid, 4)).toEqual([1, 2, 3, 4])
  })

  it('cellule contrainte par ligne, colonne et région (4×4)', () => {
    const grid = [1, 2, 3, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    // ligne 1 vide ; colonne 0 contient 1 ; région 0 contient 1 et 2
    expect(candidatesAt(1, 0, grid, 4)).toEqual([3, 4])
  })

  it('cellule remplie : aucun candidat', () => {
    expect(candidatesAt(0, 0, VALID_4x4, 4)).toEqual([])
    expect(candidatesAt(3, 3, VALID_4x4, 4)).toEqual([])
  })

  it('grille 9×9 partiellement remplie', () => {
    const grid = fullGrid(9)
    // on vide toute la ligne 4
    for (let c = 0; c < 9; c++) {
      grid[4 * 9 + c] = 0
    }
    // colonne 4 contient 1..8 ; région 4 contient 1..6 → seul 9 reste
    expect(candidatesAt(4, 4, grid, 9)).toEqual([9])
  })

  it('grille 25×25 vide : tous les candidats, triés croissants', () => {
    const empty = new Array(625).fill(0)
    expect(candidatesAt(10, 10, empty, 25)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1))
  })
})
