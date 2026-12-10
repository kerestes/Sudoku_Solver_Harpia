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
  const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const idxs = [];
  for (let i = 0; i < n * n; i++) idxs.push(i);
  for (let i = idxs.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [idxs[i], idxs[j]] = [idxs[j], idxs[i]]; }
  const toRemove = n * n - givens;
  for (let i = 0; i < toRemove; i++) g[idxs[i]] = 0;
  return g;
}

const givens = makePuzzle(4, makeSolution(4), 8, 42);
const build = buildSudokuDLX(4, givens);
const dlx = build.dlx;

function activeColsWithSize0(): number[] {
  const out: number[] = [];
  for (let c = dlx.next[0]; c !== 0; c = dlx.next[c]) if (dlx.size[c] === 0) out.push(c);
  return out;
}

console.log('before: active size-0 cols =', activeColsWithSize0());
const c = dlx.minColumn();
console.log('minCol =', c, 'size =', dlx.size[c]);
const r = dlx.down[c];
// find columns of row r
let j = r; const cols: number[] = [];
do { cols.push(dlx.col[j]); j = dlx.next[j]; } while (j !== r);
console.log('row', r, 'cols =', cols.join(','));
for (const col of cols) dlx.cover(col);
console.log('after covering row', r, ': minCol =', dlx.minColumn(), 'active size-0 cols =', activeColsWithSize0());
