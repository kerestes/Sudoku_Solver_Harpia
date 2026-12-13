# Acceptance criteria (shared matrix)

Derived from the original specification. Apply identically to one-shot,
task-based, and (later) Harpia snapshots.

Criterion IDs: `PL-*` Play screen · `SO-*` Solve screen · `VE-*` Verify
screen · `AL-*` algorithmic correctness · `UI-*` usability.

Verdicts: **Passed** — independently verified for the full stated scope
of the criterion; **Reported passed** — supported only by agent-generated
validation; **Partially implemented** — implemented for a subset, or
implemented but with a verified deviation; **Failed**; **Not implemented**;
**Not tested**. A criterion verified only on a subset of
sizes/scenarios must not be marked fully `Passed`; the tested subset
(independent / reported / static / manual) is stated with the verdict.
Evidence categories are defined in `results/README.md`; static
inspection never counts as runtime verification.

## Play screen

| ID | Criterion | Evidence reference |
|---|---|---|
| PL-01 | Playable 9×9 and 16×16 Sudoku | Independent harness + manual/browser run per snapshot |
| PL-02 | Multiple difficulty levels for each dimension | Manual/browser run; dataset inspection |
| PL-03 | Predefined puzzles valid with unique solutions | Independent uniqueness check (`scripts/*-independent-checks.mts`) |
| PL-04 | Immutable initial clues | Agent tests + manual run |
| PL-05 | Conflict detection during play | Manual run |
| PL-06 | Completion detection (only a fully valid grid counts) | Manual run |

## Solve screen

| ID | Criterion | Evidence reference |
|---|---|---|
| SO-01 | Manual entry, predefined loading, file import (4×4/9×9/16×16/25×25) | Manual/browser run |
| SO-02 | Generic engine (same code path for all sizes) | Static inspection + independent checks per size |
| SO-03 | Recursive Dancing Links solver | Independent harness (`results/*.json`) |
| SO-04 | Non-recursive Dancing Links solver (same problems, no recursive search/backtracking) | Independent harness + static inspection |
| SO-05 | Two independent non-recursive searches in opposite candidate orders | Static inspection; concurrency model stated explicitly |
| SO-06 | Cancellation of the losing search when the winner finishes | Static inspection + repeated manual runs |
| SO-07 | Performance comparison (time, candidates, backtracks) with documented counter semantics | Static inspection of counters; labelled winner-only vs total |
| SO-08 | Non-blocking UI during long searches | Real-Worker/browser evidence required; fake-worker tests insufficient |
| SO-09 | Cancellation distinguished from "no solution" | Agent tests + manual cancellation (V6/V10) |
| SO-10 | Multiple successive executions without stale state | Repeated manual runs |

## Verify screen

| ID | Criterion | Evidence reference |
|---|---|---|
| VE-01 | Non-recursive Dancing Links based uniqueness verification | Static inspection |
| VE-02 | Four-way classification: invalid / no-solution / unique / multiple | Independent harness cases V1–V4 |
| VE-03 | Search continues after the first solution; stops at the second | Independent harness + counter/time evidence |
| VE-04 | `unique` only after exhaustive exclusion of a second solution | Independent harness (unique cases) |
| VE-05 | Multiple: two distinct solutions displayed with differences highlighted | Manual/browser run; engine-level diff check |

## Algorithmic correctness (cross-cutting)

| ID | Criterion | Evidence reference |
|---|---|---|
| AL-01 | Exact-cover construction: four constraint families, N³ candidates, 4N² constraints | Static inspection |
| AL-02 | Dancing Links structural integrity (cover/uncover restore exactly) | Static inspection + independent solves |
| AL-03 | Correct handling of invalid, unsolvable, empty and complete grids | Independent harness (V1–V4, V11, V12) |
| AL-04 | Exhaustive-search semantics for uniqueness claims; cancellation never converted into a mathematical conclusion | Independent harness + V6 |
| AL-05 | Technical failures (worker/engine exceptions) surfaced as errors, never as `no-solution` | Static inspection + fault-injection/manual run (V10). Distinct from SO-09 user cancellation |
| AL-06 | Resource cleanup (search structures, workers) on finish/cancel/navigation | Static inspection + manual runs (V8/V9) |
| AL-07 | Candidate ordering semantics (forward/reverse) and honest statistic labelling | Static inspection |

## Usability

| ID | Criterion | Evidence reference |
|---|---|---|
| UI-01 | Responsive interface, keyboard-operable controls, visible focus, adequate contrast/labels | Manual/browser assessment; static only where stated |

## Retrospective application

See `../one_shot_prompt/evaluation.md` and
`../task_based_prompt/evaluation.md` for per-criterion verdicts with
evidence references for the two completed experiments. The Harpia
column in `../comparison.md` remains empty until that experiment runs,
and this matrix must not be altered retroactively to fit its results.
