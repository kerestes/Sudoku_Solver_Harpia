import { parseGrid, isSolved } from '../src/sudoku/grid';
import { Size, SIZE_TO_BOX } from '../src/sudoku/types';

/** Independent backtracking solver (NOT DLX-based) to establish ground truth. */
function solveIndependent(size: Size, givens: Uint8Array, limit = 200000): Uint8Array | null {
  const n = size;
  const b = SIZE_TO_BOX[size];
  const grid = new Uint8Array(n * n);
  grid.set(givens);
  const empty: number[] = [];
  for (let i = 0; i < n * n; i++) if (grid[i] === 0) empty.push(i);

  const ok = (v: number, cell: number): boolean => {
    const r = Math.floor(cell / n), c = cell % n;
    const br = Math.floor(r / b) * b, bc = Math.floor(c / b) * b;
    for (let x = 0; x < n; x++) {
      if (grid[r * n + x] === v && x !== c) return false;
      if (grid[x * n + c] === v && x !== r) return false;
    }
    for (let rr = br; rr < br + b; rr++)
      for (let cc = bc; cc < bc + b; cc++)
        if (grid[rr * n + cc] === v && rr * n + cc !== cell) return false;
    return true;
  };

  let explored = 0;
  const dfs = (idx: number): boolean => {
    if (explored > limit) return false;
    if (idx === empty.length) return true;
    const cell = empty[idx];
    for (let v = 1; v <= n; v++) {
      if (ok(v, cell)) {
        grid[cell] = v;
        explored++;
        if (dfs(idx + 1)) return true;
        grid[cell] = 0;
      }
    }
    return false;
  };
  const found = dfs(0);
  console.log('explored nodes:', explored);
  return found ? grid : null;
}

const givens = parseGrid(9, '000302001\n600090500\n009000003\n501000006\n300502008\n100090007\n000100309\n010004000\n700000004');
console.log('Independent solver on "Platinum Blonde":');
const sol = solveIndependent(9, givens, 500000);
console.log('found solution:', sol !== null);
if (sol) console.log('isSolved:', isSolved(sol, 9));
