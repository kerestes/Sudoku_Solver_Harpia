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

const solutionRows: number[] = [];
function search(): boolean {
  if (dlx.allCovered()) return true;
  const c = dlx.minColumn();
  if (c === -1) return false;
  const start = dlx.down[c];
  for (let r = start; r !== c; r = dlx.down[r]) {
    const cols = rowColsOf(build, r);
    for (const col of cols) dlx.cover(col);
    solutionRows.push(build.dlx.nodeRow[r]);
    if (search()) return true;
    solutionRows.pop();
    for (let i = cols.length - 1; i >= 0; i--) dlx.uncover(cols[i]);
  }
  return false;
}

const found = search();
console.log('found =', found);
console.log('solutionRows =', solutionRows.join(', '));
// Reconstruct
const grid = new Uint8Array(16);
grid.set(givens);
for (const id of solutionRows) {
  grid[build.rowCell[id]] = build.rowValue[id];
}
console.log('reconstructed grid:');
for (let r = 0; r < 4; r++) {
  let row = '';
  for (let c = 0; c < 4; c++) row += grid[r * 4 + c] === 0 ? '.' : grid[r * 4 + c];
  console.log(row);
}
// Check how many columns are covered
let covered = 0;
for (let c = 1; c <= 48; c++) if (dlx.covered[c]) covered++;
console.log('columns covered =', covered, 'of 48');
