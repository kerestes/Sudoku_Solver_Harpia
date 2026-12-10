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
const solution = makeSolution(size);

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

const givens = makePuzzle(4, solution, 8, 42);
const build = buildSudokuDLX(4, givens);
const dlx = build.dlx;
console.log('numRows =', dlx.numRows);
console.log('activeCols =', dlx.activeCols);
console.log('next[0] =', dlx.next[0]);
console.log('allCovered =', dlx.allCovered());

// Walk active columns, show size of each
let c = dlx.next[0];
let count = 0;
while (c !== 0) {
  console.log(`  active col ${c}: size=${dlx.size[c]}`);
  c = dlx.next[c];
  count++;
}
console.log('active column count =', count);

// How many columns have size 0 overall?
let zeroCols = 0;
for (let cc = 1; cc <= 3 * 4 * 4; cc++) if (dlx.size[cc] === 0) zeroCols++;
console.log('columns with size 0 (total) =', zeroCols);
