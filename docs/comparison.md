# Comparative report: one-shot vs. task-based

The Harpia experiment has **not started**; its column is a schema, not
results. Figures are the verified session-derived values from
`one_shot_prompt/metrics.json` and `task_based_prompt/metrics.json`.
Interpretations are labelled; nothing below attributes the whole
difference to task decomposition alone (see Limitations).

## Headline table

| Metric | One-shot | Task-based | Harpia |
|---|---:|---:|---:|
| Status | Failed (output limit) | Completed T11 | **Not started** |
| Wall-clock (sum of sessions) | 12h48m51s | 26h22m06s | — |
| Adjusted execution duration | **9h53m40s** | **20h45m23s** | — |
| Input tokens (uncached) | 313,891 | 1,225,306 | — |
| Output tokens | 413,226 | 1,057,418 | — |
| Reasoning tokens (provider-reported 0) | 0 | 0 | — |
| Cache-read tokens (cumulative) | 16,155,416 | 56,163,796 | — |
| Tokens excl. cache reads | 727,117 | 2,282,724 | — |
| Accounted token volume | 16,882,533 | 58,446,520 | — |
| Recorded API cost | USD 0 | USD 0 | — |
| Tool calls (failures) | 181 (4) | 993 (7) | — |
| Corrective human interventions | 0 | 2 (+1 operational) | — |
| Functional screens delivered | 0/3 | 3/3 | — |
| Agent test suite | none | 182 tests, reproduced passing | — |

## Development efficiency

- The one-shot run stopped at ~9h53m adjusted with no application;
  the task-based run delivered the full application at 20h45m adjusted
  (2.1× the one-shot budget, 2.07× the original ~10 h target). As an
  observed outcome, the task-based run converged to a complete
  deliverable while the one-shot run did not; it did not converge
  *faster* (it used more time and tokens). Whether task decomposition
  itself caused the convergence cannot be isolated in this design:
  the task-based run also received two corrective human interventions
  and more than double the execution budget (see Limitations).
- Planning consumed 57m08s (4.6% of adjusted task-based time) and
  produced the 11-task decomposition that structured all later work.
- Token cost per delivered screen is not meaningful for the one-shot
  run (zero screens). Per *completed task session*, task-based averaged
  ~102k uncached input and ~88k output tokens.
- Inefficiencies are visible in both: one-shot spent its budget on
  repeated algorithmic debugging without an integration milestone;
  task-based spent 4h01m37s on T06, of which roughly the first 3 hours
  pursued a self-imposed generator before the scope intervention.
- Restart overheads: one-shot lost 2h55m11s wall-clock to the Windows
  restart (excluded from adjusted time); T04 lost 4h29m23s post-commit
  (excluded) plus 15k input tokens of confirmation chatter (included
  in token totals).

## Engineering quality

| Dimension | One-shot | Task-based |
|---|---|---|
| Functional completeness | 0/3 screens; starter template | 3/3 screens; entry modes, difficulties, diff view |
| Algorithmic correctness (independent checks) | Recursive/iterative solve tested 9×9 + 16×16 cases correctly; uniqueness `invalid` case wrong; no parallel solver | Recursive/iterative/parallel (cooperative) solve tested cases; uniqueness correct on V1–V4/V11 checks; hard-case/exhaustive proof not attempted |
| Architecture | Engine/UI separation started but UI never built | Engine/screens/workers cleanly separated (task structure) |
| Test quality | Ad-hoc debug scripts, no runner | 182 agent tests pass, but generated-data circularity, fake-worker screen tests, direct `executeRequest` integration tests |
| Known defects (verified) | Missing UI/parallel/workers; `invalid` misclassified | Parallel stats winner-only; backtrack counter includes cleanup; worker exceptions → `no-solution`; no unmount cleanup; invalid≡no-solution in solve path |
| Documentation | Branch README (post-hoc) | Per-task files + README, French; rewritten English branch messages |
| Reproducibility | Session + branch preserved | Session + branch (tree-identical histories) preserved |

## Two different comparisons (do not conflate)

### At an equivalent ~10 h budget

Cumulative adjusted task-based time reaches 9h35m46s at the T05 commit
(planning+T01…T05); the 10 h mark falls ~24 minutes into T06, before
any screen exists (screens arrive in T08–T10, ≈15h–19h cumulative).
The nearest verifiable snapshot at the boundary is therefore the T05
commit (`e17c575` on the published branch), whose state is: project
skeleton, Sudoku model, recursive/iterative/concurrent DLX engines and
uniqueness solver — **no UI, no workers**. The one-shot run at its
~9h53m termination had: partial recursive/iterative engines and
uniqueness code, debug scripts, and the starter-template UI. On
algorithmic-core-at-10h both were incomplete on hard-case evidence;
neither had a usable application.

### Final delivered implementations

Task-based delivered a complete, largely working application at
20h45m with the residual defects listed in its evaluation; one-shot
delivered no application at 9h53m. Efficiency-per-deliverable strongly
favours the completed run, but it used roughly double the time and
3.1× the non-cache token volume (2,282,724 vs. 727,117) and 3.5× the
accounted volume (58.4M vs. 16.9M, cache-dominated).

## Economic considerations

- Recorded API cost is USD 0 in both experiments (local Ollama
  inference). This is **not** zero total cost.
- Local electricity consumption was not metered; no estimate is
  presented as fact. Any future estimate must state assumed average
  package/GPU power, runtime basis (adjusted vs. wall-clock), and PUE
  if the machine is not the whole system.
- Hardware acquisition/depreciation (Ryzen 5 5600G + RX 9060 XT 16 GB
  system, see `environment.md`) is excluded from recorded cost.
- Hypothetical commercial-API-equivalent cost would require a stated
  price sheet and the assumption — not supported here — that another
  model/provider consumes the same token counts. It is therefore not
  computed; if computed later it must be labelled a simulation.

## Limitations

1. **Different durations:** 9h53m40s vs. 20h45m23s adjusted.
2. **Different intervention counts:** 0 vs. 2 corrective (+1
   operational). Causal attribution to decomposition alone is unsafe.
3. **Original ~10 h budget** was exceeded by task-based by design
   decision; see the equivalent-budget reconstruction above.
4. **Single run per approach**, uncontrolled model nondeterminism,
   single specification, single hardware/model configuration.
5. **Context-management differences** are inherent to the approaches
   (continuous session vs. cold-start task sessions with file context);
   cache-read volumes (16.2M vs. 56.2M cumulative) reflect this but are
   not a quality measure.
6. **Agent-generated vs. independent tests:** task-based's 182 passing
   tests are reproduced but partly circular/fake-worker; one-shot had
   no suite. Independent checks here were small and mostly at engine
   level; browser-level race/worker behaviours are code-inspected, not
   browser-reproduced.
7. **Technology selection** was free and self-chosen in both runs.

## Harpia (pending)

The Harpia column above is intentionally empty. The future experiment
must reuse this schema and the validation protocol unchanged, and any
additional models/reviewers or governance steps must be recorded
separately from the primary-model metrics.
