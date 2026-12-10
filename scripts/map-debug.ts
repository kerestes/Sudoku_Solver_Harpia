import { buildSudokuDLX } from '../src/sudoku/solvers';
import { Size, SIZE_TO_BOX } from '../src/sudoku/types';

const size = 4;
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
  const rand = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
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

const givens = makePuzzle(4, makeSolution(4), 8, 42);
const build = buildSudokuDLX(4, givens);
const dlx = build.dlx;

console.log('numRows =', dlx.numRows);
for (let i = 1; i <= dlx.numRows; i++) {
  const cell = build.rowCell[i];
  const val = build.rowValue[i];
  const r = Math.floor(cell / 4);
  const c = cell % 4;
  console.log(`row ${i}: cell (${r},${c}) = ${val}`);
}
