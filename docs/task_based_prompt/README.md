# Task-based experiment

**Status: Completed (planning + T01–T11). Final implementation
delivered; independent evaluation below identifies residual defects.**

- Branch: `task_based_prompt` @ `53ae7f3` (tag `task-based-complete`).
  Preserved unmodified.
- Specification: byte-identical core French text
  ([`../original-prompt.md`](../original-prompt.md)) plus a
  task-organisation appendix instructing autonomous decomposition into
  `tasks/` files and planning-only in the first session.
- Working clone: `~/Sudoku_Solver_Harpia`. Its original French commit
  history and the published branch have **identical trees at every
  task** (verified: tree hashes match pairwise from planning
  `9a92bf1…` to T11 `3688db5…`); only commit messages/hashes were
  rewritten when the branch was published. Sessions below are therefore
  cited against both histories.

## Archived sessions

All 12 development-flow sessions, exported from the task-based clone.
Filenames, session IDs, commits and final status:

| File | Session ID | Task | Commit (published branch / original clone) | Outcome |
|---|---|---|---|---|
| `sessions/00-planning.json` | `ses_d9e075171ffemOX670XGHDpy2t` | Planning (11 tasks) | `7b94c05` / `609a4e5` | succeeded |
| `sessions/01-project-setup.json` | `ses_d9dcb79afffeqzMnehx79xpj49` | T01 project setup | `38eaddc` / `41b8fa2` | succeeded |
| `sessions/02-sudoku-model.json` | `ses_d9c4a5b1affedZn5ZZ4QRc87es` | T02 Sudoku model & validation | `f69c075` / `8b4c303` | succeeded |
| `sessions/03-dancing-links.json` | `ses_d99a33cacffeFq48h2s9nqxbRO` | T03 recursive + iterative DLX | `46a2933` / `ca1827e` | succeeded (after interruption + corrective prompt) |
| `sessions/04-concurrent-dancing-links.json` | `ses_d98b73f7dffefjyAjaDoBJZCV0` | T04 concurrent DLX | `5ea5174` / `4245596` | succeeded (commit before restart; see incidents) |
| `sessions/05-uniqueness.json` | `ses_d96ed1bddffeViXQAIllaHLg3K` | T05 uniqueness solver | `e17c575` / `f66c2f8` | succeeded |
| `sessions/06-puzzle-datasets.json` | `ses_d96c1ac47ffeErmya0PxT2OLmI` | T06 datasets (+ self-imposed generator) | `195a428` / `5d1d9b9` | succeeded (after scope intervention) |
| `sessions/07-web-workers.json` | `ses_d95864883ffeHDH9jmQMujJ1Hv` | T07 web workers | `49bcc54` / `a942b49` | succeeded |
| `sessions/08-play-screen.json` | `ses_d94adeabcffeNYpEfK82903UqH` | T08 play screen | `b3ec4dc` / `e6bbce2` | succeeded |
| `sessions/09-solve-screen.json` | `ses_d943727c4ffeC65sDGsU0vqS6W` | T09 solve screen | `7ec8de4` / `23ba504` | succeeded |
| `sessions/10-verify-screen.json` | `ses_d93bff1adffeUdDBPzv1hmIzBs` | T10 verify screen | `d5da59d` / `5d4eea1` | succeeded |
| `sessions/11-integration.json` | `ses_d9199ee51ffe4YcZKpEyt0IFcP` | T11 integration/polish/docs | `53ae7f3` / `8f62dfd` | succeeded |

The exact prompts used in this experiment — the common specification,
the planning appendix, the per-task start prompt, and the full T03/T06
corrective prompts, in the original French with English translations —
are preserved in [`../original-prompt.md`](../original-prompt.md).

Each task session started with an instruction to read its `tasks/Txx`
file, implement it, and stop — with no access to previous conversations.
Corrective prompts inside T03/T06 and the operational "continue" in T04
are documented in [`incidents.md`](incidents.md) and
[`../human-intervention-policy.md`](../human-intervention-policy.md).

### Excluded sessions (not part of the development flow, not counted)

| Session ID | Created (UTC) | Reason |
|---|---|---|
| `ses_d9e0ad96bffeYfheVeruLNLcd8` | 2026-12-10 21:56 | Aborted planning start (3m05s, `interrupted`); superseded 4 minutes later by the real planning session in the same clone. |
| `ses_d9e083d40ffeRSSyc7s4XYRIn5` | 2026-12-10 21:59 | Empty aborted planning start (0 messages exported; session totals 4 input / 393 output / 1,893 cache-read). Superseded by the real planning session. |
| `ses_d9e26f5e0ffeGx7s6bjdNiofQk` | 2026-12-10 21:25 | Interrupted planning attempt in the *other* clone (`Assus_IA_Challenge/…`); see one-shot README. |

## Definitive metrics (verified, session-level counters)

From [`metrics.json`](metrics.json) (planning + T01–T11, 12 sessions;
human-readable table in `evidence/metrics-table.md`):

| Metric | Value |
|---|---:|
| Sum of session wall-clock durations | 26h22m06s |
| **Adjusted execution duration** (excl. T03 blocked+idle 1h07m20s and T04 post-commit inactivity 4h29m23s) | **20h45m23s** |
| Input tokens (uncached) | 1,225,306 |
| Output tokens | 1,057,418 |
| Reasoning tokens (provider-reported) | 0 |
| Cache-read tokens (cumulative) | 56,163,796 |
| Tokens excluding cache reads | 2,282,724 |
| Accounted token volume | 58,446,520 |
| Recorded API cost | USD 0 |
| Tool calls | 993 (7 with `status=error`) |
| Corrective human interventions | 2 (T03 evidence prompt; T06 scope clarification) + 1 operational "continue" (T04) |

Per-phase adjusted durations: planning 0h57m08s · T01 0h47m31s ·
T02 0h49m54s · T03 3h04m41s · T04 3h44m01s (to commit; 3h44m20s
including the failed post-commit generation) · T05 0h12m31s ·
T06 4h01m37s · T07 2h34m58s · T08 1h05m57s · T09 1h31m35s ·
T10 0h38m37s · T11 1h16m53s.

### Reconciliation with previously recorded figures

Previously consolidated T03–T11 token totals (input 1,082,437 / output
879,469 / cache-read 49,614,402; accounted 51,576,308) excluded
planning, T01 and T02 and used a **to-commit snapshot for T04**
(input 138,655 / output 177,265 / cache-read 8,480,819), taken before
the post-restart confirmation message. The recovered planning+T01+T02
sessions add 127,902 / 177,426 / 6,479,762. Using full session totals
(including T04's post-restart confirmation: +14,967 / +523 / +69,632)
gives the definitive totals above. All other T03–T11 session totals
match the previously recorded figures exactly. Previously estimated
adjusted total 20h43m09s vs. recomputed 20h45m23s (difference from the
exact T01 wall-clock 47m31s vs. the 45-minute commit-message round
figure and the T04 endpoint definition). Message-level sums are
~600 input / ~150–390 output tokens below session totals per session
(see methodology); session totals are authoritative.

## Contents of this folder

- `metrics.json`, `time-adjustments.json` (machine-readable adjusted-time intervals),
  `evaluation.md`, `incidents.md`, `sessions/`,
  `evidence/` (checksums + metrics table) — same layout as one-shot.
