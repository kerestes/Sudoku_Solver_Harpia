import { buildSudokuDLX } from '../src/sudoku/solvers';
import { isSolved } from '../src/sudoku/grid';
import { Size, SIZE_TO_BOX } from '../src/sudoku/types';

function makeSolution(size: Size): Uint8Array {
  const n = size;
  const b = SIZE_TO_BOX[size];
  const g = new Uint8Array(n * n);
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) g[r * n + c] = (c + Math.floor(r / b) + (r % b) * b) % n + 1;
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
  for (let i = idxs.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [idxs[i], idxs[j]] = [idxs[j], idxs[i]]; }
  const toRemove = n * n - givens;
  for (let i = 0; i < toRemove; i++) g[idxs[i]] = 0;
  return g;
}

function rowColsOf(build: any, r: number): number[] {
  const cols: number[] = [];
  let j = r;
  do { cols.push(build.dlx.col[j]); j = build.dlx.next[j]; } while (j !== r);
  return cols;
}

const size = 25;
const g = makePuzzle(size, makeSolution(size), 250, 99);
const build = buildSudokuDLX(size, g);
const dlx = build.dlx;
const total = build.dlx ? (dlx.nodeRow as Int32Array).length : 0;
console.log('total nodes =', total);

const stack: Array<{ c: number; r: number; cols: number[] }> = [];
const solutionRows: number[] = [];
let explored = 0;
const forward = true;
const firstRow = (c: number) => (forward ? dlx.down[c] : dlx.up[c]);
const nextSibling = (r: number) => (forward ? dlx.down[r] : dlx.up[r]);
const advanceParent = (): void => {
  if (stack.length === 0) return;
  const parent = stack[stack.length - 1];
  for (let i = parent.cols.length - 1; i >= 0; i--) dlx.uncover(parent.cols[i]);
  parent.r = nextSibling(parent.r);
};

const c0 = dlx.minColumn();
if (c0 !== -1) stack.push({ c: c0, r: firstRow(c0), cols: [] });

let steps = 0;
while (stack.length > 0) {
  if (++steps > 200000) { console.log('STOP: step cap hit at depth', stack.length); break; }
  const top = stack[stack.length - 1];
  if (top.r === top.c) {
    stack.pop();
    advanceParent();
    continue;
  }
  const cols = rowColsOf(build, top.r);
  const nr = build.dlx.nodeRow[top.r];
  if (top.r < 0 || top.r >= total || nr === 0) {
    console.log('BAD top.r =', top.r, 'top.c =', top.c, 'total =', total, 'nodeRow =', nr, 'depth =', stack.length);
    console.log('  cols =', cols.join(','));
    break;
  }
  for (const col of cols) dlx.cover(col);
  stack[stack.length - 1].cols = cols;
  solutionRows.push(nr);
  explored++;
  if (dlx.allCovered()) { console.log('SOLUTION at explored=', explored); break; }
  const c2 = dlx.minColumn();
  if (c2 === -1) {
    for (const col of cols) dlx.uncover(col);
    stack.pop();
    solutionRows.pop();
    advanceParent();
    continue;
  }
  stack.push({ c: c2, r: firstRow(c2), cols: [] });
}
console.log('final: explored =', explored, 'depth =', stack.length);
