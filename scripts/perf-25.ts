import { solveIterative } from '../src/sudoku/solvers';
import { isSolved } from '../src/sudoku/grid';
import { Size, SIZE_TO_BOX } from '../src/sudoku/types';

function makeSolution(size: Size): Uint8Array {
  const n = size; const b = SIZE_TO_BOX[size]; const g = new Uint8Array(n * n);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) g[r * n + c] = (c + Math.floor(r / b) + (r % b) * b) % n + 1;
  return g;
}
function makePuzzle(size: Size, solution: Uint8Array, givens: number, seed: number): Uint8Array {
  const n = size; const g = new Uint8Array(n * n);
  for (let i = 0; i < n * n; i++) g[i] = solution[i];
  let s = seed;
  const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const idxs = [];
  for (let i = 0; i < n * n; i++) idxs.push(i);
  for (let i = idxs.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [idxs[i], idxs[j]] = [idxs[j], idxs[i]]; }
  const toRemove = n * n - givens;
  for (let i = 0; i < toRemove; i++) g[idxs[i]] = 0;
  return g;
}

for (const givens of [450, 500, 550, 580, 600]) {
  const g = makePuzzle(25, makeSolution(25), givens, 99);
  const t0 = performance.now();
  const r = solveIterative(25, g, 'forward');
  const dt = performance.now() - t0;
  console.log(`25x25 givens=${givens} (${625 - givens} empty): ${r.status} explored=${r.stats.explored} bt=${r.stats.backtracks} ${dt.toFixed(1)}ms valid=${r.status === 'solution' ? isSolved(r.solution!, 25) : false}`);
}
