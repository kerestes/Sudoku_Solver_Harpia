import { solveRecursive, solveIterative, checkUniqueness } from '../src/sudoku/solvers';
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

function printGrid(g: Uint8Array, n: number) {
  let out = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) out += g[r * n + c] === 0 ? '.' : g[r * n + c];
    out += '\n';
  }
  return out;
}

const solution = makeSolution(4);
console.log('solution:\n' + printGrid(solution, 4));
const givens = makePuzzle(4, solution, 8, 42);
console.log('givens:\n' + printGrid(givens, 4));

const r1 = solveRecursive(4, givens, 'forward');
console.log('recursive status:', r1.status, 'explored:', r1.stats.explored, 'bt:', r1.stats.backtracks);
if (r1.status === 'solution') {
  console.log('solution:\n' + printGrid(r1.solution!, 4));
  console.log('isSolved:', isSolved(r1.solution!, 4));
}
const r2 = solveIterative(4, givens, 'forward');
console.log('iterative status:', r2.status, 'explored:', r2.stats.explored);
if (r2.status === 'solution') {
  console.log('solution:\n' + printGrid(r2.solution!, 4));
  console.log('isSolved:', isSolved(r2.solution!, 4));
}
