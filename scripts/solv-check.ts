import { isSolved } from '../src/sudoku/grid';
import { Size, SIZE_TO_BOX } from '../src/sudoku/types';

function makeSolution(size: Size): Uint8Array {
  const n = size;
  const b = SIZE_TO_BOX[size];
  const g = new Uint8Array(n * n);
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      g[r * n + c] = (c + Math.floor(r / b) + (r % b) * b) % n + 1;
  return g;
}
function makePuzzle(size: Size, solution: Uint8Array, givens: number, seed: number): Uint8Array {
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

// Merge givens with the base solution's values for empty cells -> complete grid.
function completeWithBase(givens: Uint8Array, base: Uint8Array): Uint8Array {
  const n = givens.length;
  const g = new Uint8Array(n);
  for (let i = 0; i < n; i++) g[i] = givens[i] !== 0 ? givens[i] : base[i];
  return g;
}

for (const [size, givensCount, seed] of [[25, 250, 99], [16, 100, 7], [16, 120, 7], [9, 30, 3]] as const) {
  const base = makeSolution(size);
  const g = makePuzzle(size, base, givensCount, seed);
  const complete = completeWithBase(g, base);
  const valid = isSolved(complete, size);
  console.log(`${size}x${size} givens=${givensCount}: base-solution completion is a valid sudoku = ${valid}`);
}
