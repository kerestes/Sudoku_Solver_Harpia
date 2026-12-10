import { parseGrid, isSolved } from '../src/sudoku/grid';
import { Size, SIZE_TO_BOX } from '../src/sudoku/types';

function solveBruteForce(size: Size, givens: Uint8Array, limit = 1000): number {
  const n = size;
  const b = SIZE_TO_BOX[size];
  const grid = new Uint8Array(n * n);
  grid.set(givens);
  const empty: number[] = [];
  for (let i = 0; i < n * n; i++) if (grid[i] === 0) empty.push(i);

  const ok = (v: number, cell: number): boolean => {
    const r = Math.floor(cell / n), c = cell % n;
    const br = Math.floor(r / b) * b, bc = Math.floor(c / b) * b;
    for (let x = 0; x < n; x++) {
      if (grid[r * n + x] === v && x !== c) return false; // row
      if (grid[x * n + c] === v && x !== r) return false; // col
    }
    for (let rr = br; rr < br + b; rr++)
      for (let cc = bc; cc < bc + b; cc++)
        if (grid[rr * n + cc] === v && rr * n + cc !== cell) return false; // box
    return true;
  };

  let total = 0;
  const dfs = (idx: number): void => {
    if (total >= limit) return;
    if (idx === empty.length) { total++; return; }
    const cell = empty[idx];
    for (let v = 1; v <= n; v++) {
      if (ok(v, cell)) {
        grid[cell] = v;
        dfs(idx + 1);
        grid[cell] = 0;
      }
    }
  };
  dfs(0);
  return total;
}

// Known easy 9x9 puzzle (unique solution)
const givens9 = parseGrid(9,
  '530070000\n600195000\n098000060\n800060003\n400803001\n700020006\n060000280\n000419005\n000080079');
console.log('9x9 known puzzle: brute-force solution count (cap 1000) =', solveBruteForce(9, givens9, 1000));

// Generated 4x4 puzzle
function makeSolution(size: Size): Uint8Array {
  const n = size;
  const b = SIZE_TO_BOX[size];
  const g = new Uint8Array(n * n);
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      g[r * n + c] = (c + Math.floor(r / b) + (r % b) * b) % n + 1;
  return g;
}
function makePuzzle(size: number, solution: Uint8Array, givens: number, seed: number): Uint8Array {
  const n = size;
  const g = new Uint8Array(n * n);
  for (let i = 0; i < n * n; i++) g[i] = solution[i];
  let s = seed;
  const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const idxs = [];
  for (let i = 0; i < n * n; i++) idxs.push(i);
  for (let i = idxs.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [idxs[i], idxs[j]] = [idxs[j], idxs[i]];
  }
  const toRemove = n * n - givens;
  for (let i = 0; i < toRemove; i++) g[idxs[i]] = 0;
  return g;
}

for (const givensCount of [8, 9, 10, 12, 14]) {
  const p = makePuzzle(4, makeSolution(4), givensCount, 42);
  const cnt = solveBruteForce(4, p, 1000);
  console.log(`4x4 with ${givensCount} givens: brute-force solutions = ${cnt}`);
}
