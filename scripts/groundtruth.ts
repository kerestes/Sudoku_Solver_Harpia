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

/** Independent backtracking solver — ground truth. */
function solveIndependent(size: Size, givens: Uint8Array, limit = 1000000): Uint8Array | null {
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
  return found ? grid : null;
}

console.log('Ground truth (independent solver):');
for (const givens of [100, 120, 140]) {
  const g = makePuzzle(16, makeSolution(16), givens, 7);
  const sol = solveIndependent(16, g, 1000000);
  console.log(`  16x16 givens=${givens}: solution=${sol !== null}${sol ? ' isSolved=' + isSolved(sol, 16) : ''}`);
}
for (const givens of [150, 200, 250]) {
  const g = makePuzzle(25, makeSolution(25), givens, 99);
  const sol = solveIndependent(25, g, 1000000);
  console.log(`  25x25 givens=${givens}: solution=${sol !== null}${sol ? ' isSolved=' + isSolved(sol, 25) : ''}`);
}
