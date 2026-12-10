import { buildSudokuDLX } from '../src/sudoku/solvers';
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
const build = buildSudokuDLX(size, g);
const dlx = build.dlx;

function rowColsOf(r: number): number[] {
  const cols: number[] = [];
  let j = r;
  do { cols.push(dlx.col[j]); j = dlx.next[j]; } while (j !== r);
  return cols;
}

let depth = 0;
let explored = 0;
let lines = 0;
function search(): boolean {
  if (dlx.allCovered()) return true;
  const c = dlx.minColumn();
  if (c === -1) {
    if (lines < 40) console.log('  '.repeat(depth) + 'DEAD END');
    return false;
  }
  const start = dlx.down[c];
  if (lines < 40) console.log('  '.repeat(depth) + `col=${c} size=${dlx.size[c]}`);
  let r = start;
  while (r !== c) {
    const cols = rowColsOf(r);
    for (const col of cols) dlx.cover(col);
    depth++;
    explored++;
    if (lines < 40) console.log('  '.repeat(depth) + `pick row ${r} nodeRow=${build.dlx.nodeRow[r]} cols=[${cols.join(',')}]`);
    if (search()) return true;
    depth--;
    for (let i = cols.length - 1; i >= 0; i--) dlx.uncover(cols[i]);
    r = dlx.down[r];
  }
  return false;
}

const found = search();
console.log('found =', found, 'explored =', explored);
