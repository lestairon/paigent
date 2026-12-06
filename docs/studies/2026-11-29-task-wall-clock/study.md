# Study: why a /step task takes 12-16 minutes, and what would cut it (2026-11-29)

**Status:** under study, not a decision. Read-only: no pipeline text, tool or code was changed, no cargo was run.
**Sources** (all numbers below come from these; no transcript text is quoted):
- Subagent transcripts under `~/.claude/projects/-home-lestairon-projects-agent-world/<session>/subagents/`: agent-world:S53 `a752f1b3…`, agent-world:S54 `4130272b…`, agent-world:S55 `54f8f637…`. Read by [scripts/split4.mjs](scripts/split4.mjs) (span split), [scripts/fails.mjs](scripts/fails.mjs) (failure patterns) and [scripts/revexit.mjs](scripts/revexit.mjs) (review EXIT lines). They print numbers only.
- Ledgers: `.superpowers/sdd/2026-11-28-place-affordances/` (agent-world:S53), `.superpowers/sdd/2026-11-28-homes-lodging-and-place-purchases/` (agent-world:S54), `.worktrees/S55-home-contents-and-privacy/.superpowers/sdd/2026-11-29-home-contents-and-privacy/` (agent-world:S55): progress.md Cost tables, measures.csv.
- Full-check logs in session `54f8f637…`'s scratchpad: t1full.log, t2full.log, t2-full.log, fc3.log, t4-full.log, t4-full2.log, t4f-full.log, t4-unit.log, t4-mod.log, t4-lab.log, t2-wc.log.
- Studies: 2026-11-28-slow-test, 2026-11-24-speculation-and-lanes, 2026-11-27-pipeline-measures, 2026-11-28-model-routing, 2026-11-28-task-size. Rules: `.claude/skills/step/SKILL.md`, `.claude/agents/{implementer,reviewer,planner}.md`.

## Method

- Each transcript is cut into alternating spans. A **model** span runs from an `api-request` record to the last `assistant` record after it. A **tool** span runs from there to the next `api-request`. The spans add up to the spawn's wall time.
- Agents work through REPL scripts. Nested tool calls (Bash, Read, Edit) are logged when the script's result arrives, so a tool span is labelled by the calls logged in it:
  - `cargo-full`: a Bash call with `cargo` and `--workspace`.
  - `cargo-targeted`: another `cargo test`.
  - **full-check wait**: a span of 60 s or more with no cargo call, after a full check has started. This is the wait on a check that moved to the background past its 200 s timeout.
  - `other`: reads, edits, git, short waits.
- Caveats:
  - Advisor calls run inside model turns (they never appear as a tool call), so they are counted as model time. They were not counted separately.
  - A check left running while the model takes turns is counted as model time, so the cargo share is a **lower bound**.
  - Handoff gaps between spawns are taken from start and end timestamps.

## The baseline has to be split at the slow-test fix

The slow-test fix (agent-world:S61, merge `61688a7`, 2026-11-28 19:39 −05:00) reached agent-world:S54's branch through `dcfa7cb` (20:28 −05:00 = 01:28Z). agent-world:S53 and agent-world:S54 T1–T3 ran with the 458 s test still in the suite. agent-world:S54 T4–T8 and agent-world:S55 ran without it.

| Group | Spawns | Wall s | Model s | Full check + wait s | Targeted s | Other s |
|---|---|---|---|---|---|---|
| agent-world:S53 implementers (T1–T6) | 6 | 7,239 | 1,575 | 5,418 | 137 | 109 |
| agent-world:S53 reviewers | 6 | 4,480 | 776 | 3,048 | 0 | 656 |
| agent-world:S54 T1–T3 implementers (before the fix) | 3 | 4,299 | 1,179 | 3,006 | 34 | 80 |
| agent-world:S54 T1–T3 reviewers (before the fix) | 3 | 2,561 | 430 | 2,064 | 0 | 67 |
| agent-world:S54 T4–T8 implementers (after the fix) | 6 | 4,154 | 1,886 | 1,854 | 204 | 210 |
| agent-world:S54 T4–T8 reviewers (after the fix) | 5 | 1,753 | 720 | 969 | 3 | 61 |
| **agent-world:S55 T1–T4 implementers** | 4 | **2,252** | **836** | **1,303** | 70 | 43 |
| **agent-world:S55 T1–T4 reviewers** | 4 | **1,108** | **341** | **712** | 0 | 55 |

The agent-world:S55 implementer and reviewer walls match the ledger Cost table (651, 479, 439, 683 and 242, 280, 263, 324 s; progress.md). Per-task wall (implementer plus review) from each measures.csv `wall_s`: agent-world:S53 T1–T5 1,718, 1,611, 1,545, 1,517 and 1,671 s; agent-world:S54 T1–T3 1,996, 2,237 and 2,627 s. After the fix, tasks with no fix round: agent-world:S54 T4–T6 1,149, 776 and 1,272 s; agent-world:S55 T1–T3 893, 759 and 702 s (progress.md). So the fix already took a task from about 1,500–2,600 s down to about 700–1,300 s.

## Q1. Where a task's time goes now (agent-world:S55 T1–T4, first passes)

- **Full checks: 2,015 of 3,360 s (60%).** The implementers spent 1,303 s in them and the reviewers 712 s.
- **Model, advisor included: 1,177 s (35%).** The implementers spent 836 s and the reviewers 341 s.
- **Targeted cargo tests: 70 s (2%).** **Reads: 34 s** (28 implementer, 6 reviewer). **Edits, git and the rest: 64 s.** Together 3%.
- **Handoffs:** the gaps between spawns were 7 to 23 s, 15 s typical. The one 159 s gap was the T3 respawn after a usage limit (progress.md History).
- A reviewer is mostly waiting. In agent-world:S55 T1's review (`a6c2ad9d`) the diff, report and plan reads were finished by about 33 s, and the agent then waited 174 s on the check. Model time across the four reviews was 63, 66, 71 and 141 s.
- **Extra full checks.** 2 of the 4 agent-world:S55 implementers ran the full check twice (T1, T4). After the fix, so did 3 of the 6 agent-world:S54 implementers. That is about 0.5 extra checks per implementer.
  - Clippy or fmt failures turned up in about 5 of 22 implementer spawns in agent-world:S53–agent-world:S55, one of them still running. This is an **upper bound**: the `clippy::` pattern also matches Rust source returned by reads. This is approximate: it is a pattern count in tool results, and a standalone `fmt --check` would also match.
- **Fix rounds.** T4's single fix round cost a 269 s implementer and a 235 s re-review. Of those, 221 s and 207 s were full checks.

## Q2. How long one full check takes (warm, from the logs, no new build)

The check is the plan's: `cargo test --workspace && clippy -D warnings && fmt --check && wasm32 build`, followed by the module check (agent-world:S55 plan, Global Constraints).

| Log | Compile (`Finished test`) | Crates compiled | Test binaries, sum of `finished in` | Tests passed |
|---|---|---|---|---|
| t1full.log | 8.79 s | 2 | 181.1 s | 1,815 |
| t2full.log | 9.41 s | 2 | 193.0 s | 1,825 |
| fc3.log | 10.79 s | 2 | 196.7 s | 1,832 |
| t4-full2.log | 10.89 s | 1 | 182.8 s | 1,836 |
| t2-full.log (after an edit) | 1.49 s | 10 | 183.3 s | 1,825 |
| t4f-full.log (**partial rebuild** after the fix commit) | 23.06 s | 12 | 185.0 s | 1,825 |

Two logs are left out of the table:
- t2-wc.log is a crate-only run and partly cold (41 crates compiled).
- t4-unit/mod/lab are targeted runs.

**Cold timing is not measured here.** Do it later in a throwaway worktree when nothing else builds. The slow-test study's cold figure was 246.0 s, under agent-world:S54 load.

- **Is the reviewer's run a cache hit? For compiling, yes; for the check as a whole, no.** Only 1 or 2 crates recompile, in 9 to 11 s. The remaining ~95% is test execution, and cargo always re-runs it: 181–197 s.
- **The fast and slow parts.** After the tests, the warm `Finished dev` lines for clippy, wasm32 and the module check add up to under 3 s (t1full.log: 1.73, 0.09, 0.12, 0.06, 0.10 s). fmt was not timed warm; it was 0.7 s cold (slow-test study). Tests run first in the `&&` chain, so a clippy or fmt failure appears only after ~190 s.
- **The test phase runs one binary at a time** (`cargo test` runs test binaries in sequence). In t1full.log the top binaries are all in `lab`: shock_samples_resume 33.95 s (4 tests), residuals 25.47 s (4), app 25.28 s (48), summary 17.48 s (11), retention 13.38 s (8) and export 11.72 s (19). These six take 127 s of the 181 s. Each runs only a few tests on 16 cores (nproc, slow-test study). The world-core unit binary runs 378 tests in 2.56 s.
- The Bash spans match the log sums: 174 to 207 s per agent-world:S55 review check (`split4.mjs`).

## Q3–Q4. Levers

Per-task figures use the agent-world:S55 means: implementer 563 s, review 277 s, about 2.5 full checks per task (1.5 by the implementer, 1 by the reviewer). The savings do not add up: L1 shrinks what L2, L3 and L4 save.

| # | Lever | Estimated saving per task | Gate it touches | Rule text it changes | Owner? |
|---|---|---|---|---|---|
| L1 | **Run test binaries in parallel.** cargo-nextest, or `cargo test --no-run` plus a bounded parallel launcher; `cargo test --doc` kept, because nextest skips doctests. | Test phase 181 s → about 35–50 s; it cannot drop below the 34 s slowest binary. **Estimate, unmeasured.** About 130–150 s per check, so about **325–375 s per task (~40%)**. | None: the same tests and the same exit code | The full-check line planners write into each plan (planner.md:57, "the full check to run before each commit"), and any plan template that carries it | Yes. It adds a tool (nextest is not installed, slow-test study) and changes the runner's process model: each test in its own process. Process-wide statics were checked for one test only. |
| L2 | **Fast parts first:** fmt, clippy and wasm32, then the tests | About 190 s per clippy or fmt failure. At most 0.23 failures per implementer, so **up to 30–50 s per task (upper bound)**. | None: the same commands | Order of the plan's full-check line (planner.md:57) | No: wording inside the planner's existing rule |
| L3 | **The reviewer reuses the check** when the log proves the commit was checked: the checked tree equals HEAD's tree, limited to non-ledger paths (`crates/`, `module/`, `Cargo.*`), because ledger files change during the review, the braced-form `EXIT=0` last line, and the test-result count | The reviewer's 174–207 s, about **~180 s per task (~21%)** today, about 40 s after L1 | "A failing full check always blocks" stays. What changes is **who produces the evidence.** | reviewer.md **The check.** ("run … yourself and do not rely on the implementer's report"); SKILL.md **Hard checks.** ("Each runs the plan's full check itself … it must re-run the suite") | **Yes** |
| L4 | **Targeted tests during the work, the full check once at the end** | The implementers already do this. Targeted runs total 70 s over four tasks, and a second full check came only after a failure. What is left is the 0.5 extra checks: about 100 s per task at most, and it overlaps with L2. | None | implementer.md **Plan format.** stays as written; agent habit only | No |
| L5 | **A cheaper tier for small-diff first reviews** | Bounded by review model time: 63–141 s per agent-world:S55 review. A faster model saves part of it, **perhaps 20–60 s**. This was not measured, and the cargo wait is unchanged. | The soft review judgment | SKILL.md section 4 routing table ("first review of a task: the task's implementer model") | Yes. Routing was an agent-world:S39 ruling. Model-routing study: the two tiers find important+ issues at the same rate (7/83 against 6/70), but they **grade faults differently** (13 of 13). |
| L6 | **Pre-reading by the orchestrator; briefs that carry excerpts** | **Minutes: about 0.** Non-model, non-cargo time was 43 s over four implementers and 55 s over four reviewers. The saving is in tokens and turns, not wall-clock. | None | SKILL.md task loop, task-brief | No |
| L7 | **Overlap:** implementer N+1 runs while review N runs. agent-world:S28's prep notes (`task-N-prep.md`) already pass the reading forward. | Hides up to the 277 s review per task, minus the restarts. The speculation study modelled **22.4%** of task-loop time (M2, conservative) as an upper bound. | Fix-round ownership. Pinned values: a flush is needed on any re-pin. | SKILL.md task loop ("For each task, in order"). One shared target dir, so the full checks contend for it; see `builds: serialized` and the lock, SKILL.md ~256–290. A second worktree has a cold target: 42 s of compiling in the 246 s cold check. | **Yes:** it changes the sequencing |

**Evidence for L3's risk.** All ledgers on main together hold 213 review passes with a `full check: EXIT=` line (`revexit.mjs` over `.superpowers/sdd/`). 2 are non-zero. Both are in the same agent-world:S44 step (2026-11-27-unit-pane-and-page: task-8-review.md and branch-review.md), and both are the known agent-world:S43-D3 node-test flake, not a defect the implementer missed. No Rust step shows an independent run failing.
The 2026-11-27 marker false-pass (`cmd; echo EXIT` exiting 0, the same task-8-review.md) shows why matching HEAD is not enough. The proof has to include the tree hash and the braced `EXIT` line.

## Q5. Ranked recommendation (saving per risk)

1. **L2, fast parts first.** No risk, the gate is untouched, and it costs a few words.
   *Proposal:* "Planner writes the full check as fmt → clippy → wasm32 → module check → workspace tests; measure the extra full checks per implementer over the next step against 0.5."
2. **L1, parallel test binaries.** The largest saving, and the gate is unchanged. Measure before adopting.
   *Proposal:* "In a throwaway worktree with nothing else building, time the warm and cold full check under `cargo test` against nextest (plus `--doc`). Record the pass counts, the binaries' max and sum, and any flake over 3 runs. Owner decides on installing nextest."
3. **L3, reuse with a tree-hash proof.** About 180 s per task today, less after L1. The owner rules on the hard-check wording.
   *Proposal:* "A tool writes `<ledger>/task-N-check.json` (the tree hash of `crates/`, `module/` and `Cargo.*` at HEAD, command, EXIT, test counts) when the implementer's full check ends; the reviewer re-runs only when the tree differs or the record is missing; trial on one Rust step with the owner's ruling recorded on the item."

L7 saves the most after L1, but it touches sequencing, pinned values and the shared target. L1 and L2 shrink the review it would hide, so it is worth revisiting after them. L5 and L6 are cost levers, not time levers.

## Not measured

- Any parallel-runner timing (L1). A cold full check (throwaway worktree, nothing else building). Sonnet review latency on these diffs (L5).
- Why each second full check ran (only failure patterns were counted).
- How long fmt alone takes warm.
