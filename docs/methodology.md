# Methodology

## Research question

Can structured engineering workflows, context management, validation
mechanisms, and agent governance improve the ability of a local language
model to complete complex software engineering tasks **without increasing
the computational power of the primary model**?

Three approaches are compared with the same primary model and hardware:

1. **One-shot** — one continuous session from the complete specification.
2. **Task-based** — autonomous decomposition into tasks, each implemented
   in an independent session with no access to previous conversations.
3. **Harpia** — structured workflow with focused context, task contracts,
   validation and cross-model review. *Not started; no results exist.*

## Sources of evidence (in order of authority)

1. Archived OpenCode session exports (`docs/*/sessions/*.json`), exported
   with `opencode session export <id>` and preserved unmodified.
2. Git history and final source snapshots on the `one_shot_prompt` and
   `task_based_prompt` branches (read-only; never modified by this mission).
3. Automated metrics extracted by `scripts/extract-session-metrics.py`
   from (1).
4. Independent technical inspection performed for this documentation
   mission on temporary copies of the branch snapshots (see
   `docs/validation/`). No experimental branch was modified.

## Session recovery

Sessions were enumerated with `opencode session list --format json` in two
project directories:

- `/home/kerestes/Assus_IA_Challenge/Sudoku_Solver_Harpia` (this
  repository): the one-shot session and two non-development sessions.
- `/home/kerestes/Sudoku_Solver_Harpia` (the working clone used for the
  task-based experiment; its commit trees are identical to the published
  `task_based_prompt` branch, commit messages were rewritten in English
  when the branch was published — see the task-based README): planning
  and T01–T11 sessions.

Not every session found belongs to a development flow. Excluded sessions
are inventoried in each experiment README; they are not counted in any
metric. The current documentation session itself is also excluded.

Exports were scanned for credential patterns before archival. No API
keys, passwords, tokens or equivalent secrets were found in the archived
(development-flow) sessions. Absolute home-directory paths appear in tool
calls; they are part of the historical record and are not credentials.
SHA-256 checksums are recorded in each experiment's `evidence/` folder.

## Metric definitions

Extracted by `scripts/extract-session-metrics.py` (Python standard
library only; unit tests in `scripts/test_extract_session_metrics.py`):

- **Input tokens**: uncached input tokens as recorded by OpenCode
  (`info.tokens.input`).
- **Output tokens**: generated tokens (`info.tokens.output`).
- **Reasoning tokens**: provider-reported reasoning tokens. A value of 0
  does **not** imply the model performed no reasoning.
- **Cache-read tokens**: cumulative cache reads across all requests. They
  are not unique tokens and not the size of the active context window.
- **Accounted token volume** = input + output + reasoning + cache-read +
  cache-write. This sum must not be described as "newly generated tokens".
- **Tokens excluding cache reads** = input + output + reasoning.
- **Recorded API cost**: `info.cost`; 0 for local Ollama inference.
- **Tool calls / failures**: tool parts in assistant messages. The
  legacy `tool_failure_count` (parts with `state.status == "error"`)
  is retained unchanged; separately labelled breakdown metrics use
  shell exit codes (`state.metadata.exit`, incl. 124 = timeout),
  a labelled test/compile heuristic, aborted steps, and transport
  failures. Limitation: an exit code alone cannot classify a failed
  test vs. e.g. a no-match `grep`, and interrupted commands may leave
  no completed tool part at all.
- **Adjusted execution duration** is computed by the extractor from
  the machine-readable `docs/*/time-adjustments.json` files
  (session ID, interval, duration, reason, evidence reference,
  exclusion flag), with overlapping intervals merged. It reconciles
  exactly with the documented 9h53m40s (one-shot) and 20h45m23s
  (task-based).
- Session-level token totals are authoritative. The script also sums
  per-message counters and reports the difference
  (`session_minus_message_sum_discrepancy`); discrepancies are documented,
  never silently adjusted. For the task-based sessions, cache-read sums
  match session totals exactly; input differs by ~600 tokens and output
  by ~150–390 tokens per session, consistent with unexported internal
  steps (e.g. title/compaction calls). For the one-shot session the
  differences are +4 input, +387 output, +1,577 cache-read.

## Time accounting

Four distinct quantities are maintained and never conflated:

1. **Wall-clock duration** — `info.time.updated − info.time.created`
   per session.
2. **Adjusted execution duration** — wall-clock minus explicitly
   documented external interruptions/inactive periods only (Windows
   restart; blocked command awaiting human action; post-commit restart
   inactivity). Time spent on failed attempts, debugging and poor
   decisions is **not** removed.
3. **Observed generation duration** — sum over assistant messages of
   `completed − created` timestamps. It is an approximation from
   timestamps, not a measurement of GPU utilisation.
4. **Human intervention time** — recorded where the evidence allows
   (e.g. abort→resume-prompt intervals).

All timestamps in session exports are stored as UTC epoch milliseconds;
local times in incident reports are Europe/Paris (UTC+1 in December).

## Evaluation approach

Both final implementations were evaluated against the original
specification (not against agent-generated task lists) using the shared
acceptance matrix in `docs/validation/acceptance-criteria.md`. Agent-run
test suites were re-executed on temporary copies; additionally, small
independent checks (known puzzles not generated by the agents, invalid /
empty / multiple-solution grids) were run against both engines. Findings
that were only verified statically are labelled as such. No defect was
fixed and no experimental branch was modified.

## Known limitations of the comparison

- One run per approach; no repetition, model nondeterminism uncontrolled.
- Task-based received two corrective human interventions; one-shot
  received none. This asymmetry limits causal attribution.
- A ~10 h execution budget was the original target; the task-based
  experiment was allowed to continue beyond it. Both an
  equivalent-budget comparison and a final-deliverable comparison are
  therefore reported separately in `comparison.md`.
- Technology stacks were self-selected and differ (both React +
  TypeScript + Vite, different versions/tooling).
- Performance counters (`candidatesExplored`, `backtracks`) have
  implementation-specific semantics and are not directly comparable
  without inspection.
