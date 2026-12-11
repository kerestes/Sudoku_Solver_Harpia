import { regionSize } from './sizes';

/**
 * Modèle d'une grille de Sudoku et validation de base.
 *
 * Représentation interne : tableau plat `number[]` de longueur N².
 * `0` = cellule vide, sinon une valeur dans `1..N`.
 *
 * Toutes les fonctions sont génériques pour N ∈ {4, 9, 16, 25}.
 */

/**
 * Retourne l'index (0..N-1) de la région contenant la cellule (r, c).
 *
 * La région d'index k couvre les lignes [floor(k/R)·R, floor(k/R)·R + R)
 * et les colonnes [floor(k % R)·R, floor(k % R)·R + R).
 */
export function regionOf(r: number, c: number, size: number): number {
  const R = regionSize(size);
  return Math.floor(r / R) * R + Math.floor(c / R);
}

/**
 * Retourne les indices (0..N²-1) des cellules de la région `region`,
 * dans l'ordre des lignes puis des colonnes.
 */
export function cellsInRegion(region: number, size: number): number[] {
  const R = regionSize(size);
  const regionRow = Math.floor(region / R);
  const regionCol = region % R;
  const cells: number[] = [];
  for (let dr = 0; dr < R; dr++) {
    for (let dc = 0; dc < R; dc++) {
      cells.push((regionRow * R + dr) * size + (regionCol * R + dc));
    }
  }
  return cells;
}

/**
 * Retourne les indices (0..N²-1) des cellules de la ligne `r`.
 */
export function cellsInRow(r: number, size: number): number[] {
  const cells: number[] = [];
  for (let c = 0; c < size; c++) {
    cells.push(r * size + c);
  }
  return cells;
}

/**
 * Retourne les indices (0..N²-1) des cellules de la colonne `c`.
 */
export function cellsInCol(c: number, size: number): number[] {
  const cells: number[] = [];
  for (let r = 0; r < size; r++) {
    cells.push(r * size + c);
  }
  return cells;
}

/**
 * Détecte un doublon de valeurs non nulles dans les cellules indiquées.
 *
 * Les valeurs hors domaine (0..N) sont ignorées : leur détection est le rôle
 * de `isValidGrid`.
 */
function hasDuplicateIn(cells: number[], grid: number[], size: number): boolean {
  const seen = new Uint8Array(size + 1);
  for (const index of cells) {
    const value = grid[index];
    if (value === 0 || value > size) {
      continue;
    }
    if (seen[value] === 1) {
      return true;
    }
    seen[value] = 1;
  }
  return false;
}

/**
 * Retourne true si une ligne, une colonne ou une région contient un doublon
 * de valeurs non nulles.
 */
export function hasConflicts(grid: number[], size: number): boolean {
  if (grid.length !== size * size) {
    return true;
  }
  for (let r = 0; r < size; r++) {
    if (hasDuplicateIn(cellsInRow(r, size), grid, size)) {
      return true;
    }
  }
  for (let c = 0; c < size; c++) {
    if (hasDuplicateIn(cellsInCol(c, size), grid, size)) {
      return true;
    }
  }
  for (let region = 0; region < size; region++) {
    if (hasDuplicateIn(cellsInRegion(region, size), grid, size)) {
      return true;
    }
  }
  return false;
}

/**
 * Retourne true si la grille est valide : longueur N², toutes les valeurs dans
 * 0..N et aucun conflit (doublon) dans les lignes, colonnes et régions.
 */
export function isValidGrid(grid: number[], size: number): boolean {
  if (grid.length !== size * size) {
    return false;
  }
  for (const value of grid) {
    if (!Number.isInteger(value) || value < 0 || value > size) {
      return false;
    }
  }
  return !hasConflicts(grid, size);
}

/**
 * Retourne les valeurs encore possibles dans la cellule (r, c) : aucune valeur
 * ne peut apparaître deux fois dans la ligne, la colonne ou la région.
 * Résultat trié par ordre croissant.
 */
export function candidatesAt(r: number, c: number, grid: number[], size: number): number[] {
  const forbidden = new Uint8Array(size + 1);
  const mark = (cells: number[]) => {
    for (const index of cells) {
      const value = grid[index];
      if (value > 0 && value <= size) {
        forbidden[value] = 1;
      }
    }
  };
  mark(cellsInRow(r, size));
  mark(cellsInCol(c, size));
  mark(cellsInRegion(regionOf(r, c, size), size));

  const candidates: number[] = [];
  for (let value = 1; value <= size; value++) {
    if (forbidden[value] === 0) {
      candidates.push(value);
    }
  }
  return candidates;
}
