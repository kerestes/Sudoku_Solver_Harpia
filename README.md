udoku Studio — One-Shot Baseline
An experimental evaluation of autonomous software development with a locally hosted language model, using a Sudoku application as a non-trivial algorithmic and engineering challenge.

This repository preserves the outcome of the one-shot experiment for comparison with task-based development and the Harpia engineering workflow. It is an experimental snapshot, not a certified or completed Sudoku application.

Branch: one_shot_prompt · Run outcome: failed (output-limit) · Delivery: partial algorithmic implementation, not a completed web application.

This benchmark is part of Harpia, an experiment in improving the reliability of AI-assisted software engineering. The one-shot branch is retained as a baseline rather than repaired after the run.
Objective
Evaluate whether a local coding agent can implement a complete application from a single initial specification, without corrective human prompts, and measure its ability to maintain mathematical correctness, handle complex data structures, verify its own work, and converge on a working implementation.

The initial specification requested three screens:
- Play: predefined 9×9 and 16×16 Sudoku puzzles with unique solutions.
- Solve: recursive Dancing Links, iterative Dancing Links, and two independent iterative searches exploring candidates in opposite orders, with cancellation of the losing search.
- Verify: iterative Dancing Links to distinguish invalid grids, unsatisfiable grids, unique solutions, and multiple solutions, stopping when a second distinct solution is found.
The solving and verification engines were required to support 4×4, 9×9, 16×16, and 25×25 grids. The application was also expected to remain responsive, support cancellation, and report algorithmic performance.

The technology stack and development methodology were not prescribed by the initial prompt.
What was actually delivered
The following inventory is based on a static review of the published one_shot_prompt branch, rather than on the agent's progress messages. Implementation presence is not equivalent to verified correctness.
Requirement	Evidence in the published snapshot	Assessment
React application	[App.tsx](src/App.tsx), [main.tsx](src/main.tsx)	Starter application only; the entry point still mounts the default Vite demo
Play screen (9×9, 16×16)	Not integrated into the reviewed application entry point	Not delivered as a usable screen
Solve screen (4×4 to 25×25)	Engine functions exist in [solvers.ts](src/sudoku/solvers.ts)	Partial; no usable screen in the reviewed entry point
Verify screen	Uniqueness function exists in solvers.ts	Partial; correctness issues remain and no usable screen is integrated
Generic DLX structure	[dlx.ts](src/sudoku/dlx.ts)	Implemented; final code fixes the intermediate horizontal-link defect
Sudoku exact-cover mapping	buildSudokuDLX	Four constraint families and corrected cell-column indexing
Recursive solver	solveRecursive	Implemented; independent runtime validation pending
Non-recursive solver	solveIterative	Implemented; static review identifies backtracking defects
Parallel forward/reverse solver	Candidate ordering supported by the solver API	Actual concurrent execution, cancellation and cleanup not verified
Uniqueness classification	checkUniqueness	Implemented; exhaustive exploration is not reliable as written
Grid utilities	[grid.ts](src/sudoku/grid.ts)	Parsing, grid representation and validation utilities
Engine tests	[test-engine.ts](scripts/test-engine.ts)	Present; coverage and assertions need independent review


Inspecting the snapshot locally
Use a Node.js release compatible with the project's pinned Vite dependencies. The committed [package.json](package.json) and lockfile describe the chosen stack.
git clone --branch one_shot_prompt https://github.com/kerestes/Sudoku_Solver_Harpia.git
cd Sudoku_Solver_Harpia
npm ci
npm run dev
Open the URL printed by Vite. Expect the starter application, not a finished Sudoku interface. The available package scripts also include:
npm run build
npm run lint
npm run preview
These are the declared project commands, not independently verified successful build or lint results. The engine test script is separate from the package scripts; package.json does not expose an npm test command. Run untrusted or unfinished solver tests only with a process-level timeout and a bounded memory budget.
Technical review of the final source
Exact-cover representation
For an empty Sudoku of side length N, the conventional exact-cover representation has N³ possible assignments and 4N² constraint columns. Each assignment occupies four columns: cell occupancy, row/value, column/value and region/value. The committed builder prefilters candidates using the initial clues and covers constraints already satisfied by those clues.
Grid	Maximum candidate rows	Constraint columns	Maximum data nodes
4×4	64	64	256
9×9	729	324	2,916
16×16	4,096	1,024	16,384
25×25	15,625	2,500	62,500


These are theoretical dimensions before clue filtering, not measured allocations. The actual solver uses indexed typed arrays instead of a dense binary matrix. This is a useful architectural choice independent of the unresolved search defects.

The published DLX implementation now modifies only vertical data-node links during removal and restoration, preserving horizontal row traversal. This addresses the specific reversibility defect seen in the intermediate versions. It does not by itself establish correctness for all operation sequences or callers.
Remaining correctness concerns
The final iterative and uniqueness routines contain several concrete issues identified by source inspection:
- Some branches restore the selected columns in the original coverage order rather than the reverse order. DLX restoration requires inverse ordering when operations overlap.
- When a chosen candidate reaches a dead end, the code removes its frame and advances the parent instead of trying the remaining candidates at that depth. This can omit valid branches.
- The parent-advance helper restores the parent's columns and changes its candidate but does not remove its previous assignment from the selected-row list. The reconstructed grid can therefore diverge from the actual search path.
- After recording a first solution, the uniqueness routine uses the same incomplete exploration strategy. Finding fewer than two solutions through this search is not sufficient evidence of uniqueness.
These are static findings against the committed source, not measurements of the frequency of incorrect results. The recursive engine and all final runtime behavior still require independent validation.
Review of the agent-authored tests
The presence of an independent brute-force counter for small puzzles is a positive development. However, the published test script also illustrates the distinction between writing tests and establishing an adequate correctness oracle:
- Some tests require different search orders to produce identical grids. That is only necessary for a puzzle independently known to have a unique solution; different valid solutions are otherwise acceptable.
- A small-puzzle test group prints an unconditional success for the aggregate check, even though individual failures are recorded separately.
- The section intended to test unsatisfiability accepts any of the four standard classification outcomes. Its fixture is actually satisfiable: the two remaining rows can be 2143 and 4321.
- The committed 25×25 test uses 150 clues, not the easier 450-clue fixture described in the final progress messages. This discrepancy matters for reproducibility.
- Engine-level checks are not a substitute for browser integration, actual parallel execution, cancellation or responsiveness tests.
No full test pass or performance result is asserted here. The source review is limited to publicly retrievable files; the full repository tree could not be enumerated or cloned in the review environment, and the final snapshot was not executed.
Experimental environment
Component	Configuration
Model	Bonsai 2.5 27B (frob/ternary-bonsai-2.5:27b)
Ollama model alias	qwen38-local:64k
Agent	OpenCode
Inference backend	Ollama, local
GPU	AMD Radeon RX 9060 XT, 16 GB VRAM
CPU	AMD Ryzen 5 5600G
RAM	32 GB
Operating system	Windows 11 / WSL2
Configured context	131,072 tokens
Reasoning setting displayed	medium
Seed configured	42
Selected stack	React, TypeScript, Vite


Execution timeline
All timestamps are local time (CET, UTC+01:00).
Event	Date and time
Session started	2026-12-09 21:06:04.343
Connection lost (ECONNRESET)	2026-12-10 03:47:07
Windows Update restart requested (User32, event 1074)	2026-12-10 03:50:47
OpenCode detected server restart	2026-12-10 06:42:18
Session resumed	2026-12-10 06:42:21
Session terminated	2026-12-10 09:54:55.602


The Windows event identifies TrustedInstaller.exe as the process requesting a planned operating system update restart (0x80020003). The connection loss preceded this event; its exact cause has not been established.
Time metric	Duration
Total wall-clock session duration	12h 48m 51s
First execution window, until connection loss	6h 41m 03s
Estimated interruption, until session resumed	2h 55m 14s
Second execution window	3h 12m 35s
Estimated execution time excluding interruption	9h 53m 37s


Using the Windows restart request rather than the connection loss as the interruption boundary gives 9h 57m 17s. These are elapsed-time estimates excluding the known interruption, not measurements of continuous GPU inference. Tool execution, waiting, and other idle periods may still be included.

The experiment therefore ended close to its intended ten-hour execution budget.
Resource consumption
Metric	Recorded value
Input tokens	313,891
Output tokens	413,226
Input + output tokens (excluding cache reads)	727,117
Cache read tokens	16,155,416
Cache written tokens	0
Total accounted tokens	16,882,533
Recorded API cost	$0.00


Cache reads are cumulative across requests. They do not represent unique tokens or the size of the model's context window. Local electricity and hardware costs were not measured.
Observed development behavior
The agent selected React, TypeScript, and Vite and implemented a generic, sparse Dancing Links representation using typed arrays. It also created tests, generated reproducible Sudoku grids, and attempted to diagnose algorithmic and memory-related failures autonomously.

Intermediate code reviews and session logs revealed several issues:
- The initial exact-cover mapping omitted the one-value-per-cell constraint. The agent eventually identified the defect and corrected the mapping, including a subsequent indexing error.
- The original DLX implementation modified horizontal data-node links during column coverage, compromising restoration during backtracking.
- Iterative search and uniqueness verification underwent repeated changes to their backtracking state management.
- Intermediate 16×16 tests exposed runtime errors and reported memory exhaustion.
- The reasoning trace contained repeated reconsideration of conclusions that had already been supported by a concrete counterexample.
Near termination, the agent reported successful 16×16 resolution and millisecond-scale resolution of 25×25 puzzles with at least 450 givens. A 25×25 puzzle with 250 givens (375 empty cells) exceeded a 110-second timeout.

The agent then attempted to revise the test suite, simplify some fixtures, and remove a transcribed hard puzzle it considered unsatisfiable. These changes require independent review. A timeout alone does not establish that the algorithm is correct or that puzzle difficulty is the sole cause.

The final implementation has undergone the limited static review above, but has not yet passed independent runtime acceptance testing. Intermediate defects must not be assumed to remain in the final snapshot, nor should the agent's claims of correctness be treated as verified results.
Final outcome
Metric	Result
Session status	Terminated
Recorded outcome	failed
Termination reason	output-limit
Agent-declared completion	Not reached
Independent acceptance testing	Pending


OpenCode reported:
Error: Response still truncated after two output token limit continuations
The interface displayed a configured context of 131,072 tokens with 66% utilization at termination. The recorded failure was an output-generation limit, not a demonstrated exhaustion of the entire context window or an OOM termination.

The earlier Windows restart was a separate infrastructure interruption.
Comparative evaluation
This snapshot is intended to be compared with two additional development approaches:
Approach	Development process	Outcome
One-shot	Single initial specification, autonomous execution	Failed: output limit
Task-based	Same initial specification, development divided into tasks	Pending
Harpia	Same initial specification, governed engineering workflow	Pending


All approaches should be evaluated against the same independent acceptance suite, with equivalent model configuration, hardware, available execution budget, and documented human interventions.

The terminal screenshot shows the buffer and harpia MCP servers connected, and a working directory named Sudoku_Solver_Harpia. Before treating this run as a strictly Harpia-free baseline, the tool-call history should be audited to verify whether Harpia capabilities or instructions were actually used. Connectivity alone does not establish usage.

The evaluation should measure mathematical correctness, requirement coverage, termination and cancellation behavior, performance on difficult 16×16 and 25×25 grids, resource consumption, and the number of corrective interventions.
Independent evaluation protocol
The comparison should use the same external fixtures and acceptance criteria for all three approaches. Agent-authored tests are evidence of the development process, not the sole acceptance oracle. The baseline source should remain unchanged; independent tests can live in a separate harness or branch.
Evaluation area	Proposed acceptance check
DLX invariants	Compare complete state before and after reversible single and nested coverage sequences
First-solution correctness	Validate every cell, row, column, region and original clue independently
Backtracking	Use fixtures known to require alternative candidates; verify both search orders
Uniqueness	Test zero, one and multiple solutions against an independent oracle; validate both witnesses and ensure they differ
Edge cases	Already solved grids, empty grids, contradictions and locally consistent but unsatisfiable grids
Scale	Use the same fixed 16×16 and 25×25 datasets and per-case resource/time limits
Parallel execution	Verify independent concurrent searches, valid winner selection, cancellation and cleanup
Browser behavior	Check the three screens, input, imports, repeated runs, responsiveness and cancellation
Development cost	Record elapsed time, interruptions, token counts, interventions and auxiliary model use


Classify each fixture as passed, failed, timed out, or not implemented. A timeout is not proof of unsatisfiability. Report incomplete deliveries separately from runtime correctness, and distinguish human workflow approvals from corrective human prompts.

Where feasible, repeat trials with fixed configurations and preserve the original prompt, model identity, runtime versions and tool-call logs. A single run is an observational baseline, not a statistically established performance difference.
Preliminary conclusion
The local model demonstrated meaningful implementation and debugging capabilities, but the session ended with a partial algorithmic implementation and the original frontend scaffold still in place after approximately ten hours of estimated execution and 727,117 non-cache input and output tokens.

This result provides evidence about one autonomous development run under the recorded conditions. It does not establish the general limits of local models or demonstrate the superiority of Harpia. Those conclusions require comparable experiments and independent validation.