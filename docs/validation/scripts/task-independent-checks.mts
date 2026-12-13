/**
 * Independent acceptance checks for the task-based snapshot.
 *
 * Post-hoc retrospective harness (written for documentation, after the
 * experiment). It does NOT import agent test files; it exercises the
 * snapshot's engine API on the externally sourced inputs in
 * ../datasets/inputs.json plus the snapshot's own predefined datasets
 * (labelled circular where applicable).
 *
 * ISOLATION: do not expose this script, its expected results, or the
 * evaluation findings to the future Harpia implementation agent.
 *
 * Usage:
 *   git archive task_based_prompt | tar -x -C /tmp/task-snapshot
 *   SUDOKU_SNAPSHOT_DIR=/tmp/task-snapshot \
 *     ~/Sudoku_Solver_Harpia/node_modules/.bin/tsx \
 *     docs/validation/scripts/task-independent-checks.mts
 * (any tsx binary works; timeout applied by the caller, e.g. `timeout 120`)
 */
import { pathToFileURL } from 'node:url'
import * as path from 'node:path'
import * as fs from 'node:fs'

const root = process.env.SUDOKU_SNAPSHOT_DIR
if (!root) throw new Error('SUDOKU_SNAPSHOT_DIR is required')
const imp = (rel: string) => import(pathToFileURL(path.join(root, rel)).href)

const { solveSudokuRecursive } = await imp('src/engine/solverRecursive.ts')
const { checkUniqueness } = await imp('src/engine/uniqueness.ts')
const { loadPuzzles } = await imp('src/engine/puzzles.ts')
const { parseGridString } = await imp('src/engine/parse.ts')
const { isValidGrid } = await imp('src/engine/sudoku.ts')

const inputs = JSON.parse(fs.readFileSync(new URL('../datasets/inputs.json', import.meta.url), 'utf8'))
const out: Record<string, unknown> = {}

for (const c of inputs.cases) {
  const grid: number[] = c.id === 'classic9' ? inputs.classic9_grid : c.grid9
  const r = solveSudokuRecursive(grid, 9)
  const u = checkUniqueness(grid, 9)
  out[c.id] = {
    solve_status: r.status,
    solve_solution_valid: r.solutions ? isValidGrid(r.solutions[0], 9) : null,
    solve_matches_known_solution: r.solutions ? JSON.stringify(r.solutions[0]) === JSON.stringify(inputs.classic9_solution) : null,
    uniqueness_result: u.result,
  }
}

// Snapshot's own predefined datasets: solver vs stored solution, and
// the snapshot engine's own uniqueness verdict (circularity caveat).
out.predefined_datasets = {}
for (const size of [4, 9, 16, 25]) {
  const ps = loadPuzzles(size)
  let matches = 0
  let unique = 0
  for (const p of ps) {
    const g = parseGridString(p.grid, size)!
    const s = parseGridString(p.solution, size)!
    const r = solveSudokuRecursive(g, size)
    if (r.status === 'solved' && JSON.stringify(r.solutions![0]) === JSON.stringify(s)) matches++
    if (checkUniqueness(g, size).result === 'unique') unique++
  }
  out.predefined_datasets[String(size)] = { puzzles: ps.length, matches_stored_solution: matches, classified_unique_by_snapshot_engine: unique }
}

console.log(JSON.stringify(out, null, 2))
