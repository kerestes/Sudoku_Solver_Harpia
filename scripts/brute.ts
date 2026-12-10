// Brute-force reference for 4x4 to confirm how many VALID solutions a puzzle has,
// and to confirm the DLX 3-constraint answer was a spurious cover.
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

// Brute force: count valid solutions.
function countSolutions(size: number, givens: Uint8Array, limit = 1000): number {
  const n = size;
  const b = SIZE_TO_BOX[size];
  const grid = new Uint8Array(n * n);
  grid.set(givens);
  const empty = [];
  for (let i = 0; i < n * n; i++) if (grid[i] === 0) empty.push(i);

  let count = 0;
  const ok = (i: number) => {
    // check row, col, box for cell i
    const r = Math.floor(i / n), c = i % n, box = Math.floor(r / b) * b + Math.floor(c / b);
    for (let x = 0; x < n; x++) {
      if (x === c) continue;
      if (grid[r * n + x] === grid[i]) return false;
      if (grid[x * n + c] === grid[i]) return false;
      const br = Math.floor(r / b) * b, bc = Math.floor(c / b) * b;
      if (grid[br + Math.floor(x / b) * b + c] === grid[i] && Math.floor(x / b) === Math.floor(r / b)) {
        if (grid[br + Math.floor(r / b) * b + c] === grid[i]) return false;
      }
    }
    return true;
  };

  // simpler robust check
  const valid = (v: number, i: number) => {
    const r = Math.floor(i / n), c = i % n, box = Math.floor(r / b) * b + Math.floor(c / b);
    for (let x = 0; x < n; x++) {
      if (grid[r * n + x] === v && x !== c) return false;
      if (grid[x * n + c] === v && x !== r) return false;
      if (grid[box * n + Math.floor(x / b) * b + c] === v && box * n + Math.floor(x / b) * b + c !== i && Math.floor(x / b) === Math.floor(r / b)) return false;
    }
    return true;
  };

  function dfs(idx: number): boolean {
    if (idx === empty.length) return true;
    const cell = empty[idx];
    for (let v = 1; v <= n; v++) {
      if (valid(v, cell)) {
        grid[cell] = v;
        if (dfs(idx + 1)) return true;
        grid[cell] = 0;
      }
    }
    return false;
  }
  // count (stop at limit)
  let total = 0;
  const countDfs = (idx: number) => {
    if (total >= limit) return;
    if (idx === empty.length) { total++; return; }
    const cell = empty[idx];
    for (let v = 1; v <= n; v++) {
      if (valid(v, cell)) {
        grid[cell] = v;
        countDfs(idx + 1);
        grid[cell] = 0;
      }
    }
  };
  countDfs(0);
  return total;
}

const givens = makePuzzle(4, makeSolution(4), 8, 42);
console.log('givens:');
for (let r = 0; r < 4; r++) {
  let row = '';
  for (let c = 0; c < 4; c++) row += givens[r * 4 + c] === 0 ? '.' : givens[r * 4 + c];
  console.log(row);
}
const count = countSolutions(4, givens, 100);
console.log('number of valid solutions (brute force, capped at 100):', count);
