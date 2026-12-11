import { describe, expect, it } from 'vitest'
import { DLX, DLXNode } from './dlx'
import { regionSize } from './sizes'

/** Grille 4×4 valide (solution unique), telle que dans tasks/03-dancing-links-core.md. */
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

/** Vérifie si une colonne est présente dans la liste circulaire des colonnes. */
function inColumnList(dlx: DLX, col: DLXNode): boolean {
  let x = dlx.root.R
  while (x !== dlx.root) {
    if (x === col) {
      return true
    }
    x = x.R
  }
  return false
}

describe('DLX.buildSudoku', () => {
  it('produit 4N² colonnes pour chaque taille', () => {
    for (const size of [4, 9, 16, 25]) {
      const dlx = DLX.buildSudoku(new Array(size * size).fill(0), size)
      expect(dlx.columns.length).toBe(4 * size * size)
    }
  })

  it('grille vide : la somme des tailles de colonnes vaut 4N³ (N² cellules × N valeurs × 4 colonnes)', () => {
    for (const size of [4, 9, 16, 25]) {
      const dlx = DLX.buildSudoku(new Array(size * size).fill(0), size)
      const total = dlx.columns.reduce((sum, c) => sum + c.size, 0)
      expect(total).toBe(4 * size * size * size)
    }
  })

  it('valeurs données : les 4 colonnes associées sont couvertes', () => {
    const grid = new Array(16).fill(0)
    grid[0] = 1 // (0,0) = 1
    const dlx = DLX.buildSudoku(grid, 4)
    expect(inColumnList(dlx, dlx.columns[DLX.cellCol(0, 0, 4)])).toBe(false)
    expect(inColumnList(dlx, dlx.columns[DLX.rowValCol(0, 1, 4)])).toBe(false)
    expect(inColumnList(dlx, dlx.columns[DLX.colValCol(0, 1, 4)])).toBe(false)
    expect(inColumnList(dlx, dlx.columns[DLX.regionValCol(0, 1, 4)])).toBe(false)
  })

  it('valeurs données : les candidats incompatibles sont supprimés', () => {
    const grid = new Array(16).fill(0)
    grid[0] = 1 // (0,0) = 1
    const dlx = DLX.buildSudoku(grid, 4)
    // (0,1) : ligne 0 contient 1 → valeur 1 supprimée → 3 candidats.
    expect(dlx.columns[DLX.cellCol(0, 1, 4)].size).toBe(3)
    // (1,0) : colonne 0 contient 1 → 3 candidats.
    expect(dlx.columns[DLX.cellCol(1, 0, 4)].size).toBe(3)
    // (1,1) : région 0 contient 1 → 3 candidats.
    expect(dlx.columns[DLX.cellCol(1, 1, 4)].size).toBe(3)
    // (2,2) : ligne/colonne/région distincts → 4 candidats.
    expect(dlx.columns[DLX.cellCol(2, 2, 4)].size).toBe(4)
  })

  it('grille complète : toutes les colonnes sont couvertes', () => {
    const dlx = DLX.buildSudoku(VALID_4x4, 4)
    expect(dlx.root.R === dlx.root).toBe(true)
    expect(dlx.columns.every((c) => c.covered)).toBe(true)
  })
})

describe('cover / uncover (réversibilité)', () => {
  it('cover retire la colonne ; uncover la restaure exactement', () => {
    const dlx = DLX.buildSudoku(new Array(16).fill(0), 4)
    const sizesBefore = dlx.columns.map((c) => c.size)
    const col = dlx.selectColumn()
    expect(inColumnList(dlx, col)).toBe(true)

    dlx.cover(col)
    expect(inColumnList(dlx, col)).toBe(false)
    // La taille de la colonne couverte est inchangée ; ce sont les autres
    // colonnes qui perdent leurs entrées (lignes supprimées).
    const sizesAfterCover = dlx.columns.map((c) => c.size)
    expect(col.size).toBe(sizesBefore[dlx.columns.indexOf(col)])
    const totalBefore = sizesBefore.reduce((a, b) => a + b, 0)
    const totalAfter = sizesAfterCover.reduce((a, b) => a + b, 0)
    expect(totalAfter).toBeLessThan(totalBefore)
    // Au moins une autre colonne a vu sa taille baisser.
    expect(sizesAfterCover.some((s, i) => s < sizesBefore[i])).toBe(true)

    dlx.uncover(col)
    expect(dlx.columns.map((c) => c.size)).toEqual(sizesBefore)
    expect(inColumnList(dlx, col)).toBe(true)
  })

  it('cover/uncover sur un grand nombre de colonnes laisse la structure cohérente', () => {
    const dlx = DLX.buildSudoku(new Array(16).fill(0), 4)
    const sizesBefore = dlx.columns.map((c) => c.size)
    // On couvre et restaure les 10 premières colonnes.
    for (let i = 0; i < 10; i++) {
      dlx.cover(dlx.columns[i])
      dlx.uncover(dlx.columns[i])
    }
    expect(dlx.columns.map((c) => c.size)).toEqual(sizesBefore)
    expect(dlx.root.R === dlx.root).toBe(false)
  })
})

describe('selectColumn (MRV)', () => {
  it('choisit la colonne avec le plus petit nombre de candidats restants', () => {
    const grid = new Array(16).fill(0)
    grid[0] = 1
    const dlx = DLX.buildSudoku(grid, 4)
    const col = dlx.selectColumn()
    let min = Infinity
    for (let c = dlx.root.R; c !== dlx.root; c = c.R) {
      if (c.size < min) {
        min = c.size
      }
    }
    expect(col.size).toBe(min)
  })
})

describe('rowsInOrder', () => {
  it('forward et reverse sont inverses l’un de l’autre', () => {
    const dlx = DLX.buildSudoku(new Array(16).fill(0), 4)
    const col = dlx.columns[0]
    const forward = dlx.rowsInOrder(col, 'forward', Math.random)
    const reverse = dlx.rowsInOrder(col, 'reverse', Math.random)
    const fwdVals = forward.map((r) => r.val).join(',')
    const revVals = reverse.map((r) => r.val).join(',')
    expect(revVals).toBe(fwdVals.split(',').reverse().join(','))
  })

  it('random (rng fixe) est une permutation de forward', () => {
    const dlx = DLX.buildSudoku(new Array(16).fill(0), 4)
    const col = dlx.columns[0]
    const forward = dlx.rowsInOrder(col, 'forward', Math.random)
    const random = dlx.rowsInOrder(col, 'random', () => 0.5)
    const key = (rows: DLXNode[]) =>
      rows
        .map((r) => `${r.cell},${r.val}`)
        .sort()
        .join('|')
    expect(key(random)).toBe(key(forward))
  })
})

describe('buildSudoku sur grilles complètes (motif)', () => {
  it('grilles complètes valides pour les 4 tailles : toutes les colonnes couvertes', () => {
    for (const size of [4, 9, 16, 25]) {
      const dlx = DLX.buildSudoku(fullGrid(size), size)
      expect(dlx.root.R === dlx.root).toBe(true)
    }
  })
})
