/**
 * Dancing Links (DLX) data structure implementing Donald Knuth's Algorithm X.
 *
 * The structure is fully generic: it solves any exact-cover problem described by a
 * set of columns (constraints) and rows (candidate assignments). The Sudoku-to-DLX
 * mapping is done in `buildSudokuDLX` in `solvers.ts`.
 *
 * Node layout (0-based integer indices, stored in typed arrays for performance):
 *   - `next` / `prev` : circular links within the row (and the header row of columns)
 *   - `up`   / `down` : circular links within the column
 *   - `col`    : the column index the node belongs to
 *   - `size`   : per column, the number of currently active rows in that column
 *   - `covered`: per column, 1 when the column is covered (removed from the header)
 *
 * Columns are indexed 1..C (node 0 is the head). The header row links the column
 * headers 1..C in a circle through `next`/`prev`. Iterating `next[0]` therefore
 * visits exactly the active (uncovered) columns.
 */
export class DLX {
  next: Int32Array;
  prev: Int32Array;
  up: Int32Array;
  down: Int32Array;
  col: Int32Array;
  size: Int32Array;
  covered: Uint8Array;
  activeCols: number;

  /** Total number of DLX rows (excluding the head). */
  numRows: number;
  /** For each row id (1..numRows), the list of column ids it occupies. */
  rowCols: Int32Array;
  /** Length of each rowCols entry (number of columns the row occupies). */
  rowColCount: Int32Array;
  /** For each node index, the row id it belongs to (1..numRows). */
  nodeRow: Int32Array;

  constructor(numCols: number, rows: number[][]) {
    const total = 1 + numCols + rows.reduce((a, r) => a + r.length, 0);
    this.next = new Int32Array(total);
    this.prev = new Int32Array(total);
    this.up = new Int32Array(total);
    this.down = new Int32Array(total);
    this.col = new Int32Array(total);
    this.size = new Int32Array(numCols + 1);
    this.covered = new Uint8Array(numCols + 1);
    this.activeCols = numCols;
    this.numRows = rows.length;
    this.rowCols = new Int32Array(rows.reduce((a, r) => a + r.length, 0));
    this.rowColCount = new Int32Array(rows.length + 1);
    this.nodeRow = new Int32Array(total);

    // Head node.
    this.next[0] = 1;
    this.prev[0] = numCols;
    this.up[0] = 0;
    this.down[0] = 0;

    // Column headers 1..numCols.
    for (let c = 1; c <= numCols; c++) {
      this.col[c] = c;
      this.next[c] = c + 1;
      this.prev[c] = c - 1;
      this.up[c] = c;
      this.down[c] = c;
    }
    this.next[numCols] = 0;
    this.prev[1] = 0;

    // Rows.
    let node = 1 + numCols;
    for (let r = 1; r <= rows.length; r++) {
      const cols = rows[r - 1];
      this.rowColCount[r] = cols.length;
      let offset = 0;
      for (const c of cols) {
        const n = node++;
        this.col[n] = c;
        this.nodeRow[n] = r;
        // Insert at the bottom of the column list (before the header).
        this.up[n] = this.up[c];
        this.down[n] = c;
        this.down[this.up[c]] = n;
        this.up[c] = n;
        this.size[c]++;
        this.rowCols[offset++] = c;
      }
      // Link the row's nodes in a circle.
      const start = node - cols.length;
      for (let i = 0; i < cols.length; i++) {
        const a = start + i;
        const b = start + ((i + 1) % cols.length);
        this.next[a] = b;
        this.prev[b] = a;
      }
    }
  }

  /**
   * Remove a node from its column. The row's circular list (next/prev) is
   * intentionally left intact: this is exactly what Knuth's `UD_delete` does.
   * Keeping the row list intact is what allows `uncover` to re-iterate the row
   * and restore each of its nodes to their columns.
   */
  private removeNode(j: number): void {
    const c = this.col[j];
    const u = this.up[j];
    const d = this.down[j];
    this.down[u] = d;
    this.up[d] = u;
    this.size[c]--;
  }

  /** Re-insert a previously removed node into its column (the exact inverse of `removeNode`). */
  private addNode(j: number): void {
    const c = this.col[j];
    const u = this.up[j];
    const d = this.down[j];
    this.down[u] = j;
    this.up[d] = j;
    this.size[c]++;
  }

  /**
   * Cover column c: remove every row of c from all the *other* columns and take
   * c out of the active (header) list.
   *
   * The node of each row that sits inside column c is intentionally kept: it is
   * what allows `uncover` to walk back the exact same set of rows. This is the
   * canonical Knuth DLX semantics.
   */
  cover(c: number): void {
    this.covered[c] = 1;
    this.activeCols--;
    for (let r = this.down[c]; r !== c; r = this.down[r]) {
      for (let j = this.next[r]; j !== r; j = this.next[j]) {
        this.removeNode(j);
      }
      // Keep `r` itself (its node belongs to column c).
    }
    const p = this.prev[c];
    const n = this.next[c];
    this.next[p] = n;
    this.prev[n] = p;
  }

  /** Uncover column c: the exact inverse of `cover`. */
  uncover(c: number): void {
    const p = this.prev[c];
    const n = this.next[c];
    this.next[p] = c;
    this.prev[n] = c;
    this.covered[c] = 0;
    this.activeCols++;
    for (let r = this.up[c]; r !== c; r = this.up[r]) {
      for (let j = this.prev[r]; j !== r; j = this.prev[j]) {
        this.addNode(j);
      }
      // Keep `r` itself (it was never removed).
    }
  }

  /**
   * Find the active column with the smallest number of rows.
   *
   * Returns the column index, or -1 when some active column has zero rows
   * (a dead end). The scan early-exits as soon as a column of size 1 is found
   * (the minimum possible for a live column).
   */
  minColumn(): number {
    let best = -1;
    let bestSize = Number.MAX_SAFE_INTEGER;
    for (let c = this.next[0]; c !== 0; c = this.next[c]) {
      const s = this.size[c];
      if (s === 0) return -1;
      if (s < bestSize) {
        bestSize = s;
        best = c;
        if (s === 1) break;
      }
    }
    return best;
  }

  /** Whether every column is covered, i.e. a complete assignment was reached. */
  allCovered(): boolean {
    return this.next[0] === 0;
  }
}
