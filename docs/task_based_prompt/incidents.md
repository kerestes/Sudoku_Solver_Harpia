# Task-based incidents

All times UTC from the archived session exports.

## T03 — blocked test execution and corrective prompt

- The assistant issued the test command at 2026-12-11 19:50:29 UTC
  (message 23 completed). The command
  `npx vitest run src/engine/scratch.test.ts 2>&1 | head -60` remained
  blocked; the step was interrupted and the abort completed at
  20:44:40 UTC — **54m11s** blocked.
- The session then sat idle until the human's resume prompt at
  20:57:49 UTC — a further **13m10s**.
- The resume prompt (full original French text and English translation:
  [`../original-prompt.md`](../original-prompt.md), prompt 4;
  classification: `../human-intervention-policy.md`) supplied independently observed
  symptoms (hangs on empty/complete/near-complete 4×4 in both engines,
  9×9 scratch hang, TS2322) and required external timeouts for
  algorithmic tests. The agent diagnosed and fixed the engines in the
  remainder of the session.
- **Accounting:** wall-clock 4h12m01s − 54m11s − 13m10s =
  **adjusted 3h04m41s** (matches the previously recorded figure
  exactly). The substantial debugging effort after the resume prompt
  remains fully counted; only the blocked execution and the idle wait
  for the human prompt are excluded.

## T04 — connection loss and Windows restart after completion

- The T04 commit was created at 2026-12-12 02:29:37 UTC (03:29:37 CET;
  original-clone commit `4245596`). The assistant message reporting it
  completed at 02:29:51 UTC.
- A further generation attempt then failed with `provider.transport`
  ECONNRESET (completed 02:30:10 UTC). The next session message is a
  synthetic message at 06:54:22 UTC — consistent with a connection
  failure and a Windows restart during the interval (the session
  evidence proves the gap and the failure; the restart itself is the
  historically reported cause).
- At 06:57:56 UTC the human sent "continue" (operational, Level 0).
  The assistant replied with a short confirmation (14,967 input / 523
  output / 69,632 cache-read tokens) and the session ended.
- **Accounting:** productive duration is measured to the
  commit-reporting message: **3h44m01s** adjusted (3h44m20s if the
  failed post-commit generation attempt is included, as in the
  previously recorded figure). The 4h29m23s post-commit interval is
  **not** counted as execution. Its tokens, however, are real costs of
  the experiment and are included in the definitive token totals (and
  itemised in the README reconciliation).

## T06 — scope intervention (not an external interruption)

- T06 started 2026-12-12 07:53:42 UTC. During autonomous planning the
  agent had introduced an offline puzzle generator with specific
  clue-count targets — beyond the specification, which required only
  predefined validated puzzles.
- After ~3h08m of work the step was interrupted and at 11:01:45 UTC the
  human sent the scope clarification (full text: [`../original-prompt.md`](../original-prompt.md),
  prompt 5; see `../human-intervention-policy.md`), authorising simplification of the
  self-imposed constraints.
- **Accounting:** the full **4h01m37s** (including the time spent on
  the unnecessary generator objectives) is counted as experimental
  execution time. This is agent overhead, not an interruption.

## Other sessions

No other documented external interruptions occur in planning/T01/T02/
T05/T07–T11. Their wall-clock durations are used as adjusted durations.
Long single-generation gaps inside ordinary sessions (model inference
and tool execution) were not subtracted anywhere.
