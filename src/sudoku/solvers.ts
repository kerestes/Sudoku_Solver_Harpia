import { DLX } from './dlx';
import {
  Size,
  Grid,
  CandidateOrder,
  SolveResult,
  UniquenessResult,
  SolveStats,
} from './types';
import { boxIndex } from './grid';

/** Metadata produced by the Sudoku -> DLX mapping. */
export interface DLXBuild {
  dlx: DLX;
  /** Row id (1..numRows) -> flat cell index. */
  rowCell: Int32Array;
  /** Row id -> value (1..N). */
  rowValue: Int32Array;
}

/**
 * Build the DLX exact-cover matrix for a Sudoku.
 *
 * Columns (constraints), 1-based:
 *   - (row, value) : 1 .. N*N
 *   - (col, value) : N*N+1 .. 2*N*N
 *   - (box, value) : 2*N*N+1 .. 3*N*N
 *   - (cell)       : 3*N*N+1 .. 4*N*N   (one column per cell: filled once)
 *
 * One row per (empty cell, candidate value) triple, occupying the four
 * constraint columns. The (cell) column guarantees that every empty cell is
 * filled with exactly one value — essential: without it the exact cover admits
 * "spurious" covers where one cell gets two values and another is left empty
 * while every row/column/box constraint still holds.
 *
 * Rows are added in cell-major order and values ascending, which fixes the
 * "forward" candidate order (the reverse order is obtained by walking the
 * column lists the other way).
 */
export function buildSudokuDLX(size: Size, grid: Grid): DLXBuild {
  const n = size;
  const numCols = 4 * n * n;

  const rowUsed = Array.from({ length: n }, () => new Uint8Array(n + 1));
  const colUsed = Array.from({ length: n }, () => new Uint8Array(n + 1));
  const boxUsed = Array.from({ length: n }, () => new Uint8Array(n + 1));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const v = grid[r * n + c];
      if (v !== 0) {
        rowUsed[r][v] = 1;
        colUsed[c][v] = 1;
        boxUsed[boxIndex(size, r, c)][v] = 1;
      }
    }
  }

  const rows: number[][] = [];
  const rowCell: number[] = [];
  const rowValue: number[] = [];

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const idx = r * n + c;
      if (grid[idx] !== 0) continue;
      const bi = boxIndex(size, r, c);
      for (let v = 1; v <= n; v++) {
        if (rowUsed[r][v] || colUsed[c][v] || boxUsed[bi][v]) continue;
        const rc = r * n + v;
        const cc = n * n + c * n + v;
        const bc = 2 * n * n + bi * n + v;
        const cl = 3 * n * n + 1 + idx;
        rows.push([rc, cc, bc, cl]);
        rowCell.push(idx);
        rowValue.push(v);
      }
    }
  }

  const dlx = new DLX(numCols, rows);

  // A given cell (r,c)=v already satisfies the constraints (r,v), (c,v),
  // (box,v) and (cell). Those columns have size 0 (no row covers them), so we
  // cover them up front to remove them from the active set. Without this,
  // minColumn() would see a size-0 active column and (correctly for an unsolved
  // puzzle, but incorrectly here) treat the puzzle as a dead end.
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const v = grid[r * n + c];
      if (v === 0) continue;
      const rc = r * n + v;
      const cc = n * n + c * n + v;
      const bc = 2 * n * n + boxIndex(size, r, c) * n + v;
      const cl = 3 * n * n + 1 + r * n + c;
      dlx.cover(rc);
      dlx.cover(cc);
      dlx.cover(bc);
      dlx.cover(cl);
    }
  }

  // Make rowCell/rowValue 1-based (index 0 unused) so they align with the
  // DLX row ids (1..numRows).
  const rowCell1 = new Int32Array(rowCell.length + 1);
  const rowValue1 = new Int32Array(rowValue.length + 1);
  for (let i = 0; i < rowCell.length; i++) {
    rowCell1[i + 1] = rowCell[i];
    rowValue1[i + 1] = rowValue[i];
  }

  return {
    dlx,
    rowCell: rowCell1,
    rowValue: rowValue1,
  };
}

/**
 * Convert a list of selected row ids back into a complete grid. The result is
 * seeded with the original givens (which are not part of any DLX row) and then
 * the empty cells are filled with the values of the selected rows.
 */
export function rowsToGrid(
  build: DLXBuild,
  rowIds: number[],
  size: Size,
  base: Grid,
): Grid {
  const grid = new Uint8Array(size * size);
  grid.set(base);
  for (const id of rowIds) {
    grid[build.rowCell[id]] = build.rowValue[id];
  }
  return grid;
}

/**
 * Recursive DLX solver.
 *
 * Covers the minimum column and, for every row of that column, commits to the
 * row (covering all the columns the row occupies), recurses and backtracks.
 */
export function solveRecursive(
  size: Size,
  grid: Grid,
  order: CandidateOrder,
): SolveResult {
  const build = buildSudokuDLX(size, grid);
  const dlx = build.dlx;
  const stats: SolveStats = { timeMs: 0, explored: 0, backtracks: 0 };
  const solutionRows: number[] = [];

  function search(): boolean {
    if (dlx.allCovered()) return true;
    const c = dlx.minColumn();
    if (c === -1) return false; // dead end

    const forward = order === 'forward';
    const start = forward ? dlx.down[c] : dlx.up[c];
    const step = forward ? (r: number) => dlx.down[r] : (r: number) => dlx.up[r];

    for (let r = start; r !== c; r = step(r)) {
      const cols = rowColsOf(build, r);
      for (const col of cols) dlx.cover(col);
      solutionRows.push(build.dlx.nodeRow[r]);
      stats.explored++;
      if (search()) return true;
      solutionRows.pop();
      for (let i = cols.length - 1; i >= 0; i--) dlx.uncover(cols[i]);
      stats.backtracks++;
    }
    return false;
  }

  const t0 = performance.now();
  const found = search();
  stats.timeMs = performance.now() - t0;

  if (!found) {
    return { status: 'no-solution', solution: null, stats };
  }
  return {
    status: 'solution',
    solution: rowsToGrid(build, solutionRows, size, grid),
    stats,
  };
}

/**
 * Non-recursive DLX solver. The search/backtracking is driven by an explicit
 * stack; the reversible cover/uncover operations of the DLX are used unchanged.
 */
export function solveIterative(
  size: Size,
  grid: Grid,
  order: CandidateOrder,
): SolveResult {
  const build = buildSudokuDLX(size, grid);
  const dlx = build.dlx;
  const stats: SolveStats = { timeMs: 0, explored: 0, backtracks: 0 };
  const forward = order === 'forward';
  const t0 = performance.now();

  // Each frame holds the column `c` and the row `r` to try next, plus the
  // `cols` that were captured *before* covering that row. Capturing up front is
  // essential: re-walking the row's linked list at uncover-time is unsafe,
  // because covering has already spliced the row's non-column nodes out of it.
  //
  // Invariant: for every frame on the stack, its row is currently covered in the
  // DLX state and `cols` holds the columns covered for it (a freshly pushed
  // frame has `cols = []` and its row not yet covered). After backtracking, a
  // parent frame is advanced to its sibling: we uncover the parent's row (which
  // restores the sibling's nodes) and point the frame at the sibling, so the
  // search never re-explores a row it already tried.
  const stack: Array<{ c: number; r: number; cols: number[] }> = [];
  const solutionRows: number[] = [];

  const firstRow = (c: number): number => (forward ? dlx.down[c] : dlx.up[c]);
  const nextSibling = (r: number): number => (forward ? dlx.down[r] : dlx.up[r]);

  // Uncover the parent frame's row and advance it to its next row. The parent's
  // row is always covered at this point, so this is well-defined.
  const advanceParent = (): void => {
    if (stack.length === 0) return;
    const parent = stack[stack.length - 1];
    for (let i = parent.cols.length - 1; i >= 0; i--) dlx.uncover(parent.cols[i]);
    parent.r = nextSibling(parent.r);
  };

  const c0 = dlx.minColumn();
  if (c0 === -1) {
    // No active column: the grid is already complete (solution) or unsolvable.
    const t = performance.now();
    stats.timeMs = t - t0;
    if (dlx.allCovered()) {
      return { status: 'solution', solution: rowsToGrid(build, solutionRows, size, grid), stats };
    }
    return { status: 'no-solution', solution: null, stats };
  }
  stack.push({ c: c0, r: firstRow(c0), cols: [] });

  while (stack.length > 0) {
    const top = stack[stack.length - 1];
    if (top.r === top.c) {
      // No more rows at this level -> backtrack. The row is already uncovered.
      stack.pop();
      advanceParent();
      continue;
    }
    const cols = rowColsOf(build, top.r);
    for (const col of cols) dlx.cover(col);
    stack[stack.length - 1].cols = cols;
    solutionRows.push(build.dlx.nodeRow[top.r]);
    stats.explored++;
    if (dlx.allCovered()) {
      const t = performance.now();
      stats.timeMs = t - t0;
      return {
        status: 'solution',
        solution: rowsToGrid(build, solutionRows, size, grid),
        stats,
      };
    }
    const c2 = dlx.minColumn();
    if (c2 === -1) {
      // Dead end: uncover the row we just covered, pop, advance the parent.
      for (const col of cols) dlx.uncover(col);
      stack.pop();
      solutionRows.pop();
      stats.backtracks++;
      advanceParent();
      continue;
    }
    stack.push({ c: c2, r: firstRow(c2), cols: [] });
  }

  const t = performance.now();
  stats.timeMs = t - t0;
  return { status: 'no-solution', solution: null, stats };
}

function rowColsOf(build: DLXBuild, r: number): number[] {
  // r is a node; walk the row to collect its columns.
  const cols: number[] = [];
  let j = r;
  do {
    cols.push(build.dlx.col[j]);
    j = build.dlx.next[j];
  } while (j !== r);
  return cols;
}

/**
 * Uniqueness check using a non-recursive DLX search that keeps exploring after
 * the first solution and stops as soon as a second, distinct solution is found.
 *
 * The search is an iterative depth-first search. Each stack frame records the
 * column and the row to try next. When a complete solution is reached we
 * record it and backtrack: we pop the top frame and advance the parent to its
 * sibling (uncovering the parent's row restores the sibling's nodes). The
 * search therefore continues from where it left off instead of restarting from
 * the root, which would simply re-discover the same solution.
 */
export function checkUniqueness(size: Size, grid: Grid): UniquenessResult {
  const build = buildSudokuDLX(size, grid);
  const dlx = build.dlx;
  const stats: SolveStats = { timeMs: 0, explored: 0, backtracks: 0 };
  const t0 = performance.now();

  const solutions: Grid[] = [];
  const solutionRows: number[] = [];
  // Each frame holds the column `c` and the row `r` to try next, plus the
  // `cols` captured *before* covering that row. Re-walking the row's linked
  // list at uncover-time is unsafe because covering has spliced the row's
  // non-column nodes out of it.
  // Invariant: for every frame on the stack its row is currently covered and
  // `cols` holds its columns (a freshly pushed frame has `cols = []` and its
  // row not yet covered). After backtracking a parent frame is advanced to its
  // sibling (uncovering the parent's row restores the sibling's nodes), so the
  // search continues from where it left off instead of restarting from the root.
  const stack: Array<{ c: number; r: number; cols: number[] }> = [];

  // Uncover the parent frame's row and advance it to its next row. The parent's
  // row is always covered at this point, so this is well-defined.
  const advanceParent = (): void => {
    if (stack.length === 0) return;
    const parent = stack[stack.length - 1];
    for (let i = parent.cols.length - 1; i >= 0; i--) dlx.uncover(parent.cols[i]);
    parent.r = dlx.down[parent.r];
  };

  if (dlx.allCovered()) {
    // The grid is already complete and valid: it is the unique solution.
    const timeMs = performance.now() - t0;
    stats.timeMs = timeMs;
    const solution1 = new Uint8Array(size * size);
    solution1.set(grid);
    return { status: 'unique', solution1, solution2: null, stats };
  }

  const c0 = dlx.minColumn();
  if (c0 !== -1) stack.push({ c: c0, r: dlx.down[c0], cols: [] });

  while (stack.length > 0) {
    const top = stack[stack.length - 1];
    if (top.r === top.c) {
      // No more rows at this level -> backtrack. The row is already uncovered.
      stack.pop();
      advanceParent();
      continue;
    }
    const cols = rowColsOf(build, top.r);
    for (const col of cols) dlx.cover(col);
    stack[stack.length - 1].cols = cols;
    solutionRows.push(build.dlx.nodeRow[top.r]);
    stats.explored++;
    if (dlx.allCovered()) {
      solutions.push(rowsToGrid(build, solutionRows, size, grid));
      if (solutions.length >= 2) break;
      // Found a solution: continue searching for a second one. Backtrack the
      // row we just covered, pop, and advance the parent so the search resumes
      // from the next branch rather than re-discovering the same solution.
      for (const col of cols) dlx.uncover(col);
      stack.pop();
      solutionRows.pop();
      stats.backtracks++;
      advanceParent();
      continue;
    }
    const c2 = dlx.minColumn();
    if (c2 === -1) {
      // Dead end -> backtrack.
      for (const col of cols) dlx.uncover(col);
      stack.pop();
      solutionRows.pop();
      stats.backtracks++;
      advanceParent();
      continue;
    }
    stack.push({ c: c2, r: dlx.down[c2], cols: [] });
  }

  const timeMs = performance.now() - t0;
  stats.timeMs = timeMs;

  if (solutions.length === 0) {
    return { status: 'no-solution', solution1: null, solution2: null, stats };
  }
  if (solutions.length === 1) {
    return {
      status: 'unique',
      solution1: solutions[0],
      solution2: null,
      stats,
    };
  }
  return {
    status: 'multiple',
    solution1: solutions[0],
    solution2: solutions[1],
    stats,
  };
}
