# Can we tell whether one pipeline change helped or hurt?

**Date:** 2026-11-27 · **Status:** study, not a decision · **For:** agent-world:S35 (parent agent-world:S34)

**Data:** [data/tasks.csv](data/tasks.csv) (one row per plan task), [data/steps.csv](data/steps.csv) (one row per step),
[data/passes.csv](data/passes.csv) (one row per agent spawn), [data/escapes.csv](data/escapes.csv) (one row per escaped finding),
[data/results.json](data/results.json) (every number below).
**Scripts:** [scripts/build-tasks.mjs](scripts/build-tasks.mjs) builds the tables; [scripts/analyze.mjs](scripts/analyze.mjs) reads only the tables.

## Short answer

- **One step cannot be read.** With no change at all, a 95% interval that compares one step with the rest says "better" or "worse" in 26% to 70% of random draws, depending on the mark. The rate it should give is 5%.
- **It takes about five steps before the intervals behave.** With five "after" steps, false signals fall to 4% to 10%.
- **Even then, only big changes show.** Against the twelve baseline steps, with five "after" steps, cost per task must fall by about half to be seen 8 times in 10, once size and model are taken out. A rise must reach about 2.5 times. Fix rounds cannot be read at all: 89% of tasks have none.
- **A third of task cost was missing from every earlier count.** Subagents' advisor calls are billed in passes that the top-level usage leaves out. They are 33% of task dollars here (0% to 53% per step), and how much a step uses them is itself a confounder.
- **Prompt #178 (did agent-world:S28 help or hurt?): can't tell.** Every mark's interval holds both "better" and "worse". The other changes made at the same time (agent-world:S29, agent-world:S30, agent-world:S26, then agent-world:S33's children) could not be told apart from agent-world:S28's anyway.
- **What does hold up:** the per-task unit nested in its step; three answers (better, worse, can't tell); one change per step, tagged. **What does not:** dividing by lines changed (it adds noise); reading a verdict after one step. A **side-by-side run** of the same plan is the only design here that might see a change of 25% to 30% in one step. Whether it can depends on run-to-run noise, which has never been measured.

## 1. What was measured, and how

### 1.1 Units and population

- The unit is the **plan task**, nested in its **step**. A task's passes are its implementer, reviewer, fix and re-review spawns, and any saboteur.
- **Baseline:** agent-world:S21 to agent-world:S32 (12 steps, 98 tasks). **Recent:** agent-world:S43 to agent-world:S47 (5 steps, 30 tasks). **Pooled:** both (17 steps, 128 tasks).
- **Older stratum:** agent-world:S13 to agent-world:S19 (7 steps, 62 tasks). It is reported apart and never pooled. Its spawns are named differently, and three of its steps have no main transcript left (section 1.4).
- **Order:** by each step's first commit, not by its number. The order is agent-world:S21, agent-world:S22, agent-world:S23, agent-world:S24, agent-world:S25, agent-world:S32, agent-world:S27, agent-world:S31, agent-world:S28, agent-world:S29, agent-world:S30, agent-world:S26, agent-world:S43, agent-world:S44, agent-world:S47, agent-world:S45, agent-world:S46.

### 1.2 The marks, as fixed before the data

- **M1, cost per task.** From the transcripts: input, cache write, cache read and output tokens, summed over every pass of the task. One dollar figure weights them by the price table in the cache-health study's cost.mjs (copied into build-tasks.mjs). Advisor passes are included: they sit in each turn's "usage.iterations" as "advisor_message" entries, each naming its model, and are also kept in their own columns. Every turn and advisor pass in the population used a model in that table (checked: zero unpriced tokens for tasks and orchestrator). Wall seconds are the sum of the passes' own spans. The planner, branch review, branch fix waves and orchestrator are reported per step, apart (steps.csv).
- **M2, fix rounds per task.** Implementer passes on the task after the first. Branch fix waves that touched the task are a separate column (branch_fix_touch).
- **M3, escaped findings per task.** Findings first recorded after the task's own review approved it (section 1.5).
- **Size.** Lines added plus lines deleted in the task's commits, and the file count. Excluded: ".superpowers/" (ledgers and context packs), plan text under "docs/superpowers/plans/", and any generated backlog index (none exists in the tree). Tests count toward size, but not toward the task's kind.

### 1.3 How passes and commits were tied to tasks

- **Passes to tasks.** Each spawn's free-text label names its step and task. The script reads it in memory and writes only the parsed step, task and kind. Spawns under "subagents/workflows/" are dropped. One population spawn had no step in its description; it was placed by session and time window. A pass's model is read from each turn's "message.model". The spawn's "meta.json" model agreed with the turns in all 348 population passes.
- **Check against the ledgers.** Task passes against the ledger Cost rows per task: equal in 10 of the 15 steps that have rows. agent-world:S25 differs by 4 (19 passes, 15 rows); agent-world:S32, agent-world:S31, agent-world:S44 and agent-world:S26 by 1. agent-world:S23 and agent-world:S24 have no task rows.
- **M2 check.** Where an Attempts table exists (98 tasks), the transcript count of fix rounds equals the table's count for 96. The two that differ: agent-world:S31 T8 (1 against 0) and agent-world:S44 T8 (1 against 2).
- **Commits to tasks,** in this order: a task tag in the subject (80 tasks); the ledger's "Task N: complete (commits a..b)" line (16); a commit hash named in the task's own report or review (20); commit order when the counts match (1). **11 tasks could not be mapped** (agent-world:S21 T1, T5, T6; agent-world:S22 T1, T2, T5, T7, T8; agent-world:S24 T6, T8; agent-world:S29 T4). Their size is 0 and they are left out of every size result. agent-world:S27 T6 and T7 have mapped commits but size 0, because they only wrote files under ".superpowers/".

### 1.4 What the transcripts still hold

- Subagent transcripts exist for every step from agent-world:S13 on. So M1 per task can be computed for all 190 tasks.
- **The orchestrator's transcript is lost for agent-world:S17 to agent-world:S25.** The session file that ran agent-world:S17 to agent-world:S25 (e86b3b11) now holds only 2026-11-26 21:58 to 2026-11-27 00:00 UTC. The agent-world:S25 resume session (40e67f0c) is 0 bytes, though its spawns survive. Orchestrator cost is therefore reported only for agent-world:S26 to agent-world:S32 and agent-world:S43 to agent-world:S47.
- **Pruning.** No cleanupPeriodDays is set in the settings files checked, so the 30-day default is assumed. The oldest session file is from 2026-11-02. On that rule the baseline's transcripts go around 2026-12-25 to 12-26. tasks.csv keeps every number M1 needs, so the analysis can be redone after that.

### 1.5 How escaped findings were counted (M3)

- **Branch review.** Each finding in branch-review.md under "Findings" or "Issues" counts, with its severity. A finding that says it was carried from a task review, or already resolved, is not counted (3 such). Four early ledgers (agent-world:S21 to agent-world:S24) have no parsed Findings section. For them, the ledger's "branch:" carried minors are used, as minor.
- **Later records.** A deferred record whose "from:" is in its own step's ledger is that step's own find, so it is not an escape. Back-filled records of items outside this history are skipped too. Every other record escaped. It goes to the task that last changed its first "touches" path before the record was first committed (git log -S).
- **Owner walks with no record.** Two, attributed by hand from the agent-world:S47 item and commit 81e57d9: small muted text (to agent-world:S44 T5) and the visited trail still duplicating (to agent-world:S47 T1). The agent-world:S44 breadcrumb finding is not counted: agent-world:S44's ledger had carried it as a known difference.
- **Attribution.** 77 escapes in the population. A task was named in the text for 24, found through a file path for 17, through "touches" for 11, by hand for 2. **23 (30%) could not be tied to a task.** They count for their step but not in per-task M3, so per-task M3 is low by about that share.
- **Severity.** Branch review findings: 40 minor, 8 important, 0 critical. Later records carry no severity.
- **Censoring.** agent-world:S43 to agent-world:S47 are hours old. agent-world:S21 to agent-world:S32 have had a whole fix step (agent-world:S33 and its children) and owner walks of the page. So M3 favours the recent steps by construction. **M3 must not be compared across these groups yet.** The branch-review part (M3_branch_only) has the same window for every step and is the only part fit to compare.

## 2. How noisy the marks are (question 1)

Per task, pooled population (128 tasks, 17 steps). The 95% interval is for the median (mean for M2 and M3), by nested bootstrap: resample steps, then tasks within each step (1000 draws).

| mark | median | IQR | CV | 95% interval | baseline median | recent median |
|---|---|---|---|---|---|---|
| M1 dollars per task | 0.84 | 0.30–1.66 | 1.23 | 0.38–1.37 | 0.85 | 0.76 |
| M1 tokens per task | 793k | 430k–1.39M | 1.13 | 499k–1.09M | 748k | 1.09M |
| M1 wall seconds per task | 177 | 84–322 | 1.20 | 96–268 | 171 | 239 |
| M1 adjusted (see 3) | 0.85 | 0.60–1.42 | 1.17 | 0.67–1.05 | 0.84 | 0.88 |
| M2 fix rounds (mean) | 0.16 | 0–0 | 3.16 | 0.04–0.30 | 0.16 | 0.13 |
| M3 escaped (mean) | 0.42 | 0–0.54 | 1.59 | 0.24–0.63 | 0.45 | 0.33 |
| M3 branch review only (mean) | 0.32 | 0–0.50 | 1.80 | 0.17–0.52 | 0.34 | 0.27 |

- **M1 spreads about sevenfold within a step** (median over the 17 steps of dearest over cheapest task). The interval on the median spans a factor of about 3.6.
- **The step matters as much as the task.** 45% of the variance of log dollars lies between steps (49% for tokens and for wall time). Tasks in one step are not independent, so the honest sample size is near the number of steps, not tasks.
- **M2 is almost always zero.** 89% of tasks have no fix round. A mean of 0.16 cannot fall much.
- **M3 is mostly zero too.** 57% of tasks have none.
- **Per step** (the median of each step's task values), baseline dollars still vary with CV 0.67.
- **Advisor passes** ran in 51 of 128 tasks and are 33% of task dollars (baseline 33%, recent 34%). Per step the share runs from 0 (agent-world:S21, agent-world:S24, agent-world:S30, agent-world:S47, agent-world:S45) to 53% (agent-world:S25). Planners spent 27 dollars on advisor passes, branch reviews 4, orchestrators 6.
- **Older stratum,** apart: median 1.17 dollars per task, CV 1.84, mean fix rounds 0.05. Its spawns differ (many are general-purpose agents with free-form labels), so it does not support a mark against the population.

Per step (dollars, list price):

| step | tasks | kind | task $ | planner $ | branch review $ | branch fixes $ | orchestrator $ |
|---|---|---|---|---|---|---|---|
| agent-world:S21 | 6 | tool | 2.08 | 2.79 | 0.36 | 0 | lost |
| agent-world:S22 | 8 | tool | 3.14 | 3.30 | 0.91 | 0.07 | lost |
| agent-world:S23 | 8 | tool | 4.17 | 3.22 | 1.39 | 0.44 | lost |
| agent-world:S24 | 8 | text | 1.37 | 3.38 | 0.44 | 0 | lost |
| agent-world:S25 | 8 | tool | 17.70 | 6.06 | 1.63 | 2.55 | lost |
| agent-world:S32 | 9 | tool | 21.30 | 7.02 | 1.46 | 1.86 | 4.97 |
| agent-world:S27 | 8 | tool | 8.27 | 3.76 | 0.57 | 0 | 2.55 |
| agent-world:S31 | 12 | view | 35.49 | 6.13 | 1.30 | 0 | 6.08 |
| agent-world:S28 | 8 | tool | 8.60 | 4.11 | 0.46 | 0 | 2.34 |
| agent-world:S29 | 9 | tool | 9.38 | 4.35 | 0.77 | 0 | 1.41 |
| agent-world:S30 | 8 | view | 6.50 | 4.44 | 0.57 | 0 | 1.57 |
| agent-world:S26 | 6 | text | 12.19 | 3.67 | 1.31 | 2.70 | 4.06 |
| agent-world:S43 | 6 | view | 3.95 | 4.32 | 0.47 | 0 | 1.89 |
| agent-world:S44 | 10 | view | 25.74 | 7.41 | 1.25 | 0.13 | 5.08 |
| agent-world:S47 | 3 | view | 1.38 | 2.58 | 0.47 | 0 | 1.12 |
| agent-world:S45 | 6 | text | 2.11 | 4.73 | 0.48 | 0 | 1.15 |
| agent-world:S46 | 5 | text | 10.85 | 3.61 | 1.04 | 0 | 2.23 |

Dollars at list price, advisor passes included. The orchestrator figure sums the main session's turns from the step's start to its merge. It also holds any other talk in that window. A turn that falls in two steps' windows goes to the step that started last; none did.

## 3. Does size explain the variation?

Over the 114 population tasks with a size:

- Rank correlation with lines changed: dollars 0.54, tokens 0.42, wall time 0.39. With file count: 0.32, 0.25, 0.17.
- For M2 and M3 it is near zero (0.15, −0.03; M3 branch only −0.15). Size does not explain them.
- **Dividing by lines makes every mark worse.** CV, raw against per 100 lines:

| mark | CV raw | CV per 100 lines |
|---|---|---|
| M1 dollars | 1.17 | 2.19 |
| M1 tokens | 1.09 | 2.17 |
| M1 wall time | 1.14 | 2.41 |
| M2 fix rounds | 2.96 | 5.92 |
| M3 escaped | 1.46 | 4.70 |
| M3 branch only | 1.67 | 5.14 |

  Small tasks still carry a fixed cost (the reads, the review), so a per-line rate explodes for them.
- **A fitted expectation helps a little.** A least-squares fit of log dollars on log lines, log files and "the implementer ran on Opus" cuts the spread of log dollars from 1.10 to 0.82. Size alone gets to 0.87 and model alone to 0.95. Cost grows with lines to the power 0.30. Opus tasks cost about twice as much (exp 0.67). The between-step share falls from 45% to 34%.
- **M1 adjusted** is dollars over that expectation: 1 means "as expected for its size and model". Its per-task CV (1.17) is close to raw, but its per-step CV is lower (0.45 against 0.67 in the baseline), and it stops the drift flags of section 4. It is fitted on this population, so a later change must be judged with the fit frozen.

## 4. False signals with no change claimed

- **Random splits.** Steps were shuffled and the last k called "after". With no real change, how often does the interval say better or worse? (200 shuffles; it should be about 5%.)

| after steps | M1 dollars | M1 adjusted | M2 | M3 |
|---|---|---|---|---|
| 1 | 34% | 29% | 70% | 26% |
| 3 | 13% | 9% | 23% | 8% |
| 5 | 10% | 6% | 7% | 4% |
| 8 | 6% | 2% | 6% | 3% |

  One step on one side cannot show the spread between steps: resampling one step always draws that step. So the interval is far too narrow. Here the nested bootstrap needs at least three to five steps a side.

- **Consecutive splits.** Every cut of the ordered history: before is everything up to the cut, after is everything from it. These include drift and real changes, so a flag here is not an error by itself.
  - M1 dollars: "worse" at the cuts before agent-world:S23, agent-world:S24 and agent-world:S25 (3 of 16). Tasks in agent-world:S21 to agent-world:S24 cost less than in most later steps. M1 adjusted flags no cut (0 of 16), so the shift goes with size and model: agent-world:S21 to agent-world:S24 had smaller, more Sonnet tasks. Advisor use also starts there (0% to 22% of task dollars in agent-world:S21 to agent-world:S24, 53% in agent-world:S25).
  - M2: "worse" at the four cuts before agent-world:S22 to agent-world:S25. No fix round was recorded until agent-world:S25.
  - M3: "worse" before agent-world:S22, "better" before agent-world:S46. The agent-world:S46 flag is the censoring of section 1.5.

## 5. Smallest detectable change (question 2)

"After" steps were drawn from the baseline. Their values were scaled by a known amount, and the nested-bootstrap interval was then read against the whole baseline. The table gives the smallest change seen at least 80% of the time (200 draws each). "None" means not even at −90% or +300%.

| mark | 1 step | 3 steps | 5 steps | 10 steps |
|---|---|---|---|---|
| M1 dollars, drop | −90% | −80% | −80% | −70% |
| M1 dollars, rise | none | none | none | none |
| M1 adjusted, drop | −90% | −70% | −50% | −40% |
| M1 adjusted, rise | +150% | +200% | +150% | +75% |
| M1 tokens, drop | −80% | −70% | −60% | −60% |
| M1 tokens, rise | none | +300% | +200% | +150% |
| M2 fix rounds | none | none | none | none |
| M3 escaped, drop | −80% | −80% | −70% | −70% |
| M3 escaped, rise | none | none | none | +200% |

- The 1-step column looks better than it is: section 4 shows its intervals are too narrow.
- Raw dollars improve little with more "after" steps. The baseline's own interval is wide (12 steps, skewed), and it limits every comparison. A rise in raw dollars is never seen: the ratio's upper tail is too long.
- Scaling a count by a fraction is a simplification for M2 and M3. Real counts move in whole findings.

## 6. Worked example: prompt #178, "did agent-world:S28 help or hurt?"

agent-world:S28 changed the text that later steps run under (the prep note). So its effect starts at the next step, agent-world:S29. Before is agent-world:S21 to agent-world:S28 by start order (9 steps, 75 tasks). After is agent-world:S29, agent-world:S30 and agent-world:S26 (3 steps, 23 tasks), and then also agent-world:S43 to agent-world:S47 (8 steps, 53 tasks).

| mark | after / before, baseline only | verdict | adding agent-world:S43–agent-world:S47 | verdict |
|---|---|---|---|---|
| M1 dollars (ratio) | 1.49 (0.62–4.69) | can't tell | 1.41 (0.44–5.25) | can't tell |
| M1 adjusted (ratio) | 0.93 (0.64–1.72) | can't tell | 0.98 (0.69–2.12) | can't tell |
| M1 tokens (ratio) | 1.35 (0.82–3.11) | can't tell | 1.42 (0.81–3.44) | can't tell |
| M1 wall time (ratio) | 1.36 (0.63–3.78) | can't tell | 1.49 (0.66–4.06) | can't tell |
| M2 fix rounds (difference) | −0.10 (−0.37–0.26) | can't tell | −0.07 (−0.34–0.15) | can't tell |
| M3 branch only (difference) | +0.36 (−0.17–1.29) | can't tell | +0.16 (−0.19–0.60) | can't tell |

- **Answer: can't tell, on every mark.** The intervals hold both a 35% saving and a fourfold rise in cost.
- **By the rule of section 7 it would be "can't tell" anyway.** The baseline-only "after" side has 3 steps, under the five-step floor. Only the 8-step comparison clears it, and that one mixes in agent-world:S33's children, which changed the text again.
- The "before" side holds the agent-world:S21–agent-world:S24 to agent-world:S25 shift that section 4 flags. That widens its interval and moves its median.
- Even a clear interval would not name agent-world:S28. agent-world:S29 (rules in specs), agent-world:S30 (rules pane) and agent-world:S26 (lanes) came right after and changed the text too.
- M3 here uses the branch-review part only, as section 1.5 requires.
- **Extra, labelled: a contrast inside steps.** After agent-world:S28, tasks whose prep note was used (21) against tasks with no note, leaving out task 1 (12). First-pass clean: 95% against 92%. Median dollars: 0.98 against 0.78 (ratio 1.26, interval 0.18–4.42). Can't tell. Notes go to tasks that depend on an earlier task, so the two groups differ in more than the note.

## 7. The agent-world:S35 proposal, part by part (question 3)

- **Ablation over a baseline (agent-world:S21 to agent-world:S32).** Holds as a frame. But this baseline has drift (agent-world:S21 to agent-world:S24 are cheaper and logged no fix rounds), its orchestrator is lost for 5 of 12 steps, and its M3 window is longer than any new step's. Freeze its numbers now (tasks.csv), and compare later steps with M1 adjusted, the fit frozen too.
- **Per-task units normalised by size.** The per-task unit holds, nested in steps. Dividing by lines does not: it doubles the CV. Use the fitted expectation (size and model) instead, and report raw beside it.
- **Better / worse / can't tell intervals.** Hold, with two conditions. The interval must resample steps, and a side with fewer than about five steps reads "can't tell" by rule, whatever its interval shows.
- **One change per step, tagged on the item.** Holds and is needed. Without it no split in section 4 can name a change. A tag does not remove drift, though: the history's own consecutive splits flag 3 of 16 cuts on raw cost and 4 on fix rounds.
- **Side-by-side runs where cheap.** The only design here that can read one step.
  - **Cost:** the step's tasks run twice, once under each text. A step's tasks, planner and reviews cost a median of 12.60 dollars at list price (IQR 7.42–19.87), plus about 2.3 for the orchestrator. Re-running only the tasks, reusing one plan: a step's tasks cost a median of 8.27 dollars in total (mean 10.25), so about 8 dollars per arm and about 17 for both arms.
  - **Noise removed:** the step-to-step share (34% to 45% of log-cost variance), and the size and model mix, since the same tasks run in both arms. Within a step, the task-to-task spread of adjusted cost is about 0.66 in log terms. If the run-to-run spread is near that, one paired step of 8 tasks sees only about a 2.5-fold change. If it is near 0.2, it sees about 25% to 30%.
  - **Unknown:** no task has ever been run twice, so the run-to-run spread is not measured. A pilot that re-runs 3 to 4 finished tasks twice each (about 7 dollars) would measure it.
  - M3 cannot be read side by side: escapes appear only after merge and owner use.
- **What the papers' methods support.** The notes in docs/studies/2026-11-24-recursive-decomposition/papers/ use one method: an ablation on a fixed task set, scored by success rate. The sets hold about 100 items, run once, mostly at temperature 0. Only THREAD reports standard errors (5 runs, GPT-3.5). TDAG's ablations are confounded (its own note says so). None runs a significance test or uses history as a control. So the papers support side-by-side replay of fixed inputs. They do not support reading a change from a history of 17 different steps, and they offer no variance method for it. At our size (3 to 12 tasks per step), a fixed-set ablation would also be small next to their 100 items.

## 8. Confounders (question 4)

| confounder | seen in the data | can it be controlled? |
|---|---|---|
| Implementer model | Opus tasks cost about twice Sonnet at equal size. 56 Opus and 72 Sonnet tasks. | Yes: in the fitted expectation; or by stratum. |
| Advisor use | 51 of 128 tasks; 0% to 53% of a step's task dollars | Report it apart. Whether to adjust for it depends on whether the change under test is meant to alter it. |
| Size | Rank 0.54 with dollars | Yes: in the fit. Not by dividing. |
| Step kind (text, tool, view, Rust) | Median dollars: text 0.72, tool 0.92, view 1.44. No Rust step in the population. | Partly: too few steps of each kind to stratify. Record it. |
| Orchestrator | Sonnet in every step where the transcript survives. Its cost is lost for agent-world:S21 to agent-world:S25. | Only from agent-world:S26 on. |
| Harness version | 2.1.332 in every population pass. | Constant here, so it cannot explain anything. It can change later: record it. |
| Text in force | 13 different texts over 17 steps (last commit to .claude/skills/step or .claude/agents before each step). | No: it changes nearly every step. Tagging one change per step is the control. |
| Plan size | Steps with more tasks have dearer tasks (rank 0.36 between step size and median task dollars). | Partly. The task's place in the plan does not matter (rank −0.05). |
| Time and drift | Consecutive splits flag the agent-world:S21–agent-world:S24 to agent-world:S25 boundary on raw M1 and on M2. | Partly: M1 adjusted no longer flags it. Only side-by-side runs remove drift in general. |
| Censoring of M3 | Older steps have had more time and a fix step. | Use branch-review escapes only, or a fixed follow-up window. |

## 9. What is not recorded, or recorded wrong (question 5)

- **Ledger "tokens" is not usage.** Per task, the transcript total (advisor passes left out) is 3.5 to 16.3 times the ledger's sum (median 7.8, 110 tasks). The ratio varies, so it cannot be rescaled.
- **Advisor passes are missing from every usage count that reads only top-level usage,** including this study's first build. In this population they are a third of task dollars. agent-world:S43 labelled the figure "final context" and made the readers count every T<n> row. It did not change the figure.
- **step-measures over-counts subagent re-writes after advisor turns** (found by the orchestrator after the study, 2026-11-27). transcript-measures.mjs reads top-level usage, which on such a turn adds up both message passes, so the next turn looks as if it lost half its context. orchestrator-measures.mjs already corrects this (ownUsage). Replicating the re-write rule on 467 subagent transcripts of the latest 8 sessions: all 220 pairs after an advisor turn are flagged with top-level usage, 97 with the last message pass; flagged pairs fall from 1702 to 1580. The tool itself was not run for this check. step-measures reports no task cost, so it has no cost figure to be wrong.
- **Orchestrator transcripts are lost or truncated** (agent-world:S17 to agent-world:S25), well before the 30-day prune. Nothing copies the numbers out while they exist.
- **No per-task cost or wall time is stored in numbers.** tasks.csv here is the first.
- **The spawn-to-task link lives only in the spawn's free-text label.** The labels name step and task in about 20 different word orders. A fixed form, or a task id field, would make the join exact.
- **Commits do not always name their task.** agent-world:S21, agent-world:S22 and agent-world:S24 left 10 tasks unmapped.
- **Findings have no stable id or severity after the branch review.** Deferred records carry no severity. Branch reviews use at least four layouts. 30% of escapes could not be tied to a task.
- **Owner walks leave no record** unless a later step writes one (two here were found only in item prose and a commit subject).
- **The change under test is not tagged.** No item says "this step changes X, measured by Y".
- **Model per pass is not in the ledger in a checked form.** meta.json agreed with the turns in this population. The ledger's model column was not checked against them.
- **The agent-world:S23 measure-tool faults** (agent-world:S23-D3 to D19) are still open, except those agent-world:S32 took or agent-world:S33 dismissed. None of them changes these marks, which come from build-tasks.mjs, not step-measures.

## 10. Proposed outline for the agent-world:S35 spec (under study)

1. **Unit and record.** Per task: the M1 to M3 numbers and size, advisor passes included and also apart, written at close-out from the transcripts into a CSV row like tasks.csv, committed with the ledger. Per step: planner, branch review, fix waves, orchestrator. Spawn labels in one fixed form. A change tag on the item.
2. **Baseline.** agent-world:S21 to agent-world:S32, frozen from this study's tasks.csv, with the cost fit frozen too.
3. **Marks.** M1 adjusted as the cost mark, raw dollars and tokens beside it. M2 as a count per step, not a rate per task. M3 from branch review only for comparison; later escapes reported, not compared, until a fixed follow-up window exists.
4. **Reading.** Nested bootstrap, steps then tasks. Better, worse or can't tell. "Can't tell" by rule while either side has fewer than five steps.
5. **Side-by-side.** Optional per change, for cost marks: re-run a sample of tasks from a finished plan under the old and the new text. First a pilot to measure run-to-run spread.
6. **What it does not claim.** A verdict on a single step from history; any reading of M2 at current fix-round rates.

### Open questions only the owner can answer

- How much may measurement cost per change? At list price a median step's tasks cost about 8 dollars per arm: about 8 more if the step's own run is one arm, about 17 if both arms are re-run fresh, which also removes drift.
- Is five steps per change acceptable, or should changes be grouped and tested together, losing which one it was?
- Which mark is the main one when they disagree: cost, fix rounds, or escaped findings? Prompt #115 asks that one axis improves without another getting worse. That needs a margin for "not worse" on each mark, which only the owner can set.
- What follow-up window makes M3 fair: a fixed number of later steps, or a fixed time?
- Should the lost orchestrator figures (agent-world:S17 to agent-world:S25) be treated as missing, or should the baseline start at agent-world:S26?

## 11. What was verified, assumed, or not computed

- **Verified:** every count in sections 1 to 9 comes from the scripts and was checked against the ledgers where they hold the same figure (passes against Cost rows, fix rounds against Attempts, model against meta.json). Zero unpriced tokens. No orchestrator turn fell in two steps' windows. The agent-world:S28 split was checked against the start order.
- **Assumed:** the 30-day prune; list prices from the cache-health study (2026-11-24); that a spawn's description names its task correctly; that a record escaped from the task that last changed its first "touches" path; the two hand attributions in section 1.5; the step kind from the files changed (tests left out).
- **Not computed:**
  - Orchestrator cost for agent-world:S17 to agent-world:S25 (transcripts lost).
  - Size for 11 unmapped tasks.
  - Severity of later escapes (not recorded).
  - Run-to-run noise of one task (never run twice).
  - Advisor passes are priced at their own model's list price for input, cache and output. No cache-write split (5 minutes or 1 hour) is recorded for them, so writes are priced at the 5-minute rate.

## How to rerun

~~~sh
node docs/studies/2026-11-27-pipeline-measures/scripts/build-tasks.mjs --out /tmp/rebuild   # needs the transcripts; pinned to 1683c7d
node docs/studies/2026-11-27-pipeline-measures/scripts/analyze.mjs --boot 1000 --sims 200   # reads only data/; writes data/results.json
~~~

build-tasks.mjs reads git at one pinned commit (--at, default 1683c7d) and ~/.claude/projects, and writes only into its --out directory (default data/). It refuses to overwrite data/ without --force, and refuses any rebuild in which a step has fewer passes than the saved table, so pruned transcripts cannot write zero costs over good rows. It needs no network. It writes no transcript text: spawn descriptions are parsed in memory to a step, a task and a kind. analyze.mjs is seeded, so the same tables give the same numbers. After the transcripts are pruned, run only analyze.mjs.

### tasks.csv columns

step, n, order (by first commit), stratum (baseline, recent, older), task; task_kind (rust, view, tool, text, other, trial, none; from the lines changed, tests left out); commit_map (subject, ledger-range, report-sha, order, none), commits, lines_added, lines_deleted, size_lines, files; passes, implement_passes, review_passes, fix_passes, fix_review_passes, saboteur_passes, other_passes; tok_input, tok_cache_write, tok_cache_read, tok_output, tok_total, usd, tok_unpriced, wall_s (all with advisor passes); advisor_passes, advisor_tok, advisor_usd; impl_model, review_model, meta_model_mismatch; m2_fix_rounds, m2_attempts_fix (from the Attempts table, if any), branch_fix_touch, first_pass_clean, prep (used, stale, discarded); m3_branch, m3_branch_critical, m3_branch_important, m3_branch_minor, m3_later, m3_total (an escape tied to several tasks is split evenly among them); ledger_cost_rows; version (harness); text_in_force.
