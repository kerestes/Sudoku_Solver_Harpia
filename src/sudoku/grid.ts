import { Size, Grid, SIZE_TO_BOX } from './types';

/** Number of cells in a grid of the given size. */
export function cellCount(size: Size): number {
  return size * size;
}

/** Create an empty grid of the given size. */
export function createGrid(size: Size): Grid {
  return new Uint8Array(cellCount(size));
}

/** Index (0-based) of the 3x3 (or BxB) box containing (r, c). */
export function boxIndex(size: Size, r: number, c: number): number {
  const b = SIZE_TO_BOX[size];
  return Math.floor(r / b) * b + Math.floor(c / b);
}

/** Row of a flat index. */
export function rowOf(size: Size, idx: number): number {
  return Math.floor(idx / size);
}

/** Column of a flat index. */
export function colOf(size: Size, idx: number): number {
  return idx % size;
}

/**
 * Character used to represent a value (1..N) in string grids.
 * 1..9 -> "1".."9", 10 -> "A", 11 -> "B", ... 25 -> "O".
 */
export function valueToChar(v: number): string {
  if (v <= 9) return String(v);
  return String.fromCharCode(65 + (v - 10)); // A=10 ... O=25
}

/** Character to number for a value character (digits / A..O). Returns null when not a value char. */
export function charToValue(ch: string): number | null {
  if (ch >= '1' && ch <= '9') return ch.charCodeAt(0) - 48;
  if (ch >= 'A' && ch <= 'O') return ch.charCodeAt(0) - 55; // A=10
  return null;
}

/**
 * Parse a grid given as a string. Accepted separators: newline, spaces,
 * and any run of '.' / '0' / ' ' for empty cells.
 *
 * Returns a grid, or throws if the string does not contain exactly N*N cells
 * or contains an invalid character.
 */
export function parseGrid(size: Size, text: string): Grid {
  const grid = createGrid(size);
  const n = cellCount(size);
  let idx = 0;
  for (const rawCh of text) {
    if (rawCh === '\n' || rawCh === '\r' || rawCh === ' ' || rawCh === '\t') continue;
    if (rawCh === '.' || rawCh === '0') {
      if (idx >= n) throw new Error(`Trop de valeurs : la grille attend exactement ${n} cases`);
      grid[idx++] = 0;
      continue;
    }
    const v = charToValue(rawCh);
    if (v === null) {
      throw new Error(`Caractère invalide dans la grille : "${rawCh}"`);
    }
    if (v > size) {
      throw new Error(`La valeur ${v} est invalide pour un sudoku ${size}x${size}`);
    }
    if (idx >= n) {
      throw new Error(`Trop de valeurs : la grille attend exactement ${n} cases`);
    }
    grid[idx++] = v;
  }
  if (idx !== n) {
    throw new Error(`Grille incomplète : ${idx} valeurs fournies, ${n} attendues`);
  }
  return grid;
}

/** Serialize a grid to a string (rows on separate lines). */
export function gridToString(grid: Grid, size: Size): string {
  const rows: string[] = [];
  for (let r = 0; r < size; r++) {
    let row = '';
    for (let c = 0; c < size; c++) {
      const v = grid[r * size + c];
      row += v === 0 ? '.' : valueToChar(v);
    }
    rows.push(row);
  }
  return rows.join('\n');
}

/** Count the number of filled cells (givens). */
export function countGivens(grid: Grid): number {
  let n = 0;
  for (let i = 0; i < grid.length; i++) if (grid[i] !== 0) n++;
  return n;
}

/** True when every cell is filled. */
export function isComplete(grid: Grid): boolean {
  for (let i = 0; i < grid.length; i++) if (grid[i] === 0) return false;
  return true;
}

/**
 * Check that the given (pre-filled) values contain no contradiction:
 * no row, column or box may contain a duplicated non-zero value.
 */
export function hasContradictions(grid: Grid, size: Size): boolean {
  const b = SIZE_TO_BOX[size];
  const rowSeen = new Uint8Array(size * (size + 1));
  const colSeen = new Uint8Array(size * (size + 1));
  const boxSeen = new Uint8Array(size * (size + 1));
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const v = grid[r * size + c];
      if (v === 0) continue;
      const rowKey = r * (size + 1) + v;
      if (rowSeen[rowKey]) return true;
      rowSeen[rowKey] = 1;
      const colKey = c * (size + 1) + v;
      if (colSeen[colKey]) return true;
      colSeen[colKey] = 1;
      const bk = boxIndex(size, r, c);
      const boxKey = bk * (size + 1) + v;
      if (boxSeen[boxKey]) return true;
      boxSeen[boxKey] = 1;
    }
  }
  return false;
}

/**
 * Check that the grid is a fully valid complete Sudoku:
 * every row, column and box contains exactly the values 1..N once.
 */
export function isSolved(grid: Grid, size: Size): boolean {
  if (!isComplete(grid)) return false;
  const b = SIZE_TO_BOX[size];
  const seen = new Uint8Array(size + 1);
  const checkLine = (cells: number[]): boolean => {
    seen.fill(0);
    for (const i of cells) {
      const v = grid[i];
      if (v < 1 || v > size || seen[v]) return false;
      seen[v] = 1;
    }
    return true;
  };
  for (let r = 0; r < size; r++) {
    const rowCells: number[] = [];
    for (let c = 0; c < size; c++) rowCells.push(r * size + c);
    if (!checkLine(rowCells)) return false;
  }
  for (let c = 0; c < size; c++) {
    const colCells: number[] = [];
    for (let r = 0; r < size; r++) colCells.push(r * size + c);
    if (!checkLine(colCells)) return false;
  }
  for (let br = 0; br < size; br += b) {
    for (let bc = 0; bc < size; bc += b) {
      const boxCells: number[] = [];
      for (let r = br; r < br + b; r++)
        for (let c = bc; c < bc + b; c++) boxCells.push(r * size + c);
      if (!checkLine(boxCells)) return false;
    }
  }
  return true;
}
