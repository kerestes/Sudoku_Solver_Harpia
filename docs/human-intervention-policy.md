# Human intervention policy and record

## Classification

| Level | Type |
|---|---|
| 0 | Operational — restarting a process/session, pressing "continue" after an infrastructure failure |
| 1 | Reporting an observed symptom |
| 2 | Providing objective evidence (reproduction steps, compiler/test output, independent verification results) |
| 3 | Providing a technical diagnosis |
| 4 | Providing implementation guidance |

Scope/requirements clarification is recorded separately; it is not
automatically equivalent to technical assistance. Ordinary task-start
instructions ("read task Txx and do it") are **not** corrective
interventions.

## Complete record

### One-shot experiment

- **Corrective interventions: 0.** The single user message is the
  specification. The session continued autonomously after the Windows
  restart (the agent resumed on its own when the server returned; no
  corrective prompt was supplied).
- Infrastructure interruption: a planned Windows restart (Event ID 1074,
  TrustedInstaller — confirmed in the historical record) terminated
  connectivity mid-generation. This is an environmental event, not a
  human corrective intervention. See
  [`one_shot_prompt/incidents.md`](one_shot_prompt/incidents.md).

### Task-based experiment

Two known corrective interventions, plus one operational continuation:

1. **T03 — blocked execution + objective evidence (Levels 1+2, with an
   execution constraint).** After `npx vitest run
   src/engine/scratch.test.ts` hung for ~54 minutes and was interrupted,
   the human sent a resume prompt (2026-12-11 20:57:49 UTC) listing
   independently observed symptoms (4×4 empty/complete/near-complete
   grids hang in both engines; TS2322 compile error), recommending
   external `timeout` for algorithmic tests (30 s default), and
   explicitly stating a timeout must never be interpreted as
   no-solution/uniqueness/validation. Diagnosis and fix remained the
   agent's responsibility. Full text: first resumed user message in
   [`task_based_prompt/sessions/03-dancing-links.json`](task_based_prompt/sessions/03-dancing-links.json).
2. **T06 — scope/requirements clarification (separate category).** After
   ~3 hours, the human reminded the agent that the specification only
   required predefined validated puzzles, that the offline generator,
   exact clue counts and generation-performance objectives were
   self-imposed during planning, and authorised simplifying them
   (2026-12-12 11:01:45 UTC). The complete T06 duration, including the
   unnecessary work, remains in the experimental cost. Full text: second
   user message in
   [`task_based_prompt/sessions/06-puzzle-datasets.json`](task_based_prompt/sessions/06-puzzle-datasets.json).
3. **T04 — operational (Level 0).** A single "continue" message after a
   connection failure + Windows restart that occurred *after* the T04
   commit (2026-12-12 06:57:56 UTC). It produced only a short
   confirmation message (14,967 input / 523 output / 69,632 cache-read
   tokens) and no implementation work.

## Consequence for interpretation

The one-shot experiment received no equivalent corrective feedback. Any
one-shot vs. task-based difference therefore combines (a) task
decomposition, (b) the two corrective interventions above, and (c) run
variance. Causal claims attributing the whole difference to task
decomposition alone are **not supported** by this design.
