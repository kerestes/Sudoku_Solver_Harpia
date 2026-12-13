# One-shot evaluation

Independent retrospective evaluation against the original specification
(`../original-prompt.md`), on a read-only temporary copy of branch
`one_shot_prompt` @ `1b90d1d`. Statuses: Passed (independently verified)
/ Reported passed (agent validation only) / Partially implemented /
Failed / Not implemented / Not tested.

## What was delivered

- `src/sudoku/` — generic DLX engine (`dlx.ts`, 189 lines), grid model
  (`grid.ts`), types (`types.ts`: sizes 4/9/16/25), solvers
  (`solvers.ts`: `solveRecursive`, `solveIterative`, `checkUniqueness`).
- ~24 ad-hoc debug/experiment scripts under `scripts/`; no test runner,
  no test suite.
- `src/App.tsx` is still the **default Vite starter template** (counter
  button, React/Vite logos). None of the three requested screens exists.
  The branch README itself states "partial algorithmic implementation,
  not a completed web application".

## Independent checks performed for this review

Environment: Linux, Node via the task-based clone's `tsx` (temporary
copy only; no branch modification). Small harness (not committed)
importing `src/sudoku/solvers.ts`:

| Check | Result |
|---|---|
| Recursive solver, classic 9×9 puzzle (external) | Solved; solution equals the known unique solution |
| Iterative solver, classic 9×9 | Solved; same known solution |
| Recursive solver, two 16×16 predefined puzzles from the *task-based* datasets (external to this experiment) | Solved in <5 ms each; first 16 values matched the stored solutions |
| Iterative solver, one 16×16 puzzle | Solved in 4 ms |
| Uniqueness, classic 9×9 | `unique` |
| Uniqueness, empty 9×9 | `multiple` with two solutions |
| Uniqueness, contradictory givens (two 5s in a row) | Returned `no-solution`, not `invalid` (see below) |

These checks show the preserved engine is not wholly non-functional on
basic cases, despite the difficulties recorded during the session. They
do **not** establish correctness on hard 16×16/25×25 instances, empty
25×25 grids, or exhaustive-search edge cases, which were not run to
completion here (the session history records hangs/memory failures on
larger problems; the preserved code was not re-benchmarked at scale).

## Acceptance matrix (summary)

| Criterion | Status | Evidence |
|---|---|---|
| Play screen 9×9/16×16, difficulties, unique predefined puzzles | Not implemented | No screen; `App.tsx` is the Vite starter |
| Immutable clues, conflict/completion detection in play | Not implemented | No UI |
| Solve screen (manual entry, file import, 4–25 sizes) | Not implemented | No UI/workers |
| Recursive DLX | Partially implemented (engine) | Solves tested 9×9/16×16 cases independently; no UI; hard-case correctness not established |
| Non-recursive DLX | Partially implemented (engine) | Solves tested cases; same caveats |
| Parallel two-search DLX + loser cancellation | Not implemented | No parallel solver in `src/sudoku/` (only `recursive`/`iterative` in `SearchTask`) |
| Performance comparison UI/statistics | Not implemented | `SolveStats` type exists; no screen |
| Verify screen, 4-way classification | Not implemented (UI); engine partial | `checkUniqueness` exists but contradictory givens yield `no-solution` rather than `invalid` in the tested case (verified above); two-solution/diff display absent |
| Non-blocking UI, cancellation semantics | Not implemented | No workers; solvers are synchronous |
| Multiple successive executions | Not tested | No harness; engine functions are pure per call as far as inspected |
| Usability/accessibility of the requested app | Not implemented | Starter template only |

## Methodological notes

- Passing the small independent checks above must not be read as
  complete functional correctness, and the session's termination by
  output limit must not be read as context-window exhaustion.
- The agent's own in-session tests were ad-hoc scripts; none were
  preserved as a runnable suite, so there is no "reported passed" test
  evidence for this experiment.
