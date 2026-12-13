# Acceptance criteria (shared matrix)

Derived from the original specification. Apply identically to one-shot,
task-based, and (later) Harpia snapshots. Status vocabulary:
Passed / Reported passed / Partially implemented / Failed /
Not implemented / Not tested.

## Play screen

1. Playable 9×9 and 16×16 Sudoku.
2. Multiple difficulty levels for each dimension.
3. Predefined puzzles valid with unique solutions.
4. Immutable initial clues.
5. Conflict detection during play.
6. Completion detection (only a fully valid grid counts as completed).

## Solve screen

7. Manual entry, predefined loading, and file import for 4×4, 9×9,
   16×16, 25×25.
8. Generic engine (same code path for all sizes).
9. Recursive Dancing Links solver.
10. Non-recursive Dancing Links solver (same problems, no recursive
    search/backtracking).
11. Two independent non-recursive searches in opposite candidate orders.
12. Cancellation of the losing search when the winner finishes.
13. Performance comparison of the three algorithms on the same grid
    (time, candidates explored, backtracks) with documented semantics.
14. Non-blocking UI during long searches.
15. Cancellation distinguishes "cancelled" from "no solution".
16. Multiple successive executions without stale state.

## Verify screen

17. Non-recursive Dancing Links based uniqueness verification.
18. Four-way classification: invalid / no-solution / unique / multiple.
19. Search continues after the first solution; stops at the second.
20. `unique` only after exhaustive exclusion of a second solution.
21. Multiple: two distinct solutions displayed with differences highlighted.

## Algorithmic correctness (cross-cutting)

22. Exact-cover construction: four constraint families (cell, row×value,
    column×value, region×value), N³ candidates, 4N² constraints.
23. Dancing Links structural integrity (cover/uncover restore exactly).
24. Correct handling of invalid, unsolvable, empty and complete grids.
25. Exhaustive-search semantics for uniqueness claims; cancellation
    never converted into a mathematical conclusion.
26. Resource cleanup (search structures, workers) on finish/cancel.
27. Deterministic candidate ordering semantics (forward/reverse) as
    specified; statistics honestly labelled (winner-only vs. total work).

## Usability

28. Responsive interface, keyboard-operable controls, visible focus,
    adequate contrast/labels (assessed statically where no browser run
    was performed).

## Retrospective application

See `docs/one_shot_prompt/evaluation.md` and
`docs/task_based_prompt/evaluation.md` for the per-criterion verdicts for
the two completed experiments. The Harpia column is intentionally empty
in `docs/comparison.md` until that experiment is run.
