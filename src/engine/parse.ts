import { type SudokuSize } from './sizes';

/**
 * Sérialisation / parsing de grilles de Sudoku.
 *
 * Format texte :
 * - pour N ≤ 9 : une ligne par rang, N caractères par ligne (un caractère par
 *   cellule) ;
 * - pour N ≥ 10 : une ligne par rang, valeurs décimales séparées par des
 *   espaces (un caractère par cellule ne suffirait pas pour 10..N).
 *
 * `0`, `.` et `-` désignent une cellule vide.
 */

/**
 * Convertit une grille plate en chaîne de chiffres : une ligne par rang
 * (N caractères par ligne pour N ≤ 9, valeurs séparées par des espaces pour
 * N ≥ 10).
 *
 * @throws {RangeError} si la longueur de la grille n'est pas un carré parfait.
 */
export function gridToString(grid: number[]): string {
  const size = Math.round(Math.sqrt(grid.length));
  if (size * size !== grid.length) {
    throw new RangeError(`Grille de longueur invalide : ${grid.length} (attendu un carré parfait)`);
  }
  const lines: string[] = [];
  for (let r = 0; r < size; r++) {
    const row = grid.slice(r * size, (r + 1) * size);
    lines.push(size <= 9 ? row.join('') : row.join(' '));
  }
  return lines.join('\n');
}

/** Taille correspondant à un nombre de cellules. */
const SIZE_BY_CELL_COUNT: Record<number, SudokuSize> = {
  16: 4,
  81: 9,
  256: 16,
  625: 25,
};

/**
 * Détecte la taille du Sudoku à partir d'une chaîne de grille.
 *
 * La détection repose sur le nombre de cellules (16, 81, 256 ou 625), qu'on
 * lit soit sur la chaîne compacte (un caractère par cellule), soit sur le
 * nombre de tokens de la chaîne espacée (valeurs séparées par des espaces).
 *
 * @returns La taille détectée (4, 9, 16 ou 25), ou null si elle ne peut pas
 *   être déterminée.
 */
export function detectSize(text: string): SudokuSize | null {
  const stripped = text.replace(/\s/g, '');
  const tokens = text.split(/\s+/).filter((token) => token.length > 0);
  for (const length of [stripped.length, tokens.length]) {
    const size = SIZE_BY_CELL_COUNT[length];
    if (size) {
      return size;
    }
  }
  return null;
}

/**
 * Parse une chaîne de chiffres en grille plate `number[]` de longueur N².
 *
 * Deux formats acceptés (pour toute taille) :
 * - compacte : un caractère par cellule (`0`-`9`, `.` ou `-` pour le vide) ;
 * - espacée : valeurs décimales séparées par des espaces.
 *
 * Tolère les espaces et sauts de ligne. Retourne null si le format est invalide
 * : mauvaise longueur, caractère inconnu ou valeur hors domaine (0..N).
 */
export function parseGridString(text: string, size: number): number[] | null {
  const stripped = text.replace(/\s/g, '');
  const tokens =
    stripped.length === size * size ? [...stripped] : text.split(/\s+/).filter((t) => t.length > 0);
  if (tokens.length !== size * size) {
    return null;
  }
  const grid: number[] = new Array(size * size);
  for (let i = 0; i < grid.length; i++) {
    const token = tokens[i];
    let value: number;
    if (token === '.' || token === '-') {
      value = 0;
    } else if (/^\d+$/.test(token)) {
      value = Number(token);
    } else {
      return null;
    }
    if (value > size) {
      return null;
    }
    grid[i] = value;
  }
  return grid;
}
