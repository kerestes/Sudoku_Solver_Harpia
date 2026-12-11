/**
 * Tailles de Sudoku supportées par l'application (4×4, 9×9, 16×16, 25×25).
 */
export type SudokuSize = 4 | 9 | 16 | 25;

/** Toutes les tailles supportées, par ordre croissant. */
export const SIZES: readonly SudokuSize[] = [4, 9, 16, 25];

/**
 * Dimension des régions : R = √N (2, 3, 4 ou 5 selon la taille).
 *
 * @throws {TypeError} si `size` n'est pas une taille de Sudoku valide.
 */
export function regionSize(size: number): number {
  const r = Math.sqrt(size);
  if (!Number.isInteger(r)) {
    throw new TypeError(`Taille de Sudoku invalide : ${size} (attendu 4, 9, 16 ou 25)`);
  }
  return r;
}

/** Teste si une valeur entière est une taille de Sudoku supportée. */
export function isSudokuSize(value: number): value is SudokuSize {
  return SIZES.some((s) => s === value);
}
