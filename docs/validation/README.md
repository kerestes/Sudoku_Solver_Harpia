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

## Archived evidence

- `datasets/inputs.json` — exact inputs of the independent harnesses
  (external classic 9×9 with known solution; empty and invalid cases).
- `datasets/external-benchmarks.json` — difficult external benchmarks:
  the evaluator's reported manual results (16×16 with 55 clues:
  recursive 310 ms / iterative 579 ms / cooperative parallel 1,140 ms;
  Everest 9×9 ≈ 5 ms; difficult 25×25 interrupted after 135 s with
  16,036,965 reported candidates). Their exact grids are **pending
  supply by the human evaluator** and are recorded as
  `reported_manual_result_pending_archival`; no grid was invented.
- `expected-results/expected.json` — mathematically expected outcomes,
  fixed independently of any implementation.
- `scripts/` — the retrospective independent harnesses
  (`task-independent-checks.mts`, `oneshot-independent-checks.mts`).
- `results/` — observed outputs with the full reproduction record and
  the evidence-category taxonomy (agent-generated tests, re-execution,
  independent acceptance tests, static inspection, manual browser
  validation). Static inspection is never classified as runtime
  verification.

> **Isolation:** the scripts, expected results, and evaluation
> findings in this folder are post-hoc retrospective material. They
> must not be exposed to the future Harpia implementation agent
> before/during its run.

Statuses used in the acceptance matrix:
`Passed` (independently verified for the stated scope) ·
`Reported passed` (agent tests only) · `Partially implemented` ·
`Failed` · `Not implemented` · `Not tested`. A criterion is never
marked fully `Passed` when only a subset of its dimensions/scenarios
was independently tested; the tested subset is stated.
