import { solveRecursive, solveIterative } from '../src/sudoku/solvers';
import { isSolved, parseGrid } from '../src/sudoku/grid';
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
function printGrid(g: Uint8Array, n: number): string {
  let out = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) out += g[r * n + c] === 0 ? '.' : g[r * n + c];
    out += '\n';
  }
  return out;
}

console.log('=== 4x4 seed 7 (10 givens) ===');
{
  const givens = makePuzzle(4, makeSolution(4), 10, 7 * 13);
  console.log('givens:\n' + printGrid(givens, 4));
  const r1 = solveRecursive(4, givens, 'forward');
  const r2 = solveIterative(4, givens, 'forward');
  console.log('recursive:', r1.status, r1.stats.explored, 'bt', r1.stats.backtracks);
  if (r1.status === 'solution') console.log('rec:\n' + printGrid(r1.solution!, 4) + 'valid=' + isSolved(r1.solution!, 4));
  console.log('iterative:', r2.status, r2.stats.explored, 'bt', r2.stats.backtracks);
  if (r2.status === 'solution') console.log('itv:\n' + printGrid(r2.solution!, 4) + 'valid=' + isSolved(r2.solution!, 4));
}

console.log('=== 9x9 hard (Platinum Blonde) ===');
{
  const givens = parseGrid(9, '000302001\n600090500\n009000003\n501000006\n300502008\n100090007\n000100309\n010004000\n700000004');
  console.log('givens:\n' + printGrid(givens, 9));
  const r1 = solveRecursive(9, givens, 'forward');
  console.log('recursive:', r1.status, r1.stats.explored, 'bt', r1.stats.backtracks);
  const r2 = solveIterative(9, givens, 'forward');
  console.log('iterative:', r2.status, r2.stats.explored, 'bt', r2.stats.backtracks);
}
