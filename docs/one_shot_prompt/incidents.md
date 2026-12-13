# One-shot incidents

All times UTC; Europe/Paris (UTC+1) in parentheses where useful.
Timestamps are taken from the archived session
(`sessions/00-one-shot.json`).

## 1. Windows restart during execution (external interruption)

- Last successful assistant message before the failure completed at
  **2026-12-10 02:46:27 UTC** (03:46:27 CET) with a
  `provider.transport` error: "Connection lost while reading the
  response: ECONNRESET".
- The next session message (synthetic) is timestamped
  **2026-12-10 05:42:18 UTC** (06:42:18 CET), when the OpenCode server
  was reachable again and the session resumed autonomously.
- Historical record (from the restart investigation conducted at the
  time): a scheduled Windows restart was requested at 03:50:47 CET via
  Event ID 1074, initiated by TrustedInstaller for a planned OS update.
  That attribution comes from the historical investigation record, not
  from the session export itself, which only proves the connectivity
  loss and the ~2h55m gap.
- **Accounting:** wall-clock 12h48m51s minus the restart gap
  (02:46:27 → 05:42:18 UTC = 2h55m11s) gives an adjusted execution
  duration of **9h53m40s**. This matches the previously estimated
  ~9h54m within boundary rounding. The gap is treated as external
  inactivity; no other long generation gaps were subtracted (e.g. a
  1h24m41s gap between assistant messages during normal generation on
  2026-12-09/10 night remains in the duration, as inference/work time).

## 2. Termination by output-generation limit (final failure)

- The session ended at **2026-12-10 08:54:55 UTC** (09:54:55 CET) with
  error type `output-limit`: "Response still truncated after two output
  token limit continuations".
- This is an **output generation limit**, not exhaustion of the
  131,072-token context window (historical record: ~66% context
  utilisation was displayed at termination). The two must not be
  conflated.
- No corrective human prompt was sent before or after; the experiment
  was preserved as-is on the `one_shot_prompt` branch.

## 3. Other observations

- Exactly one user message exists in the session (the specification);
  all continuation attempts after truncation were automatic.
- The agent selected React + TypeScript + Vite and wrote substantial
  algorithmic code and ad-hoc debug scripts under `scripts/` (24+
  files), but no test runner was configured (`package.json` has only
  `dev`/`build`/`lint`/`preview`).
- Reported difficulties during the session (incorrect exact-cover
  formulation, DLX invariant violations, indexing/backtracking errors,
  unreliable uniqueness verification, repeated reconsideration of
  conclusions, runtime/memory problems on larger grids) are agent-
  observed events in the transcript. Their final status is assessed in
  `evaluation.md`, not assumed here.
