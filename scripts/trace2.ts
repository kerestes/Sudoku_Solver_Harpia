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

function rowColsOf(build: any, r: number): number[] {
  const cols: number[] = [];
  let j = r;
  do {
    cols.push(build.dlx.col[j]);
    j = build.dlx.next[j];
  } while (j !== r);
  return cols;
}

let depth = 0;
let explored = 0;
function search(): boolean {
  if (dlx.allCovered()) return true;
  const c = dlx.minColumn();
  if (c === -1) return false;
  explored++;
  if (depth <= 2) {
    console.log('  '.repeat(depth) + 'minCol=' + c + ' size=' + dlx.size[c]);
    let r = dlx.down[c];
    const list: string[] = [];
    while (r !== c) {
      const id = build.dlx.nodeRow[r];
      const cell = build.rowCell[id];
      const v = build.rowValue[id];
      list.push('r' + id + '(c' + cell + '=v' + v + ')');
      r = dlx.down[r];
    }
    console.log('  '.repeat(depth) + list.join(' '));
  }
  const start = dlx.down[c];
  for (let r = start; r !== c; r = dlx.down[r]) {
    const cols = rowColsOf(build, r);
    for (const col of cols) dlx.cover(col);
    depth++;
    if (search()) return true;
    depth--;
    for (let i = cols.length - 1; i >= 0; i--) dlx.uncover(cols[i]);
  }
  return false;
}
const found = search();
console.log('found =', found, 'explored =', explored);
