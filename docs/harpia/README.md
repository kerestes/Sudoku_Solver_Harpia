# Harpia experiment

**Status: Not started.**

No Harpia run has been performed for this benchmark. Nothing in this
repository should be read as evidence that Harpia improves quality,
reduces token consumption, or accelerates development.

When the experiment is eventually run, this folder should receive, in
the same layout as the other experiments:

- `README.md` — session inventory (used and excluded sessions, with IDs),
  branch/commit references, and deviations from protocol;
- `metrics.json` — produced by
  `scripts/extract-session-metrics.py` from the archived exports, using
  the identical definitions in `docs/methodology.md`;
- `evaluation.md` — the shared acceptance matrix from
  `docs/validation/acceptance-criteria.md`, applied unchanged;
- `incidents.md` — interruptions, restarts, human interventions
  (classified per `docs/human-intervention-policy.md`);
- `sessions/` — archived OpenCode exports (secret-scanned, checksummed
  in `evidence/SHA256SUMS.txt`).

Hypotheses to evaluate (not conclusions): requirement fidelity, context
efficiency, scope control, planning quality, algorithmic correctness,
independent-validation pass rate, defect detection, development
efficiency, human-intervention requirements, final engineering quality.

The comparison tables in `docs/comparison.md` already contain an empty
Harpia column with the shared metric schema so results can be added
consistently later. Evaluation findings from the retrospective
one-shot/task-based review must not be disclosed to the Harpia
implementation agent before its run.

## Accounting for additional reviewer models

The Harpia workflow may involve reviewer models in addition to the
primary model. [`metrics-schema.json`](metrics-schema.json) (prepared
before any run, all values empty) separates:

- **primary model** consumption (the comparable agent),
- **reviewer model(s)** consumption, listed individually,
- **total workflow** consumption (never presented as primary-model cost),
- sequential (additive) vs. overlapping (wall-clock union) execution time,
- human intervention time, and governance/validation overhead.

Using the same primary model and hardware does **not** imply equal
total computational resources: reviewer calls, extra validation runs,
and governance round-trips are additional work and must be counted
separately. Any future claim about Harpia's efficiency must state
which of these quantities it refers to.
