# Task and step size: from the work, or from a target? (agent-world:S51)

**Date:** 2026-11-28 · **Status:** under study, not a decision. The criteria in section 7 are a proposal for the owner and the agent-world:S51 planner. · **For:** agent-world:S51 (parent agent-world:S34)

**Data:** [data/tasks.csv](data/tasks.csv) has one row per plan task: 163 tasks in 23 steps (agent-world:S21 to agent-world:S32, agent-world:S35, agent-world:S36, agent-world:S39, agent-world:S40, agent-world:S43 to agent-world:S49). [data/pairs.csv](data/pairs.csv) has one row per pair of neighbouring tasks in a plan (140). [data/results.json](data/results.json) holds every number below.
**Scripts:**
- [scripts/build.mjs](scripts/build.mjs) joins the 2026-11-28 model-routing tables (tasks, spawns, reviews, attempts) with the 2026-11-27 pipeline-measures tasks table (escaped findings, wall time) and the measures.csv of agent-world:S39 and agent-world:S40. It reads plans, reviews and ledgers through `git show` at 4b17b48. It reads no transcript.
- [scripts/analyze.mjs](scripts/analyze.mjs) reads only the CSVs and writes results.json. [scripts/build-csv.mjs](scripts/build-csv.mjs) is the shared CSV reader.
- [scripts/planner-skills.mjs](scripts/planner-skills.mjs) counts planner transcripts that load a skill. It reads them read-only and prints counts only.
- Run order: `node scripts/build.mjs`, then `node scripts/analyze.mjs`.

## Short answer

- **Task count follows the anchor more than the work.**
  - Steps planned with exactly 8 tasks changed anywhere from 265 to 2471 lines.
  - Lines per task run from 17 (agent-world:S46) to 713 (agent-world:S36), a 40-fold spread, while the task count stays between 5 and 10 in 20 of 24 plans written since the anchor text appeared.
  - The anchor's own figure is the most common count: 9 of those 24 plans have exactly 8 tasks, against 4 of 18 before.
  - The split proposals cite the band as their reason: "6 tasks, inside 5–10", "within 5 to 10", "each has at least 5 tasks", "far past the limit of about 10".
  - The agent-world:S18 spec made "each child step's plan has 5–10 tasks" a pass mark for its own pilot. That is a measure turned into a target, the owner's point, in writing.
- **Size against outcome, up to about 800 lines: weak and mostly not significant.**
  - Fix-round rate by size quartile: 8%, 7%, 10%, 17%.
  - Important-or-worse first-review findings by quartile: 8%, 3%, 6%, 19%.
  - With steps resampled, the top quartile minus the rest is +8 points for fix rounds (95% interval −5 to +21) and +14 for important findings (−3 to +31).
  - Escaped findings, branch-review part only, go the other way: −17 points (−42 to +3).
  - Bigger tasks carry more findings in total, but no more per line.
  - The size effect is on Sonnet (top quartile: 3 of 13 fixed, 4 of 13 with an important finding). It is not on Opus (3 of 23, 3 of 23).
- **Above about 800 lines there is a tail.**
  - 3 of the 5 tasks of 800 lines or more had 2 or 3 fix rounds each (agent-world:S31 T1, agent-world:S31 T7, agent-world:S32 T1). Below 800 the rate is 12 of 138.
  - n is 5, and the two clean ones are agent-world:S36's (Opus, planned after the owner asked for fewer tasks).
  - This is the region agent-world:S36's planner argued about. The data neither confirms its ruling nor refutes it.
- **The per-task overhead is real but smaller than "a dollar".**
  - Implementer plus first review cost a fixed 0.24 dollars per task on Sonnet and 0.80 on Opus, plus about 0.11 to 0.12 dollars per 100 lines.
  - On the median task, about three quarters of the pair's cost is fixed.
  - The orchestrator adds about 0.37 dollars per task, but that slope comes from only 12 steps.
  - Advisor dollars are left out. Whether a merge cuts them was not measured.
- **Estimated saving, with the strict criterion** (neighbouring tasks that name the same test file, are of the same kind and touch no Rust; section 4):
  - 24 tasks fewer in 10 of 23 steps.
  - 4.5 dollars under agent-world:S39's routing, or 11.3 as routing was practised, plus a soft 8.9 dollars of orchestrator time.
  - That is 2% to 5% of the 215 dollars these 163 tasks cost, or 9% with the orchestrator figure.
  - No merged task under this criterion exceeds 589 lines, so the 800-line tail is never reached.
  - A looser criterion (any shared file, same kind) removes 42 to 51 tasks and saves 8 to 23 dollars. It produces merged tasks of 1090 to 1971 lines, past anything in the data.
- **The split side costs more than the task side.**
  - A step's fixed cost is a planner (median 4.1 dollars), a branch review (0.77) and its share of the orchestrator. That is five to ten times a task's.
  - "Exceed about 10 tasks" split agent-world:S20 into 11 children and agent-world:S33 into 4.
  - At least one pair in agent-world:S20 (P10 and P11: both backlog-view code, a single dependency chain, 15 tasks together) was separated by the count alone.
- **The superpowers skill is not where the count comes from.**
  - The installed writing-plans (7.0.2) has no "2–5 minute" text.
  - The planner has no Skill tool, planner.md never names writing-plans, and none of the 50 planner transcripts on disk read it. SKILL.md loads only subagent-driven-development.
  - The skill's own sizing sentence uses no number: "split only where a reviewer could meaningfully reject one task while approving its neighbor". It is the core of the criteria proposed in section 7.

## 1. What was measured, and how

- **Unit.** A plan task, nested in its step. Size is lines added plus deleted in the task's commits, excluding ledgers, plans and generated files (the pipeline-measures rules). 20 tasks have size 0 (unmapped commits, or only ledger writes) and are left out of size results, which leaves 143.
- **Outcomes.**
  - *Own fix rounds*: implementer passes after the first.
  - *First-review findings*: critical and important counted together, and minor, from the review's first findings section.
  - *Branch fix touch*: whether a branch fix wave touched the task.
  - *Escaped findings* (pipeline-measures M3): only the branch-review part is fit to compare across steps, and 30% of escapes could not be tied to a task.
  - *Dollars*: every pass, advisor included. *Wall seconds*: the sum of each pass's own span.
- **New rows.** agent-world:S39 (1 task) and agent-world:S40 (8 tasks) come from their measures.csv. They have no escape count yet. agent-world:S35, agent-world:S36, agent-world:S48 and agent-world:S49 come from the model-routing tables.
- **Plan files.** Paths in each task's `**Files:**` block, read from the plan as it stands at 4b17b48. Ledger and plan paths are dropped. A path counts as a test when it sits under `tests/` or `fixtures/` or is named `*.test.*`.
- **Confounds, stated once.**
  - *The step.* About 45% of the variance in task dollars lies between steps (pipeline-measures study). So within-step figures are given beside the pooled ones.
  - *The model.* Opus got the bigger tasks.
  - *The kind.* Lines understate text tasks: text has a median of 58 lines against 271 for tool tasks, at similar dollars.
  - *Fault labels follow the reviewer's model, not the implementer's* (model-routing study: 13 of 13), so input against unit is not read against size.
  - *Small samples.* Fix rounds are rare: 15 of 163 tasks had any.

## 2. Size against outcome

Size quartiles over the 143 sized tasks (cuts at 61, 168, 272 lines):

| band | tasks | median lines | own fix round | important+ at first review | minor (mean) | branch-review escapes (mean) | median dollars | median wall s |
|---|---|---|---|---|---|---|---|---|
| Q1 | 36 | 36 | 3 (8%) | 3 (8%) | 1.25 | 0.45 | 0.32 | 116 |
| Q2 | 40 | 102.5 | 3 (7%) | 1 (3%) | 1.88 | 0.54 | 0.66 | 168.5 |
| Q3 | 31 | 233 | 3 (10%) | 2 (6%) | 1.48 | 0.12 | 1.01 | 180 |
| Q4 | 36 | 385.5 | 6 (17%) | 7 (19%) | 2.39 | 0.22 | 1.76 | 347.5 |

By the implementer's model (own fix round, then important+, as counts):

| band | Sonnet tasks | Sonnet fix | Sonnet important+ | Opus tasks | Opus fix | Opus important+ |
|---|---|---|---|---|---|---|
| Q1 | 31 | 2 | 2 | 5 | 1 | 1 |
| Q2 | 21 | 2 | 0 | 19 | 1 | 1 |
| Q3 | 11 | 2 | 1 | 20 | 1 | 1 |
| Q4 | 13 | 3 | 4 | 23 | 3 | 3 |

- **Rank correlation with lines.**
  - Fix round: 0.09. Important+: 0.13. Minor: 0.30.
  - Branch-review escapes: −0.15. All escapes: −0.04.
  - Dollars: 0.54. Wall time: 0.44.
  - On Sonnet alone: fix 0.16, important+ 0.18, minor 0.41. On Opus: 0.03, 0.03, 0.12.
- **Within each step** (size ranked inside its step), the larger half against the smaller half:
  - Fix rounds: 9 of 68 against 6 of 68.
  - Important+: 10 of 68 against 3 of 68.
  - Branch-review escapes: 0.35 against 0.39 a task.
  - The larger half is 3.5 times the lines, so per line it is no worse.
- **Bootstrap over steps,** top quartile minus the rest: fix rounds +0.08 (−0.05 to 0.21), important+ +0.14 (−0.03 to 0.31), branch-review escapes −0.17 (−0.42 to 0.03). All three intervals cross zero.
- **The tail.** Every task of 500 lines or more:

| task | lines | files | model | fix rounds | important+ | minor | dollars |
|---|---|---|---|---|---|---|---|
| agent-world:S36 T1 | 1124 | 8 | opus | 0 | 0 | 3 | 4.90 |
| agent-world:S31 T7 | 913 | 7 | sonnet | 2 | 2 | 6 | 9.05 |
| agent-world:S36 T2 | 847 | 6 | opus | 0 | 0 | 5 | 3.39 |
| agent-world:S31 T1 | 823 | 13 | opus | 3 | 2 | 4 | 8.28 |
| agent-world:S32 T1 | 815 | 3 | sonnet | 2 | 1 | 3 | 8.36 |
| agent-world:S25 T7 | 711 | 4 | sonnet | 0 | 0 | 5 | 3.93 |
| agent-world:S35 T6 | 648 | 2 | opus | 0 | 0 | 0 | 1.71 |
| agent-world:S31 T11 | 599 | 3 | sonnet | 0 | 0 | 3 | 2.06 |

  Expected fix-round dollars per task (fix implementer plus re-review), by band:

| lines | tasks | with a fix round | expected fix dollars per task |
|---|---|---|---|
| 0-61 | 35 | 9% | 0.045 |
| 61-168 | 36 | 8% | 0.041 |
| 168-272 | 29 | 10% | 0.116 |
| 272-800 | 29 | 10% | 0.047 |
| 800-up | 5 | 60% | 0.784 |

**Reading.**
- Up to about 800 lines, a bigger task brings more review findings in total but no more per line. Fix rounds are flat, at about 9%.
- So merging two tasks into one of the same total size neither creates findings nor hides them. It puts them into one review. A fix round then re-reads the merged diff, which section 4 prices.
- Above 800 lines the rate jumps, on 5 tasks. Two of the three fixed ones are agent-world:S31's, a step with 12 tasks and 4656 lines. All three were first reviewed on Sonnet, and five of their six faults were labelled input, the label Sonnet reviewers give (model-routing study).
- The honest statement: nothing here argues for tasks smaller than they are. There is a weak sign, on Sonnet, that very large tasks review worse. The data has one task above 1000 lines, so it cannot test agent-world:S36's "well over a thousand lines" case.

## 3. Fixed and per-line cost

- **Linear law** (Theil–Sen, the first implementer plus the first reviewer, own dollars without advisor):

| model | tasks | fixed dollars | dollars per 100 lines | median lines | fixed share at the median |
|---|---|---|---|---|---|
| Sonnet | 67 | 0.24 | 0.11 | 68 | 76% |
| Opus | 67 | 0.8 | 0.12 | 233 | 74% |

  The review is almost all fixed: 0.10 dollars on Sonnet and 0.34 on Opus, plus 0.01 to 0.03 per 100 lines. Reading the brief, the plan context and the diff costs about the same whatever the diff's size, within the range seen.
- **Power law.** Fitted within steps: dollars grow with lines to the power 0.329, and Opus costs ×1.97. It agrees with the pipeline-measures fit (0.30, ×1.95). It is cross-sectional, so it is used below only as an upper bound.
- **Startup.** A first turn writes a median of 7752 tokens of cache for the implementer and 9081 for the reviewer.
- **Orchestrator.** Over the 12 steps with a whole orchestrator transcript, its dollars rise with task count (rank 0.65), about 0.37 dollars a task. The intercept is negative, and bigger steps are also harder, so this figure is soft.
- **Against agent-world:S37's "about a dollar a task".**
  - What a merge actually removes is the fixed part: 0.24 to 0.80 dollars, plus a soft 0.37 of orchestrator time, so about 0.6 to 1.2 dollars.
  - The rest of a task's dollar is per-line work, which moves into the merged task.

## 4. Merge candidates in past plans

- **Neighbouring pairs.** Of 140, 64 name at least one planned file in common, 30 name the same test file, and 53 share a file and are of the same kind.
  - A shared test file stands in for "a test that can only run once both parts exist". It is a proxy: the plan text does not say which test needs which code.
- **Method.**
  - Runs of neighbours that pass a rule are merged greedily within the step.
  - The merged cost uses the linear law of section 3: one fixed part instead of k.
  - It is priced twice: as practised (Opus if any task was on Opus), and under agent-world:S39's routing (Opus when the merged task's planned files exceed 3, or any file is Rust). agent-world:S39 applies the same rule to each task before the merge.
  - Fix risk: the merged task's expected fix dollars for its size band (section 2), less the separate tasks' sum. It is floored at zero, so a merge is never credited with fewer fix rounds.
  - The orchestrator figure is shown apart. The power law is an upper bound.

| rule | tasks removed | steps | dollars of those tasks | saved, agent-world:S39 routing | saved, as practised | orchestrator (soft) | power-law bound |
|---|---|---|---|---|---|---|---|
| shared test file | 25 | 10 | 45.97 | 5.28 | 11.55 | 9.25 | 23.52 |
| shared test, same kind, no Rust (strict) | 24 | 10 | 45.97 | 4.45 | 11.28 | 8.88 | 22.45 |
| shared file, same kind, merged size within the data (≤ 1124 lines) | 42 | 15 | 70.42 | 8.36 | 18.25 | 15.54 | 30.4 |
| shared file, same kind | 51 | 17 | 111.01 | 11.08 | 23.24 | 18.87 | 53.91 |
| any shared file | 57 | 18 | 124.76 | 13.09 | 24.7 | 21.09 | 60.52 |

Runs are cut at a task with no mapped commits, so a stricter rule never removes more tasks than a looser one does on the same chain. The strict rule removes one task fewer than "shared test file" because the kind filter breaks agent-world:S43's run of four into two pairs.

- **The strict runs:** agent-world:S24 T1+T2+T3+T4+T5 (240 lines, 4 files); agent-world:S25 T5+T6 (85 lines, 3 files); agent-world:S26 T2+T3+T4+T5+T6 (506 lines, 4 files); agent-world:S28 T1+T2+T3+T4+T5 (362 lines, 8 files); agent-world:S29 T7+T8+T9 (252 lines, 6 files); agent-world:S43 T3+T4 (187 lines, 11 files); agent-world:S43 T5+T6 (41 lines, 6 files); agent-world:S44 T5+T6+T7 (561 lines, 3 files); agent-world:S45 T1+T2 (121 lines, 2 files); agent-world:S45 T3+T4 (108 lines, 4 files); agent-world:S47 T1+T2+T3 (195 lines, 3 files); agent-world:S49 T7+T8 (589 lines, 4 files).
- **Where the strict runs sit.**
  - Most are text or view tasks on one test file.
  - agent-world:S24 T1 to T5 are five Sonnet tasks, 240 lines in all, on four files.
  - agent-world:S45 is a wording pass over SKILL.md planned as 6 tasks.
  - agent-world:S47 T1 to T3 are 195 lines on 3 files.
  - Three of the runs held a fix round: agent-world:S25 T5 (2 rounds), agent-world:S26 T3 (2) and agent-world:S44 T7 (1). Merged, each of those rounds would have re-read a diff of 85 to 561 lines instead of 28 to 292. Section 2's bands put the extra fix cost at zero for every strict run but one, agent-world:S43 T3+T4, at 3 cents. The bands are flat below 800 lines.
- **agent-world:S39 halves the saving.**
  - A small task on Sonnet carries only 0.24 dollars of fixed cost, so merging two of them saves little.
  - Once the merged task names more than 3 files, agent-world:S39 moves it to Opus, whose fixed cost is 0.80.
  - Under the strict rule 3 of 12 runs move to Opus. Under each loose rule 6 do.
  - A merge rule and the file-count route pull against each other. Section 9 says what that means for agent-world:S50.
- **The loose rules reach past the data.** Any shared file merges agent-world:S36 T1 and T2 (1971 lines), agent-world:S31 T4 to T7 (1841), agent-world:S44 T1 to T7 (1246) and agent-world:S49 T5 to T8 (1090). Those are the merged sizes where the 800-line tail sits and where nothing has been observed. Dropping runs above the largest seen task (1124 lines) leaves 42 tasks and 8.4 dollars under agent-world:S39.
- **Per step.**
  - The strict rule removes about 2 tasks in each step it touches: 0.45 dollars under agent-world:S39, or 1.1 as practised, plus about 0.9 of orchestrator time.
## 5. Where the task count comes from

- **The anchor text.**
  - It came in with cd4b3e7 (2026-11-24, agent-world:S18 Task 2). `git log -S` finds each of "median 8 plan tasks", "5–10 tasks", "about 10 tasks" and "about 4 tasks" only there.
  - It copies the agent-world:S18 spec section 5. That section measured 16 past steps (median 8, range 3 to 22) and then turned the measurement into guidance: "Each part should land at 5–10 tasks."
  - The same spec's pilot marks (section 8) judge a split good if "each child step's plan has 5–10 tasks".
- **Other numeric anchors.**
  - None in validate-plan.mjs or its rule modules, except `parts-count` (a split has at least 2 parts). The agent-world:S18 planner ruled against a band check: "no hard 5–10 band per part; why: the spec says about".
  - None in SKILL.md: its numbers are fix-round caps, timeouts and agent-world:S39's 3-file route.
  - The planner's own `task_count` output is a count, not a target.
- **Before and after.** Plans whose first commit precedes cd4b3e7 (the pre-pipeline plans, agent-world:S13 to agent-world:S18) against those after:

| plans | count | median tasks | quartiles | range | in 5–10 | exactly 8 |
|---|---|---|---|---|---|---|
| before the anchor | 18 | 7 | 5–8 | 3–22 | 11 | 4 |
| after the anchor | 24 | 8 | 6–8 | 1–12 | 20 | 9 |

  The eras differ: before was world and Rust work, after was pipeline tooling. So the medians alone prove little.
- **Stronger evidence.**
  - *The count compresses the work.* Across steps, task count and lines change rank together (0.66), but lines span 65-fold (72 to 4656) while counts span 1 to 12. Steps with exactly 8 tasks changed 265 to 2471 lines.
  - *Split children are the thin ones.* Children of the agent-world:S20 and agent-world:S33 proposals have a median of 132 lines a task, against 219 for the other steps (agent-world:S32 agent-world:S35 agent-world:S36 agent-world:S39 agent-world:S40 agent-world:S47 agent-world:S49). Both groups have a median of 8 tasks. The children include most text-only steps (agent-world:S24, agent-world:S45, agent-world:S46), and text is low in lines, so kind is a confound.
  - *Plans drift up to the anchor.* Of the 15 children planned from an estimate, none came in under it and eight came in above. Six of the eight landed on exactly 8: agent-world:S22 7 to 8, agent-world:S23 6 to 8, agent-world:S25 7 to 8, agent-world:S27 6 to 8, agent-world:S28 5 to 8, agent-world:S30 7 to 8. The other two are agent-world:S31 (8 to 12) and agent-world:S44 (9 to 10).
  - *The plans that broke the band had a reason from outside.* agent-world:S36 has 3 tasks because the owner asked "Can't these tasks be batched?". agent-world:S39 is one task, a table edit. agent-world:S47 is 3 tasks of fixes from a walk. agent-world:S37's spec, not yet planned, rules two tasks for the same reason agent-world:S36 gave.
- **The superpowers skill.**
  - Installed: writing-plans 7.0.2. It has no "2–5 minute" sentence. Its "Task Right-Sizing" says: "A task is the smallest unit that carries its own test cycle and is worth a fresh reviewer's gate … split only where a reviewer could meaningfully reject one task while approving its neighbor."
  - The planner agent cannot load it. planner.md's `tools:` list has no `Skill` tool, and the text never names writing-plans. The plan template's "REQUIRED SUB-SKILL" line names subagent-driven-development, and SKILL.md (the orchestrator) loads only that.
  - Confirmation: of the 50 planner transcripts on disk, none calls the Skill tool or reads writing-plans' SKILL.md file (scripts/planner-skills.mjs).
  - So the count comes from planner.md's anchors, not from the skill. The brief's "bite-sized 2–5 minute steps" is not in the installed version.
  - subagent-driven-development's batching reference says to send "several small edits of the same kind" to one subagent. /step does not use it.

## 6. The split side

- **Both proposals on `main` cite the band.**
  - agent-world:S20 (2026-11-24, 11 parts, 75 tasks) gives "Size. Built whole it would be about 75 tasks, far past about 10". Every part's Rule check ends with its count, the first "6 tasks, inside 5–10".
  - agent-world:S33 (2026-11-26, 4 parts, 26 tasks) gives "far past the limit of about 10". Each part has "N tasks, within 5 to 10", and it says "No part should be cut smaller: each has at least 5 tasks".
  - No other `*-split.md` exists. agent-world:S18 also planned the split format, not a split.
- **Parts kept apart by the count.** agent-world:S20 P10 and P11 are both backlog-view code (`lib/view-*.mjs`, `backlog-view/`). P11 reads P10's sources, and neither is needed on `main` by anyone else first. Together they come to 15 tasks. Of the split clauses, only "exceed about 10" is cited against them. Section 7's review-load clause might still split them, since as built they changed about 6600 lines. They became agent-world:S30 and agent-world:S31: two planners (4.44 and 6.13 dollars), two branch reviews (0.57 and 1.30) and two orchestrator runs (1.57 and 6.08).
- **"One part must merge before another can start" is read as task order.** agent-world:S33 P3 "must merge after P1, which edits SKILL.md". agent-world:S20 P3 "needs P2's Attempts reader". Within one step, tasks already run in order. The clause earns a split only when something outside the split needs the first part on `main`, as agent-world:S20 P1 did: it was urgent for agent-world:S9's numbering.
- **Kept whole because a part was small.** No proposal or plan quotes "fewer than about 4". The clause can only show in plans that were not split, and those plans do not say why. There is no evidence either way.
- **Padding.**
  - agent-world:S33 P4 became agent-world:S46. It is record edits on backlog items, "no code", estimated at 5 tasks, inside the band. It changed 84 lines in 5 tasks for 10.84 dollars, the dearest per line in the population, with 2 fix rounds.
  - agent-world:S33 P3 became agent-world:S45, a wording pass over one file in 6 tasks.
  - Both could have stood as one or two tasks, inside a neighbour or apart. The band gave them their size.
- **The cost.** A step's fixed cost is a planner (median 4.1 dollars), a branch review (0.77) and its orchestrator overhead, against 0.24 to 0.80 for a task. One step too many costs as much as about five to ten tasks too many.
  - There is an offset: steps with more tasks have dearer tasks (rank 0.36, agent-world:S35 study via agent-world:S37 spec §7). Some of that is harder work, but a merged step may also carry a longer plan context into every spawn.
  - So the step-side saving is less than the planner and branch-review figures alone suggest.

## 7. Proposed criteria (proposal, no numbers)

The **Plan or split.** paragraph of `.claude/agents/planner.md` as it might read (proposal):

> **Plan or split.** Before writing tasks, decide whether the step is the right size. It is when it merges on its own and leaves `main` working, has one responsibility (one subsystem or one kind of risk), and can be judged on its own.
> - **Split** when any holds: the parts touch different responsibilities; work outside this step needs one part on `main` before the rest is ready; one part touches economy code (ledger, Spark, prices) and the rest does not; one review could not hold the whole step's risk.
> - **Do not split** when the parts edit the same files, cannot be tested apart, or a part could not merge or be judged on its own; such parts stay tasks.
> State, per part, which clauses apply.
>
> **Task size.** A task is the smallest unit that carries its own test cycle and is worth its own review: draw a boundary only where a reviewer could reject one side and approve the other. Keep work in one task when it edits the same files, when its test can only run once both parts exist, or when it is one kind of change (one wording pass, one record set). Split a task when it holds two kinds of risk (say, a format and the code that writes it) that a reviewer would judge apart, or when its diff is more than one review can hold. When two neighbouring tasks name the same file and the same test, give in the plan the one-line reason they are apart. Never size a plan to a count: the number of tasks is recorded at close-out as a measure, not aimed at.

- **What goes.** "Median 8 plan tasks", "5–10 tasks", "fewer than about 4 tasks" and "exceed about 10 tasks".
- **What replaces "exceed about 10".** "One review could not hold the whole step's risk". This is a review-load test, not a count, and it is a judgment. With the other clauses (responsibilities, outside need, economy, judged alone), it would still have split agent-world:S20 and agent-world:S33.
  - Whether it keeps agent-world:S20 P10 and P11 together is not clear. As built (agent-world:S30 and agent-world:S31) they came to about 6600 lines in 20 tasks, larger than any step here, so a planner applying review load might well split them too.
  - The finding is only that the count was the clause cited.
- **The split format.**
  - `**Tasks (estimate):**` stays: the owner reads it to judge a part's size.
  - The Rule check should give the clauses, not the band. The agent-world:S18 spec's pilot mark "each child step's plan has 5–10 tasks" should be retired with the anchor. agent-world:S9 is still `planned` with no plan, so the pilot has not run.
- **How the drift would show.**
  - *validate-plan* (proposal): a format rule, call it `apart-reason`. It flags neighbouring tasks whose Files blocks name the same test file and whose plan gives no "apart:" line. It checks that a reason is written, not a count. On past plans it would have fired on 30 neighbouring pairs in 11 of 23 steps. Some of those would rightly stay apart with a reason, for example agent-world:S36 T1 and T2.
  - *Measures:* tasks per step and lines per task stay in measures.csv and the step's Measures line only. Neither gets a band, a goal or a flag.

## 8. What to watch after the change, and when to reverse

agent-world:S35 found that a one-step change cannot be read, that about five steps a side are needed, and that fix rounds cannot be read at all as a mark (89% are zero). So the watch is direct counts over the next five steps, against the 163 tasks here:

- **Recorded, never targeted:** tasks per step, lines per task, and how many plans used an `apart:` line.
- **Read directly:**
  - every merged task (one that agent-world:S51's rule kept whole where a past plan would have split it): its fix rounds, its important+ findings, and any branch finding traced to it;
  - any task over the largest size seen here (1124 lines).
- **Reversal triggers (proposal):**
  - A merged task reaches the third fix round, a re-specify or a split at the cap. Return that kind of work to separate tasks.
  - An important branch-review finding is traced to a merged task whose separate review would have held it. Revisit "one review could hold it".
  - Over five steps, the share of tasks with an own fix round rises above 3 in 15 among merged tasks. The base rate is about 1 in 10; 3 in 15 is twice that, and with these counts a smaller rise could not be told from noise.
  - The owner finds a step harder to follow in the backlog view because its tasks are coarser (section 8 of /step asks the question).
- The saving itself (about 0.5 to 2 dollars a step) is far below what agent-world:S35's marks can see. It is read from the arithmetic of section 4 on the new plans, not from a before-and-after comparison.

## 9. Order with agent-world:S39 and agent-world:S50

- agent-world:S50 is reading agent-world:S39's routing on its next 10 Sonnet tasks. agent-world:S39 routes by the number of distinct files a task's Files block names (at most 3 gives Sonnet). A merge raises that number.
- Under the strict rule, 3 of 12 past runs would have crossed to Opus. That halves the saving (11.3 to 4.5 dollars), and it would change the mix of tasks agent-world:S50 is counting.
- **So agent-world:S51 builds after agent-world:S50 has read its tasks** (agent-world:S51 Scope already says this). agent-world:S50's verdict is then about routing on today's task sizes.
- If agent-world:S50 keeps the 3-file line, agent-world:S51 should say what a merged task does at the line. The options:
  - (a) accept the move to Opus;
  - (b) keep merges that would cross it apart;
  - (c) have agent-world:S39's route count files the merged task edits beyond its test files.
- This study recommends (a): Opus on a merged task bought at the fixed price of one task, not two. That needs owner judgment once agent-world:S50 reports.

## 10. Open questions for the owner

Each has a recommendation (proposal) and what it costs if wrong.

1. **Remove all four numeric anchors, including "exceed about 10"?** Recommendation: yes, and replace it with the review-load clause of section 7. The step is the larger lever (section 6). If wrong: a step grows past what one branch review holds before anyone notices, which the branch review's findings would show in the first such step.
2. **Retire the agent-world:S18 pilot mark "each child step's plan has 5–10 tasks"?** Recommendation: yes. Keep the other agent-world:S9 pilot marks (no re-split, no follow-up fix step, at most 2 fix rounds, the owner can track it). If wrong: agent-world:S9's pilot loses a check that only ever measured the anchor.
3. **Add validate-plan's `apart-reason` rule (a written reason, not a count)?** Recommendation: yes, as a format check in the agent-world:S51 build. It would have asked for a reason on 30 past pairs. If wrong: one more line in some plans, and a rule to drop.
4. **Which merge criterion?** Recommendation: the strict one (same test, same kind, no Rust) as the rule's core. "Same files" stays a reason to look, not a reason to merge. If wrong: about 4 to 15 dollars over 23 steps left unsaved, or merged tasks past the data's size if the looser rule is taken.
5. **How should a merged task meet agent-world:S39's 3-file line?** Recommendation: decide after agent-world:S50 reports. This study leans to accepting Opus (section 9). If wrong: the saving halves, or Sonnet runs tasks it was not judged on.
6. **Should /step use subagent-driven-development's batching for small same-shape edits** (one implementer and one review for several record or wording edits, as agent-world:S45 and agent-world:S46 could have been)? Recommendation: yes, as the planner's "one kind of change" clause, not as a separate orchestrator mode. If wrong: small text steps keep their per-task overhead, about 0.25 dollars a task on Sonnet.
7. **Study the step side on its own?** Its fixed cost (planner, branch review, orchestrator) is five to ten times a task's. Recommendation: no new study. Let section 7's split clauses act and read the count of children per split as a measure. If wrong: agent-world:S9's split shows the old pattern and a study follows then.
