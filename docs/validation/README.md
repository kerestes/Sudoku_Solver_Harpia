# Independent validation protocol

This protocol is the common yardstick for all three experiments
(one-shot and task-based applied retrospectively; Harpia later, unchanged).
Evaluation findings and acceptance-test implementations from this
retrospective evaluation must **not** be exposed to the future Harpia
implementation agent.

## Principles

- Evaluate against the original specification
  ([`../original-prompt.md`](../original-prompt.md)), not agent-generated
  task lists or agent-generated tests.
- Agent test suites are experimental output ("reported passed"), never
  sufficient evidence of correctness.
- Use externally sourced puzzles with known results, kept separate from
  agent-generated datasets. Where possible, verify expected mathematical
  results with an independent reference solver.
- A timeout or cancelled search is inconclusive; it is never proof of
  no-solution or uniqueness.
- Performance counters are compared only after checking their semantics
  in each implementation (see the task-based evaluation for concrete
  examples).
- Record for every run: command, inputs, expected result, observed
  result, environment, timeout. Never modify the experimental snapshot;
  use a temporary copy.

## Test situation catalogue

| # | Situation | Expected |
|---|---|---|
| V1 | Valid puzzle, known unique solution (4×4, 9×9, 16×16, 25×25) | `solved` + claimed solution independently valid and clue-preserving; uniqueness engine: `unique` |
| V2 | Contradictory givens (immediate conflict) | Verify: `invalid` (not merely unsolvable) |
| V3 | Valid givens, no solution exists | Solve: `no-solution`; Verify: `no-solution` |
| V4 | Multiple solutions | Verify: `multiple` + two distinct valid solutions + correct difference set |
| V5 | Difficult 9×9 / 16×16 / 25×25 (external source) | Correct within stated timeout |
| V6 | Cancellation during a long search | `cancelled`, explicitly non-conclusive; no mathematical conclusion |
| V7 | Repeated successive executions on one instance/session | Identical correct results, no stale state |
| V8 | Navigation away during an active search | Worker/search cleaned up; no orphan computation |
| V9 | Grid replacement during an active search | Stale result cannot be displayed as current |
| V10 | Technical worker failure (exception in engine/worker) | Surfaced as technical error, never converted into a mathematical `no-solution` |
| V11 | Empty grid | A valid complete grid reported (solve); `multiple` (verify) |
| V12 | Already-complete valid grid | Solved/trivially unique without search pathology |

Statuses used in the acceptance matrix:
`Passed` (independently verified) · `Reported passed` (agent tests only)
· `Partially implemented` · `Failed` · `Not implemented` · `Not tested`.
