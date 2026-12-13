# Observed validation results

## Evidence categories (used throughout the documentation)

| Category | Meaning | Examples in this benchmark |
|---|---|---|
| Agent-generated tests | Tests written by the implementation agent during the experiment | Task-based Vitest suite (182 tests); one-shot ad-hoc `scripts/*debug*.ts` |
| Re-execution of agent tests | Re-running that suite unchanged on a temporary copy | Task-based `npm test`: 17 files, 182 passed (reproduced twice) |
| Independent acceptance tests | Post-hoc harnesses written for this documentation, using externally sourced inputs and expected results fixed in `../expected-results/` | `../scripts/task-independent-checks.mts`, `../scripts/oneshot-independent-checks.mts` |
| Static code inspection | Reading the snapshot source; **not** runtime verification | Parallel-solver interleaving, worker-exception handling, counter semantics, missing unmount cleanup |
| Manual browser validation | Human evaluator's interactive runs | Reported timings in `../datasets/external-benchmarks.json` (evidence pending archival) |

Static-inspection findings are labelled as such in the evaluations and
are never reported as runtime-verified.

## Reproduction record (independent harnesses)

Environment: Linux (WSL2, kernel 6.6.87.2-microsoft-standard-WSL2),
Node v24.21.0, tsx v4.23.15 (`~/Sudoku_Solver_Harpia/node_modules/.bin/tsx`).
Snapshots: fresh `git archive` extractions of `task_based_prompt`
(@ `53ae7f3`) and `one_shot_prompt` (@ `1b90d1d`) into a temporary
directory; no experimental branch was modified.

Commands (external timeouts applied by the caller):

```bash
timeout 120 env SUDOKU_SNAPSHOT_DIR=/tmp/task-snapshot \
  tsx docs/validation/scripts/task-independent-checks.mts \
  > docs/validation/results/task-independent-checks.json

timeout 60 env SUDOKU_SNAPSHOT_DIR=/tmp/oneshot-snapshot \
  SUDOKU_TASK_DATASETS_DIR=/tmp/task-snapshot/src/data \
  tsx docs/validation/scripts/oneshot-independent-checks.mts \
  > docs/validation/results/oneshot-independent-checks.json
```

Both exited 0. Observed outputs are archived in
`task-independent-checks.json` and `oneshot-independent-checks.json`
next to this file. Summary of agreement with
`../expected-results/expected.json`:

- **Task-based**: classic9 solved with the known solution and
  `unique`; empty9 solved (valid grid) and `multiple`; all 37
  predefined snapshot puzzles (4×4: 10, 9×9: 12, 16×16: 12, 25×25: 3)
  reproduce their stored solutions and are classified `unique` **by
  the snapshot's own engine** (circularity caveat applies to this
  subset; the classic9 case is external).
- **One-shot**: classic9 solved by both engines with the known
  solution and `unique`; empty9 uniqueness `multiple` with two
  solutions; **invalid9 uniqueness returned `no-solution` instead of
  the specified `invalid`** (confirmed deviation, see evaluation);
  three task-dataset 16×16 puzzles solved by its recursive engine.

Earlier exploratory harness runs (before this archival) produced the
same outcomes; one transcription error in the archived input dataset
( solution digits transposed, empty-grid length) was detected on
reproduction, corrected programmatically, and re-run — the archived
`inputs.json` now sanity-checks (solution valid, givens respected).

## Not reproduced here

- Manual browser validation (reported external benchmarks) — pending
  the evaluator's grids/screenshots; see `../datasets/external-benchmarks.json`.
- Browser-level worker/navigation races — established by static
  inspection only.
- Hard-case performance at scale (16×16/25×25 exhaustive searches) —
  not run to completion in this retrospective; partial evidence only.
