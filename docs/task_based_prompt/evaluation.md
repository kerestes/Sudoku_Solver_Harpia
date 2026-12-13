# Task-based evaluation

Independent retrospective evaluation against the original specification,
on a temporary read-only copy of branch `task_based_prompt` @ `53ae7f3`
(tree-identical to the original clone's HEAD `8f62dfd`). No defect was
fixed; no branch was modified.

## Agent-reported validation (reproduced)

- `npm test` (Vitest 5.1.2, Linux temporary copy): **17 files, 182 tests,
  all passed** (3.69 s). This confirms the agent-reported figure of 182
  passing tests. It does not by itself prove functional correctness.
- The final validation relies mainly on internally generated predefined
  datasets (`src/data/puzzles-{4,9,16,25}.json`: 10/12/12/3 puzzles,
  produced by the agent's offline generator from T06) and on unit tests
  written by the same agent.

## Independent checks performed for this review

Small harness (not committed) importing `src/engine/` directly:

| Check | Result |
|---|---|
| Classic external 9×9 puzzle (not agent-generated): recursive solve | `solved`, equals known unique solution |
| Same puzzle: uniqueness | `unique` |
| Empty 9×9: solve / uniqueness | `solved` (valid grid) / `multiple` |
| Contradictory givens (two 5s in row 0): solve / uniqueness | `no-solution` / `invalid` |
| All predefined puzzles (4×4: 10, 9×9: 12, 16×16: 12, 25×25: 3): recursive solve vs. stored solution; uniqueness of each | 37/37 match stored solutions; 37/37 classified `unique` by the engine under test |

Note the circularity caveat: predefined-puzzle uniqueness is confirmed
by the implementation's own engine on agent-generated data. The classic
external puzzle breaks that circle for 9×9 only.

## Verified observations (code inspection; file paths on the branch)

1. **All three screens exist** and are wired in `src/App.tsx`
   (Play/Solve/Verify, conditional rendering). Play implements 9×9 and
   16×16 with difficulty selection and immutable clues
   (`src/screens/PlayScreen.tsx`); Solve implements manual entry,
   predefined loading, algorithm choice and a performance table;
   Verify implements the four-way classification with a two-solution
   difference view (`SolutionDiffView`).
2. **Cooperative, single-threaded "parallel" solver.**
   `src/engine/solverParallel.ts` interleaves two independent
   `IterativeSudokuSearch` instances step-by-step in one thread; its own
   doc comment states this explicitly ("« Simultanément » s'implémente
   par interleavage coopératif … mono-fil"). Each search has its own
   DLX structure and opposite candidate order (`forward`/`reverse`),
   and the loser is freed when the winner finishes — matching the
   specification's functional requirement (two simultaneous independent
   searches, cancel the loser) but **not** physical parallelism. The
   specification did not require separate OS threads.
3. **Displayed parallel statistics are winner-only.**
   `solverParallel.ts` returns `stats`/`winnerStats` for the winning
   search (plus a separate `loserStats` field); the Solve screen records
   `response.stats` (`src/screens/SolveScreen.tsx`), so the
   performance comparison shown to the user omits the loser's work.
   Total computational work is therefore understated for the parallel
   algorithm.
4. **Backtrack counters include post-solution cleanup.**
   In `src/engine/solverIterative.ts`, `popFrame()` increments
   `backtracks` whenever it uncovers a row, and `finish()`/
   `restoreAll()` pops every remaining frame — including frames popped
   during structural cleanup after a solution was found. Reported
   backtrack counts thus include cleanup steps, asymmetrically vs.
   genuinely exhausted branches. (Effect verified by code reading; the
   exact inflation depends on stack depth at solution time.)
5. **Worker exceptions become mathematical "no-solution".**
   `src/workers/solveWorker.ts` (`onMessage`, `.catch`): any engine
   exception is logged and reported to the main thread as
   `status: 'no-solution'` with zeroed stats. This violates the
   specification's requirement to distinguish technical failure from a
   proven absence of solution (criterion V10).
6. **No cleanup on navigation.** `App.tsx` conditionally renders one
   screen at a time; no screen registers an unmount cleanup
   (`useEffect` absent in `src/screens/*`), so navigating away during a
   search leaves the `SolverRunner`'s worker running until it returns
   a result (criterion V8, statically verified; not reproduced in a
   browser here). By contrast, *changing the grid within* a screen does
   call `runner.cancel()` and invalidates stale results via `runIdRef`
   (`resetExecution` in Solve/Verify screens) — but the runner rejects
   a new run while the cancelled worker is still alive, so an immediate
   restart races with worker teardown (code-level potential; not
   reproduced in a browser here).
7. **Integration tests bypass real Web Workers.**
   `src/workers/integration.test.ts` imports and calls `executeRequest`
   directly (its header says so); screen tests use a fake `Worker`.
   Worker messaging/lifecycle in a real browser is therefore not covered
   by the 182 tests (criterion V10 partially untested).
8. **Solver API conflates invalid with no-solution.**
   `solveSudokuParallel` (and the other solvers) return `no-solution`
   immediately for invalid grids. The Verify path compensates via an
   explicit `hasConflicts` pre-check producing `invalid`
   (`src/engine/uniqueness.ts`) — verified working above — but the
   Solve screen cannot distinguish "invalid puzzle" from "valid but
   unsolvable".
9. **Scope deviation (T06).** An offline generator
   (`scripts/generate-puzzles.ts`) and clue-count objectives were built
   although the specification required only predefined puzzles. The
   predefined sets ship as static JSON, so the *functional* requirement
   is met, at the cost of the T06 overrun documented in `incidents.md`.

## Acceptance matrix (summary)

| Criterion | Status | Notes |
|---|---|---|
Evidence categories per `docs/validation/results/README.md`. Verdicts
below are scoped: `Passed` is used only where the full criterion was
independently tested; subset-tested criteria are `Partially implemented`
with the tested subset stated.

| Criterion | Verdict | Evidence |
|---|---|---|
| PL Play 9×9/16×16, difficulties, unique predefined puzzles | Partially implemented | Independent subset: classic 9×9 engine checks + snapshot predefined sets (`results/task-independent-checks.json`); UI play tested only by agent tests. Immutable clues/conflict/completion implemented (static inspection; agent screen tests) |
| SO Solve sizes 4–25, manual/predefined/file entry | Partially implemented | Entry modes implemented (static); invalid vs unsolvable conflated in solve path (obs. 8) |
| AL Recursive DLX | Partially implemented | Independent subset solved (classic 9×9, stored datasets); hard-case correctness not established |
| AL Non-recursive DLX | Partially implemented | Same subset; counter-semantics caveat (obs. 4) |
| AL Two independent opposite-order searches, loser cancelled | Partially implemented | Cooperative single thread (obs. 2, static + doc comment); loser freed (static) |
| AL Performance comparison | Partially implemented | Winner-only stats for parallel (obs. 3, static); cleanup-inflated backtracks (obs. 4, static) |
| UI Non-blocking execution | Reported passed | Worker/stepped execution implemented; integration tests bypass real workers (obs. 7) |
| AL Cancellation ≠ no-solution | Failed (partial) | User cancellation handled correctly (agent tests + static), but this success does not extend to technical exceptions: worker *exceptions* become `no-solution` (obs. 5, static). Cancellation and exception handling are distinct criteria |
| VE Verify 4-way classification | Partially implemented | Engine-level independent subset V1–V4/V11 passed (`results/task-independent-checks.json`); two-solution diff UI not browser-validated |
| Repeated executions | Reported passed | New worker per run by design |
| Navigation/grid-replacement races | Partially implemented | Grid change handled with a race caveat; navigation not cleaned up (obs. 6) |
| Usability/accessibility | Not tested (static only) | Semantic tabs/labels present in `App.tsx` |

## Architecture notes

Clean separation (`src/engine` is DOM-free TypeScript; screens are thin;
one worker protocol) — a direct consequence of the task decomposition.
Technical debt is concentrated in the worker layer (observations
5–7) rather than the algorithmic core.
