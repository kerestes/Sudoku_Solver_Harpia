import { solveRecursive, solveIterative, buildSudokuDLX } from '../src/sudoku/solvers';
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

const size = 25;
const sol = makeSolution(size);
const g = makePuzzle(size, sol, 250, 99);
console.log('base solution isSolved:', isSolved(sol, size));
let empties = 0;
for (let i = 0; i < g.length; i++) if (g[i] === 0) empties++;
console.log('empty cells:', empties);

const build = buildSudokuDLX(size, g);
const dlx = build.dlx;
console.log('numRows =', dlx.numRows, 'activeCols =', dlx.activeCols, 'allCovered =', dlx.allCovered());
let zeroActive = 0;
for (let c = dlx.next[0]; c !== 0; c = dlx.next[c]) if (dlx.size[c] === 0) zeroActive++;
console.log('active columns with size 0:', zeroActive);
console.log('minColumn =', dlx.minColumn());

const r1 = solveRecursive(size, g, 'forward');
console.log('recursive:', r1.status, 'explored=', r1.stats.explored, 'bt=', r1.stats.backtracks);
const r2 = solveIterative(size, g, 'forward');
console.log('iterative:', r2.status, 'explored=', r2.stats.explored, 'bt=', r2.stats.backtracks);
