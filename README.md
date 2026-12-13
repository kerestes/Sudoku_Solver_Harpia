# Sudoku Studio — AI Software-Engineering Benchmark

An experiment on whether structured engineering workflows improve a
**local** coding agent's ability to deliver complex software — without
giving it a larger model.

**Central research question:** Can structured workflows, context
management, validation mechanisms, and agent governance improve the
ability of local language models to complete complex software
engineering tasks without increasing the primary model's computational
power?

The same functional specification (a three-screen Sudoku Studio:
Play, Solve with three Dancing Links strategies, Verify uniqueness —
full original French text in
[`docs/original-prompt.md`](docs/original-prompt.md)) was given to the
same locally hosted model (Bonsai 2.5 27B via Ollama under OpenCode,
on a Ryzen 5 5600G / RX 9060 XT 16 GB / 32 GB RAM Windows 11 + WSL2
machine; see [`docs/environment.md`](docs/environment.md)) under three
development approaches:

1. **One-shot** — one continuous session, no corrective human prompts.
2. **Task-based** — autonomous decomposition into 11 tasks, each in a
   cold-start session (plus 2 corrective human interventions).
3. **Harpia** — governed workflow (focused context, task contracts,
   validation, cross-model review). **Not started yet.**

## Current status

| | One-shot | Task-based | Harpia |
|---|---:|---:|---:|
| Status | Failed (output limit) | Completed | **Not started** |
| Adjusted execution time | 9h53m40s | 20h45m23s | — |
| Input / output tokens | 313,891 / 413,226 | 1,225,306 / 1,057,418 | — |
| Cache-read tokens (cumulative) | 16,155,416 | 56,163,796 | — |
| Accounted token volume | 16,882,533 | 58,446,520 | — |
| Recorded API cost | USD 0 | USD 0 | — |
| Corrective interventions | 0 | 2 | — |
| Screens delivered | 0/3 | 3/3 | — |
| Agent test suite | none | 182 tests (reproduced passing) | — |

Details, corrections to earlier reference figures, and the
equivalent-budget (≈10 h) reconstruction are in
[`docs/comparison.md`](docs/comparison.md). The credibility of this
benchmark rests on transparent evidence, not on a favourable outcome
for any approach; Harpia's column is empty until its experiment runs.

## Repository layout

The `main` branch is the documentation/reproducibility entry point.
Experimental source code stays on its own branches, unmodified:

| Branch | Contents |
|---|---|
| `main` | This documentation, archived sessions, extracted metrics |
| `one_shot_prompt` | One-shot implementation snapshot (`1b90d1d`, tag `sudoku-one-shot-v1`) |
| `task_based_prompt` | Task-based implementation snapshot (`53ae7f3`, tag `task-based-complete`) |
| `harpia` | Future experiment — not started |

- [`docs/methodology.md`](docs/methodology.md) — design, metric and time-accounting definitions
- [`docs/one_shot_prompt/`](docs/one_shot_prompt/README.md) — archived session, metrics, evaluation, incidents
- [`docs/task_based_prompt/`](docs/task_based_prompt/README.md) — 12 archived sessions (planning + T01–T11), metrics, evaluation, incidents
- [`docs/human-intervention-policy.md`](docs/human-intervention-policy.md) — intervention levels and complete record
- [`docs/validation/`](docs/validation/README.md) — shared independent-validation protocol and acceptance criteria
- [`docs/harpia/`](docs/harpia/README.md) — Harpia placeholder (**not started**)

## Reproducing the metrics

Session exports (`docs/*/sessions/*.json`, SHA-256 in each
`evidence/SHA256SUMS.txt`) are processed with the standard-library-only
script:

```bash
python3 scripts/extract-session-metrics.py \
  --directory docs/task_based_prompt/sessions \
  --output docs/task_based_prompt/metrics.json \
  --markdown docs/task_based_prompt/evidence/metrics-table.md
python3 scripts/test_extract_session_metrics.py   # unit tests
```

Definitions (in brief): *input* = uncached input tokens; *cache-read* =
cumulative cached-input reads (not unique tokens, not context size);
*accounted volume* = input + output + reasoning + cache-read +
cache-write (not "newly generated" tokens); session-level totals are
authoritative and discrepancies vs. per-message sums are reported, not
adjusted. Full definitions in
[`docs/methodology.md`](docs/methodology.md).

## Limitations (summary)

One run per approach; uncontrolled model nondeterminism; different
total durations (the task-based run was allowed past the original
~10 h target) and different numbers of corrective human interventions
(0 vs. 2), which limits causal attribution; self-selected stacks.
Both an equivalent-budget comparison and a final-deliverable
comparison are therefore reported separately in
[`docs/comparison.md`](docs/comparison.md).

**Research status:** Harpia experiment pending. Started December 2026.
Author: Alexandre Kerestes.
