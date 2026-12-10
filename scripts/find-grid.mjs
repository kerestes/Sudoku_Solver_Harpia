import { isSolved } from '../src/sudoku/grid';

function makeGrid(n, b, fn) {
  const g = new Uint8Array(n * n);
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) g[r * n + c] = fn(r, c, n, b);
  return g;
}

function tryFormula(n, b, fn) {
  return isSolved(makeGrid(n, b, fn), n);
}

const candidates = [
  ['A', (r, c, n, b) => (r * b + (c % b) + (r % b) * Math.floor(c / b)) % n + 1],
  ['S', (r, c, n, b) => (c + Math.floor(r / b) + (r % b) * b) % n + 1],
  ['T', (r, c, n, b) => (c + Math.floor(r / b) * b + (r % b)) % n + 1],
];

for (const [n, b] of [[4, 2], [9, 3], [16, 4], [25, 5]]) {
  const valid = candidates.filter(([, fn]) => tryFormula(n, b, fn)).map(([k]) => k);
  console.log(`n=${n} b=${b}: valid formulas = [${valid.join(', ')}]`);
}
