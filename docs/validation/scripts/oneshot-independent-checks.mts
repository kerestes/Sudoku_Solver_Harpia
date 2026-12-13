/**
 * Independent acceptance checks for the one-shot snapshot.
 *
 * Post-hoc retrospective harness (written for documentation, after the
 * experiment). Exercises the snapshot's engine API on the externally
 * sourced inputs in ../datasets/inputs.json and on 16x16 puzzles taken
 * from the task-based snapshot's datasets (external to this snapshot),
 * supplied via SUDOKU_TASK_DATASETS_DIR.
 *
 * ISOLATION: do not expose this script, its expected results, or the
 * evaluation findings to the future Harpia implementation agent.
 *
 * Usage:
 *   git archive one_shot_prompt | tar -x -C /tmp/oneshot-snapshot
 *   git archive task_based_prompt | tar -x -C /tmp/task-snapshot
 *   SUDOKU_SNAPSHOT_DIR=/tmp/oneshot-snapshot \
 *   SUDOKU_TASK_DATASETS_DIR=/tmp/task-snapshot/src/data \
 *     ~/Sudoku_Solver_Harpia/node_modules/.bin/tsx \
 *     docs/validation/scripts/oneshot-independent-checks.mts
 * (apply an external timeout, e.g. `timeout 60`; the harness itself
 * imposes no internal limits)
 */
import { pathToFileURL } from 'node:url'
import * as path from 'node:path'
import * as fs from 'node:fs'

const root = process.env.SUDOKU_SNAPSHOT_DIR
const datasetsDir = process.env.SUDOKU_TASK_DATASETS_DIR
if (!root || !datasetsDir) throw new Error('SUDOKU_SNAPSHOT_DIR and SUDOKU_TASK_DATASETS_DIR are required')
const imp = (rel: string) => import(pathToFileURL(path.join(root, rel)).href)

const { solveRecursive, solveIterative, checkUniqueness } = await imp('src/sudoku/solvers.ts')
const inputs = JSON.parse(fs.readFileSync(new URL('../datasets/inputs.json', import.meta.url), 'utf8'))
const out: Record<string, unknown> = {}

const classic = new Uint8Array(inputs.classic9_grid)
const known = inputs.classic9_solution.join('')
const run = (fn: (s: 9, g: Uint8Array) => unknown) => {
  try {
    const r: any = fn(9, classic)
    return { status: r.status, solution_matches_known: r.solution ? Array.from(r.solution).join('') === known : null }
  } catch (e) { return { threw: String(e).slice(0, 200) } }
}
out.classic9_recursive = run(solveRecursive)
out.classic9_iterative = run(solveIterative)
try { out.classic9_uniqueness = { status: checkUniqueness(9, classic).status } } catch (e) { out.classic9_uniqueness = { threw: String(e).slice(0, 200) } }
try {
  const u: any = checkUniqueness(9, new Uint8Array(81))
  out.empty9_uniqueness = { status: u.status, has_solution1: !!u.solution1, has_solution2: !!u.solution2 }
} catch (e) { out.empty9_uniqueness = { threw: String(e).slice(0, 200) } }
try {
  const inv = new Uint8Array(81); inv[0] = 5; inv[1] = 5
  out.invalid9_uniqueness = { status: checkUniqueness(9, inv).status, expected_per_spec: 'invalid' }
} catch (e) { out.invalid9_uniqueness = { threw: String(e).slice(0, 200) } }

// Cross-snapshot 16x16 puzzles (task-based datasets, first 3).
const data16 = JSON.parse(fs.readFileSync(path.join(datasetsDir, 'puzzles-16.json'), 'utf8'))
out.task_dataset_16x16_recursive = []
for (const p of data16.slice(0, 3)) {
  const g = new Uint8Array(p.grid.split(/\s+/).filter(Boolean).map(Number))
  const t0 = Date.now()
  try {
    const r: any = solveRecursive(16, g)
    out.task_dataset_16x16_recursive.push({ difficulty: p.difficulty, status: r.status, elapsed_ms: Date.now() - t0 })
  } catch (e) { out.task_dataset_16x16_recursive.push({ difficulty: p.difficulty, threw: String(e).slice(0, 150) }) }
}
console.log(JSON.stringify(out, null, 2))
