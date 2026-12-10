# Sudoku Solver — AI Software Engineering Benchmark

**An experimental comparison of autonomous, task-based, and governed AI-assisted software development using a locally hosted language model.**

This repository investigates how different software engineering workflows influence the ability of a local AI coding agent to implement, validate, and deliver a complex software application.

The experiment compares three approaches using the same initial specification, the same primary language model, and equivalent hardware conditions:

- **One-shot development:** a single initial prompt, without corrective human intervention.
- **Task-based development:** the same specification divided into sequential development tasks.
- **Harpia-governed development:** a structured engineering workflow using the [Harpia framework](https://github.com/kerestes/Harpia).

The objective is not to compare different language models, but to evaluate the impact of the development methodology surrounding them.

---

## Current Results

| Metric | One-shot | Task-based | Harpia |
|---|---:|---:|---:|
| Status | Failed | Pending | Pending |
| Estimated execution time | 9h 54m | — | — |
| Total wall-clock time | 12h 49m | — | — |
| Input tokens | 313,891 | — | — |
| Output tokens | 413,226 | — | — |
| Tokens excluding cache reads | 727,117 | — | — |
| Cache read tokens | 16,155,416 | — | — |
| Total accounted tokens | 16,882,533 | — | — |
| Recorded API cost | $0.00 | — | — |
| Initial specification prompts | 1 | — | — |
| Corrective human prompts | 0 | — | — |
| Functional screens delivered | 0/3 | — | — |
| Algorithmic implementation | Partial | — | — |
| Independent validation | Pending | — | — |
| Termination reason | Output limit | — | — |

The estimated execution time excludes the known infrastructure interruption caused by a scheduled Windows Update restart. It does not represent continuous GPU inference time.

These results will be updated as the remaining experiments are completed.

---

## 1. Research Motivation

Modern language models have demonstrated considerable capabilities in code generation, algorithmic reasoning, debugging, and autonomous software development.

However, generating code is not equivalent to delivering reliable software.

Long-running development tasks require more than knowledge of programming languages and algorithms. They require:

- Consistent interpretation of requirements.
- Preservation of architectural decisions.
- Mathematical and functional correctness.
- Effective context management.
- Reliable testing strategies.
- Controlled software evolution.
- Prevention of regressions.
- Convergence toward a verified deliverable.

This experiment investigates whether these capabilities can be improved through structured engineering workflows without replacing the primary language model with a larger or more expensive one.

The central research question is:

**Can a structured software engineering workflow improve the reliability, efficiency, and convergence of a local coding agent operating under constrained hardware resources?**

---

## 2. Research Hypotheses

### H1 — Task Decomposition

Dividing a complex software specification into smaller, well-defined tasks may improve requirement adherence, implementation quality, and development convergence.

### H2 — Test-Driven Development

Establishing executable correctness criteria before implementation may reduce the propagation of foundational defects into dependent software components.

### H3 — Context Management

Providing relevant, focused, and persistent project context may reduce redundant reasoning and improve the preservation of previously established decisions.

### H4 — Independent Verification

Independent reviews may identify mathematical, architectural, and functional defects that remain undetected by the original implementation agent.

Using reviewers from different model families may also reduce correlated reasoning errors.

### H5 — Engineering Convergence

A governed development workflow may produce a more complete and reliable implementation within an equivalent execution budget, even when individual model capabilities remain unchanged.

These hypotheses are experimental. None should be considered demonstrated before the comparative evaluation has been completed.

---

## 3. Why Sudoku?

Sudoku provides a well-defined mathematical domain in which software correctness can be evaluated independently of subjective code quality or visual appearance.

While conventional 9×9 Sudoku puzzles are relatively familiar to language models, generalized Sudoku introduces significantly more demanding algorithmic and engineering challenges.

The generalized Sudoku decision problem is NP-complete.

This project builds upon previous algorithmic research available in the author's [Algorithmes repository](https://github.com/kerestes/Algorithmes/tree/main/Java/sudoku).

That research explored:

- Recursive Dancing Links.
- Non-recursive Dancing Links.
- Verification of solution uniqueness.
- Parallel search using opposite candidate traversal orders.
- Graph coloring.
- Constraint propagation and backtracking.
- Parallel backtracking.

The original Java implementations and historical datasets provide additional material for independent evaluation.

They are not supplied to the coding agents as implementation references during the experiments.

---

## 4. The Software Challenge

The requested application is a Sudoku Studio containing three functional screens.

### Screen 1 — Play

An interactive Sudoku game supporting:

- 9×9 grids.
- 16×16 grids.
- Predefined puzzles stored in memory.
- Multiple difficulty levels.
- Immutable initial clues.
- Error detection.
- Completed-grid validation.

Predefined puzzles must possess a unique solution.

### Screen 2 — Solve

A Sudoku solving interface supporting:

- 4×4 grids.
- 9×9 grids.
- 16×16 grids.
- 25×25 grids.
- Manual puzzle entry.
- Loading predefined puzzles.
- File-based puzzle import.
- Algorithm selection.
- Execution statistics.
- Performance comparison.
- Search cancellation.

Three solving strategies are required:

#### Recursive Dancing Links

A conventional implementation of Donald Knuth's Algorithm X using the Dancing Links data structure.

#### Non-Recursive Dancing Links

An iterative implementation preserving the mathematical properties and reversible operations of Dancing Links, without recursive search or backtracking.

#### Parallel Non-Recursive Dancing Links

Two independent iterative Dancing Links engines explore the same Sudoku in opposite candidate traversal orders.

One engine explores candidates in forward order, while the other explores them in reverse order.

The first engine to find a valid solution must trigger cancellation of the other engine and release its associated resources.

This strategy does not partition the Sudoku grid or divide the search space into two exclusive halves.

### Screen 3 — Verify

A Sudoku validity and uniqueness verification interface.

The engine must distinguish:

- Invalid puzzles containing contradictory clues.
- Puzzles with no possible solution.
- Puzzles possessing exactly one solution.
- Puzzles possessing multiple solutions.

The verification engine must use non-recursive Dancing Links and continue searching after finding the first solution.

It may terminate immediately after discovering a second distinct solution.

Uniqueness may only be declared after the absence of a second solution has been established through complete exploration of the relevant search space.

When multiple solutions exist, the application must display two distinct valid solutions and highlight their differences.

### Common Requirements

All algorithmic engines must:

- Support the required grid dimensions through a generic implementation.
- Preserve the original Sudoku clues.
- Correctly manage search and backtracking states.
- Support repeated executions.
- Keep the user interface responsive during long calculations.
- Distinguish cancellation from proven absence of a solution.

The technology stack and internal architecture are not prescribed.

---

## 5. Algorithmic Complexity

Sudoku can be represented as an exact-cover problem.

For a Sudoku of dimension N × N, the conventional exact-cover formulation contains four families of constraints:

1. Each cell contains exactly one value.
2. Each value appears exactly once in each row.
3. Each value appears exactly once in each column.
4. Each value appears exactly once in each region.

The complete candidate matrix contains up to N³ candidate assignments and 4N² constraint columns.

| Grid | Cells | Candidate assignments | Constraints | DLX data nodes |
|---|---:|---:|---:|---:|
| 4×4 | 16 | 64 | 64 | 256 |
| 9×9 | 81 | 729 | 324 | 2,916 |
| 16×16 | 256 | 4,096 | 1,024 | 16,384 |
| 25×25 | 625 | 15,625 | 2,500 | 62,500 |

These values describe the unconstrained representation before candidate elimination based on initial clues.

The challenge is not simply to implement a known algorithm.

It also requires preserving the invariants of a mutable data structure, managing multiple search strategies, correctly restoring state during backtracking, coordinating parallel execution, and establishing solution uniqueness.

A solver may successfully process simple puzzles while remaining mathematically incorrect in more complex situations.

This makes Sudoku particularly suitable for evaluating the difference between apparent functionality and independently verified correctness.

---

## 6. Experimental Methodology

The three development approaches receive the same initial functional specification.

### Experiment A — One-Shot

The coding agent receives the complete specification in a single prompt.

The agent is free to select its architecture, organize its work, create tests, investigate errors, and implement the requested application.

No corrective human prompt is supplied during execution.

This experiment measures the agent's autonomous development capabilities without externally imposed task decomposition.

### Experiment B — Task-Based

The coding agent receives the same initial specification.

Development is divided into smaller, sequentially executed tasks.

The agent does not use the Harpia governance workflow.

This experiment investigates how much improvement can be obtained through task decomposition alone.

Task boundaries and human instructions must be documented. Planned task instructions are distinguished from corrective interventions.

### Experiment C — Harpia

The coding agent receives the same initial specification and operates within the [Harpia](https://github.com/kerestes/Harpia) engineering framework.

The experiment investigates the potential contribution of:

- Project-aware context management.
- Structured task decomposition.
- Explicit task contracts.
- Test-driven development.
- Persistent engineering decisions.
- Independent code reviews.
- Verification before task completion.
- Human governance checkpoints.

Only mechanisms actually used during execution will be attributed to the framework.

Any additional models, reviewers, tools, or human approval steps must be documented separately.

### Controlled Variables

| Variable | Experimental Policy |
|---|---|
| Initial specification | Identical |
| Primary coding model | Identical |
| Model quantization | Identical |
| Model configuration | Identical |
| Hardware | Equivalent |
| Operating environment | Equivalent |
| Target execution budget | Approximately 10 hours |
| Technology selection | Unrestricted |
| Reference Java implementation | Not supplied |
| Independent acceptance tests | Identical |
| Corrective human interventions | Recorded separately |
| Infrastructure interruptions | Documented separately |

Technology selection remains unrestricted because architectural and technological decisions are part of the development process being evaluated.

If the resulting implementations use different technologies, those differences must be considered when interpreting software performance.

---

## 7. Experimental Environment

All experiments are intended to use the following primary hardware and model configuration.

| Component | Configuration |
|---|---|
| Primary model | Bonsai 2.5 — 27B |
| Model distribution | frob/ternary-bonsai-2.5:27b |
| Model alias | Qwen 3.8 27B - Bonsai 2.5 |
| Coding agent | OpenCode |
| Inference backend | Ollama |
| GPU | AMD Radeon RX 9060 XT |
| VRAM | 16 GB |
| CPU | AMD Ryzen 5 5600G |
| System RAM | 32 GB |
| Host operating system | Windows 11 |
| Development environment | WSL2 |
| Configured context window | 131,072 tokens |
| Displayed reasoning level | Medium |
| Seed | 42 |

### Model Configuration

```dockerfile
FROM frob/ternary-bonsai-2.5:27b

PARAMETER num_gpu 999
PARAMETER num_ctx 131072
PARAMETER num_batch 512
PARAMETER draft_num_predict 4
PARAMETER num_thread 10
PARAMETER seed 42
```

The configuration is preserved to improve experimental reproducibility.

The effective runtime configuration, inherited sampling parameters, model digest, and client-side generation limits should also be recorded when available.

A fixed seed does not guarantee identical outputs across different execution conditions.

---

## 8. Repository Organization

This repository uses independent branches to preserve the results of each experiment without merging or sharing their implementation histories.

| Branch | Purpose |
|---|---|
| [main](https://github.com/kerestes/Sudoku_Solver_Harpia/tree/main) | Research methodology and comparative results |
| [one_shot_prompt](https://github.com/kerestes/Sudoku_Solver_Harpia/tree/one_shot_prompt) | Original autonomous implementation |
| task_based_prompt | Task-based experiment — planned |
| harpia | Harpia-governed experiment — planned |

Each experimental branch is intended to contain its own:

- Generated source code.
- Experiment-specific README.
- Development statistics.
- Observed failures.
- Validation results.
- Relevant execution artifacts.

The original implementation produced by each agent must remain preserved, including incomplete or incorrect code.

Any subsequent manual corrections must be clearly separated from the original experimental outcome.

The main branch serves as the research documentation and comparative analysis entry point.

---

## 9. Experiment A — One-Shot Results

**Status: Failed — Output Limit**

The first experiment was executed between December 9 and December 10, 2026.

The agent independently selected React, TypeScript, and Vite.

It produced a partial algorithmic implementation based on a generic Dancing Links structure using typed arrays.

### Positive Observations

The model demonstrated several relevant capabilities:

- Autonomous technology selection.
- Modular algorithmic design.
- Sparse exact-cover representation.
- Automatic test development.
- Reproducible puzzle generation.
- Investigation of mathematical inconsistencies.
- Autonomous debugging.
- Performance measurement.

### Observed Difficulties

During the execution, several problems were identified:

- Incorrect initial exact-cover formulation.
- Violations of Dancing Links structural invariants.
- Indexing errors.
- Incorrect backtracking behavior.
- Unreliable uniqueness verification.
- Repeated reconsideration of established conclusions.
- Runtime errors and reported memory exhaustion during algorithmic tests.
- Insufficient validation of difficult puzzles.

Some foundational defects were corrected during the session.

However, the agent continued encountering difficulties in the implementation and verification of the iterative search engines.

### Execution Statistics

| Metric | Result |
|---|---:|
| Input tokens | 313,891 |
| Output tokens | 413,226 |
| Tokens excluding cache reads | 727,117 |
| Cache read tokens | 16,155,416 |
| Cache written tokens | 0 |
| Total accounted tokens | 16,882,533 |
| Recorded API cost | $0.00 |

Cache reads are cumulative across requests. They do not represent unique tokens or the size of the active context window.

### Execution Timeline

| Event | Date and Time |
|---|---|
| Experiment started | 2026-12-09 21:06:04 |
| Connection reset | 2026-12-10 03:47:07 |
| Scheduled Windows restart requested | 2026-12-10 03:50:47 |
| OpenCode server restart detected | 2026-12-10 06:42:18 |
| Session resumed | 2026-12-10 06:42:21 |
| Session terminated | 2026-12-10 09:54:55 |

Total wall-clock duration: **12h 48m 51s**

Estimated execution duration after subtracting the known interruption: approximately **9h 54m to 9h 57m**.

The Windows restart was confirmed through Windows Event ID 1074, which identified a planned operating system update initiated by TrustedInstaller.

The interruption is treated separately from the agent's final failure.

### Final Termination

The session terminated with the following error:

```text
Error: Response still truncated after two output token limit continuations
```

At termination, OpenCode displayed approximately 66% utilization of the configured 131,072-token context window.

The recorded termination reason was an output-generation limit, not a confirmed exhaustion of the entire context window.

### Delivered Application

The Vite development server was successfully launched and the application was opened in a web browser.

However, the displayed interface remained the default React + Vite starter template.

None of the three requested functional screens had been integrated.

The generated algorithmic code remains available for independent evaluation.

Successful execution of the development server must not be interpreted as successful delivery of the requested application.

The complete experimental implementation and detailed analysis are available in the [one-shot branch](https://github.com/kerestes/Sudoku_Solver_Harpia/tree/one_shot_prompt).

### Experimental Integrity

The execution environment displayed connected Harpia and buffer MCP servers.

The one-shot classification refers to the absence of an explicitly applied Harpia development workflow.

A complete tool-call audit is required to establish whether any Harpia capabilities influenced the execution.

This distinction must be preserved when interpreting comparative results.

---

## 10. Experiment B — Task-Based Results

**Status: Pending**

This experiment will investigate whether structured task decomposition alone can improve the outcome observed during autonomous one-shot development.

The initial functional specification, primary model, hardware, and acceptance criteria will remain equivalent.

Results will be published after execution.

---

## 11. Experiment C — Harpia Results

**Status: Pending**

This experiment will investigate the additional value of a governed engineering workflow beyond task decomposition alone.

The evaluation will consider both the benefits and the operational overhead introduced by Harpia.

Results will be published after execution.

---

## 12. Independent Validation

All implementations will be evaluated against the same external acceptance criteria.

The tests produced by the coding agents are considered part of the experimental output.

They are not, by themselves, sufficient evidence of software correctness.

### Mathematical Correctness

Validation will include:

- Correct representation of all four exact-cover constraint families.
- Preservation of Dancing Links structural invariants.
- Exact restoration of state following cover and uncover operations.
- Correct handling of completely solved grids.
- Correct handling of empty grids.
- Detection of contradictory clues.
- Detection of valid but unsolvable puzzles.
- Preservation of initial clues.
- Verification of returned solutions.
- Correct distinction between zero, one, and multiple solutions.

### Search Correctness

The iterative and recursive engines must produce valid results across equivalent problems.

Different candidate traversal orders may legitimately produce different solutions when a puzzle has multiple solutions.

Uniqueness verification must return two distinct valid solutions when reporting multiple solutions.

A timeout or cancelled search must never be treated as mathematical proof of uniqueness or impossibility.

### Parallel Execution

The parallel implementation will be evaluated for:

- Actual concurrent computation.
- Independence of mutable search structures.
- Correct opposite candidate traversal.
- Validity of the winning solution.
- Effective cancellation of the losing computation.
- Resource cleanup.
- Reliability across repeated executions.

### Application Functionality

Each of the three requested screens will be evaluated independently.

The validation will distinguish:

- Implemented functionality.
- Partially implemented functionality.
- Incorrect functionality.
- Missing functionality.
- Functionality that could not be verified.

### Performance Evaluation

The original Sudoku research includes datasets covering multiple dimensions and difficulty levels.

Particular attention will be given to difficult 16×16 puzzles and selected 25×25 problems.

Performance measurements will include:

- Execution time.
- Candidate assignments explored.
- Backtracking operations.
- Memory consumption.
- Parallel search acceleration.
- Cancellation latency.
- Time required to establish uniqueness.

Puzzle difficulty must not be inferred exclusively from the number of initial clues.

Performance comparisons will only be meaningful for implementations that return mathematically correct results.

---

## 13. Development Process Metrics

The benchmark evaluates not only the resulting software, but also the development process itself.

### Resource Efficiency

- Input tokens.
- Output tokens.
- Cache reads and writes.
- Total wall-clock duration.
- Estimated execution duration.
- Effective inference time, when available.
- Auxiliary model consumption.
- Recorded API costs.
- Hardware resource consumption, when measurable.

### Engineering Reliability

- Functional requirement coverage.
- Mathematical correctness.
- Independent acceptance test results.
- Number of corrective human interventions.
- Defects introduced during development.
- Regressions.
- Unresolved errors.
- Test quality.
- Completion status.

### Reasoning Convergence

Where sufficiently detailed execution logs are available, the experiment will also investigate:

- Repeated reconsideration of established conclusions.
- Decisions reopened without new supporting evidence.
- Time between defect identification and implementation of a correction.
- Repeated debugging of previously encountered problems.
- Preservation of verified engineering decisions.
- Progress toward independently testable deliverables.

These observations will be evaluated using consistent criteria across the three approaches.

They are not intended to infer inaccessible internal model states.

---

## 14. Interpreting the Results

The comparative analysis must distinguish three different questions.

| Comparison | Research Question |
|---|---|
| One-shot vs Task-based | What is the contribution of task decomposition? |
| Task-based vs Harpia | What additional value is provided by the governed engineering workflow? |
| One-shot vs Harpia | What is the overall impact of the framework? |

A successful Harpia implementation would not establish that every Harpia mechanism is independently effective.

Likewise, a failed one-shot implementation does not demonstrate that the underlying language model is incapable of solving the problem.

The experiment evaluates the complete development process under specific operating conditions.

---

## 15. Limitations

This benchmark is an exploratory software engineering experiment.

Its initial limitations include:

- A single primary language model.
- A single hardware configuration.
- A single application specification.
- A limited number of experimental executions.
- Potential differences in selected technology stacks.
- Potential differences in available development context.
- Infrastructure interruptions.
- Runtime and output-generation limits.
- Additional reviewer models or governance mechanisms in the Harpia experiment.

Local inference is also not cost-free. Electricity consumption, hardware depreciation, and operational expenses are not included in the recorded API cost.

The results should therefore be interpreted as experimental evidence rather than universal conclusions about local language models or AI-assisted software engineering.

Future repetitions may be necessary to determine the consistency and statistical significance of the observed differences.

---

## 16. About Harpia

[Harpia](https://github.com/kerestes/Harpia) is an open-source, project-aware engineering workflow for AI coding agents.

Its objective is to provide structured development context, explicit boundaries, reusable engineering practices, and verification guidance.

Harpia is based on the principle that increasing agent autonomy does not automatically increase software reliability.

Reliable AI-assisted engineering requires focused context, explicit responsibilities, observable verification, and meaningful human control.

This benchmark is intended to evaluate that principle under realistic local inference constraints.

---

## 17. Conclusion

The initial one-shot experiment demonstrated that a locally hosted 27-billion-parameter model can autonomously undertake a substantial algorithmic software development task.

It also revealed significant difficulties in maintaining mathematical correctness, preserving verified conclusions, completing interconnected software components, and converging toward a finished application.

Despite approximately ten hours of estimated execution and 727,117 input and output tokens excluding cache reads, the first experiment ended without delivering the requested functional application.

Whether task decomposition alone can overcome these limitations remains an open question.

Whether Harpia provides measurable additional benefits also remains to be established.

**The purpose of this research is not to prove that autonomous local coding agents fail. It is to investigate how software engineering methodology influences their ability to succeed.**

All results, including unsuccessful experiments and incomplete implementations, will be preserved and documented.

---

## Related Projects

- [Harpia — AI Software Engineering Workflow](https://github.com/kerestes/Harpia)
- [Original Sudoku Algorithm Research](https://github.com/kerestes/Algorithmes/tree/main/Java/sudoku)
- [One-Shot Sudoku Experiment](https://github.com/kerestes/Sudoku_Solver_Harpia/tree/one_shot_prompt)

---

**Research status:** In progress

**Author:** Alexandre Kerestes

**Started:** December 2026