# Model routing for /step spawns (agent-world:S39)

**Date:** 2026-11-28 · **Status:** study, not a decision. The routing table in section 6 is a proposal for the owner and the agent-world:S39 planner. · **For:** agent-world:S39 (parent agent-world:S34)

**Data:** [data/tasks.csv](data/tasks.csv) has one row per plan task (216 rows; 154 in the population). [data/spawns.csv](data/spawns.csv) has one row per subagent spawn (936), with first-turn cache figures, advisor calls by model and the cache-neighbour group. [data/reviews.csv](data/reviews.csv) has one row per findings section of a task review. [data/attempts.csv](data/attempts.csv) holds the Attempts rows (try, kind, fault). [data/cases.csv](data/cases.csv) holds the fix-round and important-finding cases. [data/results.json](data/results.json) holds every number below.
**Scripts:**
- [scripts/build.mjs](scripts/build.mjs) reuses the 2026-11-27 tables (tasks, passes, steps). It adds one light pass over the subagent transcripts, reading numbers, model, timestamps and agent type. It reads plans, briefs, reviews and progress.md at e4f7332, and pins git at that commit.
- [scripts/cases.mjs](scripts/cases.mjs) lists the case tasks' Attempts rows.
- [scripts/analyze.mjs](scripts/analyze.mjs) reads only the CSVs.
- Run order: `node scripts/build.mjs`, then `node scripts/cases.mjs`, then `node scripts/analyze.mjs`. Re-running the three in that order gives the same results.json.

No transcript text is written anywhere. Spawn labels are read in memory to classify a spawn, then dropped.

## Short answer

- **The "brief-size rule" is not written anywhere except agent-world:S39's own Scope line.** It does not appear in SKILL.md, the memory files, the plans, the ledgers or the studies. Its stated trigger, "Opus at 3+ .claude files or over 12k characters", matched the model actually used for 106 of 154 tasks (69%). Only **one** brief in 154 exceeds 12k characters, so in practice the rule is the file count alone. What was practised is the memory note's "Opus for pin-heavy or multi-file work, Sonnet for mechanical single-file tasks", applied by hand. Section 6 prices the stated rule: it would change task cost by −2.6 to +4.3 dollars over 128 tasks. That is nothing.
- **Fix rounds cannot tell the models apart.**
  - Sonnet-implemented tasks: own fix round in 7 of 84 (8.3%), important-or-worse first-review finding in 7 of 84.
  - Opus-implemented tasks: own fix round in 6 of 70 (8.6%), important-or-worse first-review finding in 6 of 70.
  - Opus got the bigger tasks: median brief 3608 against 2664 characters, median planned files 3 against 2, and a larger brief in 13 of 17 shared steps. Equal rates on unequal tasks are not a comparison of models.
  - The fault labels follow the **reviewer**, not the implementer. All 7 own fix rounds whose first review ran on Sonnet were labelled *input* (the plan or brief was wrong). All 6 whose first review ran on Opus were labelled *unit* (the work was wrong). That is 13 of 13, and the pattern holds even in the two cross pairs. The reviewer proposes the fault, so this is a difference in how the models grade, not in how they build. n is 13.
- **Opus was likely spent where Sonnet would have done on about 19 of 70 Opus tasks** (a hindsight list: it uses size, zero fixes and zero findings). These had no fix round, no important+ finding, no branch-fix touch and a small size, in a kind Sonnet handled clean. Priced on the token volumes Sonnet actually used for tasks of the same brief size, a downgrade saves **7.9 to 11.6 dollars of 18.7**. That is close to the naive price-ratio figure (9.35). Sonnet runs used fewer turns (median 9 against 13), half the cache reads and half the output.
- **Every advisor pass ran on Opus, whatever the agent's model** (183 calls; 0 on Sonnet). A downgrade leaves the advisor at Opus prices. Sonnet agents called it less (0.46 calls per implementer spawn against 0.73), but they also had easier tasks.
- **Reviews:**
  - Sonnet and Opus first reviews found important+ issues at the same rate: 7 of 83 (8.4%) and 6 of 70 (8.6%).
  - None of the 8 important branch-review findings in the population is a clean miss by a Sonnet task reviewer. The one named on a Sonnet-reviewed task (agent-world:S32 T7) concerns spawn-wait text from Tasks 4 and 5, so the attribution is wrong. Four are spread by path over tasks reviewed by both models.
  - The mechanical reviews are cheap: 15 Sonnet re-reviews and branch re-reviews cost 4.0 dollars, plus 4.7 dollars of advisor passes.
- **Haiku:**
  - There is no data: no Haiku spawn exists.
  - At the table's prices, Haiku costs 1/20 of Sonnet (1/10 for cache reads).
  - The only low-risk candidates are the re-reviews: 17 spawns and 5.4 dollars own spend over 21 steps, so at most about 0.25 dollars a step can be saved.
  - A shadow trial (section 4) would show whether Haiku can do the work. It cannot show a saving agent-world:S35's marks would see.
- **Cache cost of a model switch is measured and small.**
  - A spawn's first turn reads a cached prefix of about 9.7k to 10.6k tokens when a spawn of the same model and agent type ran within 5 minutes.
  - It reads about 7.4k when only a different agent type of the same model ran, and 0 otherwise. A cold first turn then writes about 15k to 17k tokens.
  - A switch therefore costs about **0.02 (Sonnet) to 0.03 (Opus) dollars per spawn**.
  - The 65 population spawns made cold by another model's run cost **1.41 dollars in total** over 21 steps, against a median task cost of 0.84 dollars.
  - "One model per step" would save at most that much. "Same model for a task's implementer and reviewer" is already the practice in 143 of 153 tasks.
  - The prompt-cache argument against switching is real but worth about 0.07 dollars a step. It should not decide routing.
- **Proposal (section 6, variant A):**
  - Implementer on Sonnet when the plan's **Files:** names at most 3 files and there is no saboteur scope and no Rust; Opus otherwise.
  - The first review on the implementer's model; re-reviews on Sonnet; planner and branch review on Opus, as now.
  - On the 128 tasks of agent-world:S21 to agent-world:S47 it would have saved **10.7 to 19.5 dollars**: 9% to 17% of task own spend, or about 0.6 to 1.2 dollars a step. The 3-file line was chosen after seeing these data, so that figure is in-sample.
  - That is far below the roughly 50% agent-world:S35's marks can see. It has to be judged by the direct counts and reversal triggers in section 6, not by the marks.

## 1. What was measured, and how

- **Population.** 154 plan tasks in 21 steps: agent-world:S21 to agent-world:S32 (baseline, 98 tasks), agent-world:S43 to agent-world:S47 (recent, 30) and agent-world:S35, agent-world:S36, agent-world:S48 and agent-world:S49 (closed since the 2026-11-27 study, 26). agent-world:S13 to agent-world:S19 are left out.
  - The section 6 prices use agent-world:S21 to agent-world:S47 only (128 tasks), as the brief asks.
  - agent-world:S35, agent-world:S36 and agent-world:S49 have measures.csv in their ledgers with impl_model, review_model and fix_rounds. Those were used.
  - agent-world:S48 has no measures.csv. Its ledger has a Cost table, Attempts and every task's brief and review, so its rows come from this study's spawn table, with fix rounds counted from fix passes.
  - agent-world:S48 has no commit sizes, so its tasks are blank for size and are excluded from the hindsight size cap.
- **Reuse.** The 2026-11-27 passes.csv was joined to this study's spawn walk on session and start time: **549 of 549 matched**. Step, task and kind come from that table. The four new steps use the repo's own spawn-label classifier.
- **Spawn-time features** (what the orchestrator knows when it spawns):
  - The character count of task-N-brief.md. It is present for 154 of 154 tasks.
  - The task's **Files:** count and how many of those files sit under .claude/. These come from the plan revision in force at the task's first implement spawn, not the plan at merge. They were parsed for 154 of 154 tasks.
  - The planned kind, from those paths with the same classifier as the commit-based kind.
  - Saboteur scope. No population task had a saboteur pass, although 15 task texts mention the saboteur.
  - No population task plans Rust: agent-world:S21 onward is all pipeline tooling, text and view. The "ledger, Spark-metering or state-hash code goes to Opus" clause of the current table therefore cannot be tested here.
- **Hindsight features**, labelled wherever they are used: size_lines and files from commits.
- **Fix rounds.** These are the 2026-11-27 study's m2_fix_rounds. Two are not fixes of the task's own work: agent-world:S31 T8 was stopped by the owner, and its second try was a first try; agent-world:S35 T1 fixed a red test that was already on main. They are kept in the raw count and dropped from the "own" count.
- **Review findings.** The repo's readReview reads only the last "## Findings" block, while re-reviews append to the same file. So each review file is split at every "## Findings" heading and readReview is run on each section.
  - Section 1 is the first review. 95 of the 154 first sections were read cleanly and 18 only partly.
  - 41 older reviews (mostly agent-world:S21 to agent-world:S25) have no Findings heading. For those, a fallback counts severity-led lines before any re-review heading, and the contract lines "CRITICAL: n" win when present.
  - Only 7 re-review sections carry their own Findings heading, so re-review findings are mostly derived: a re-review "found" something when another fix round followed it.
- **Dollars.** The price table is identical in the cache-health study's cost.mjs and in .claude/tools/lib/pass-usage.mjs: Opus 4 / 5 / 0.2 / 20, Sonnet 2 / 2.5 / 0.1 / 10, Haiku 0.1 / 0.125 / 0.01 / 0.5 dollars per million input / 5m write / read / output tokens. The Haiku row was not checked again against the price page here.
  - "Own" dollars are a spawn's own turns. Advisor passes (usage.iterations) are kept apart throughout.

## 2. Fix rounds, findings and what each model was given (questions 1 and 2)

### 2.1 Top-level rates (n under each)

| implementer | tasks | own fix round | raw fix round | fix rounds total | important+ in first review | branch fix touched |
|---|---|---|---|---|---|---|
| Sonnet | 84 | 7 (8.3%) | 9 | 13 | 7 (8.3%) | 7 |
| Opus | 70 | 6 (8.6%) | 6 | 8 | 6 (8.6%) | 3 |

| spawn-time features (median) | brief chars | planned files | of them under .claude | size_lines (hindsight) |
|---|---|---|---|---|
| Sonnet tasks | 2664 | 2 | 2 | 68 |
| Opus tasks | 3608 | 3 | 3 | 233 |
| Sonnet cases (fix or important+), n 8 | 3266 | 3 | 3 | |
| Opus cases, n 6 | 4959 | 4 | 3 | |

- **Within step.** Seventeen steps had at least two tasks on each model. In them: Sonnet 7 own fix rounds in 68 tasks, Opus 6 in 66. In 13 of the 17, the Opus tasks had the larger median brief.
- **Matched comparison.** None can be built honestly. Matching on brief size or file count leaves cells of 0 to 3 cases, and the orchestrator chose the model on a judgment of difficulty that these features do not capture. **Whether Sonnet would have failed on the Opus tasks, or Opus would have passed the Sonnet failures, cannot be told from these data.**

### 2.2 The cases

The first-try fault comes from the step's Attempts table (input = the plan or brief was wrong, unit = the work was wrong).

| task | impl / review | fix | important+ (first review) | brief | files (.claude) | first-try fault |
|---|---|---|---|---|---|---|
| agent-world:S25 T5 text | sonnet / sonnet | 2 | 1 | 4716 | 2 (2) | input |
| agent-world:S32 T1 tool | sonnet / sonnet | 2 | 1 | 4971 | 3 (3) | input |
| agent-world:S32 T7 tool | sonnet / sonnet | 0 | 1* | 2665 | 3 (3) | — (approved) |
| agent-world:S31 T4 view | sonnet / opus | 1 | 1 | 3266 | 2 (2) | unit (summary open: line) |
| agent-world:S31 T7 view | sonnet / sonnet | 2 | 2 | 5560 | 6 (6) | input |
| agent-world:S31 T10 text | sonnet / sonnet | 1 | 0 | 3115 | 4 (0) | input |
| agent-world:S26 T3 text | sonnet / sonnet | 2 | 2 | 2131 | 2 (2) | input |
| agent-world:S46 T1 text | sonnet / sonnet | 1 | 3 | 2048 | 3 (3) | input |
| agent-world:S32 T3 tool | opus / opus | 1 | 2 | 4959 | 4 (3) | unit |
| agent-world:S27 T1 tool | opus / opus | 1 | 3 | 5902 | 3 (3) | unit |
| agent-world:S31 T1 view | opus / sonnet | 3 | 2 | 6544 | 11 (11) | input, then unit |
| agent-world:S44 T7 view | opus / opus | 1 | 1 | 2108 | 3 (3) | unit |
| agent-world:S44 T8 text | opus / opus | 1 | 4 | 3871 | 4 (2) | unit |
| agent-world:S46 T4 text | opus / opus | 1 | 2 | 3051 | 4 (4) | unit |

\* agent-world:S32 T7's "important" is the parser applying the contract rule that a wrong summary open: line is important. The reviewer wrote it untagged and approved.

Not own fixes, left out of the rates: agent-world:S31 T8 (Sonnet, owner stop) and agent-world:S35 T1 (Sonnet, red test already on main).

**What the Sonnet failures had in common** (from their reviews and Attempts rows):
- Six of seven were labelled input faults (agent-world:S25 T5, agent-world:S32 T1, agent-world:S31 T7, agent-world:S31 T10, agent-world:S26 T3, agent-world:S46 T1). All six were reviewed by Sonnet. agent-world:S31 T4, the one reviewed by Opus, was labelled unit (section 3).
- Three concern a summary's open: line (agent-world:S31 T4, T7, T10).
- They sit in agent-world:S31 (3 of 7) and agent-world:S32 (2).
- Their briefs and file counts are only slightly above other Sonnet tasks (median 3266 characters and 3 files, against 2620 and 2).

**The Opus failures** are labelled unit faults on multi-file tool and text work. Five of the six were reviewed by Opus; agent-world:S31 T1, reviewed by Sonnet, was labelled input first. Two concern summary or open: content (agent-world:S44 T7, T8).

The case count is 13. No feature separates the cases from the rest well enough to route on it.

### 2.3 Where Opus was likely wasted, priced on observed volumes

The candidates are Opus-implemented tasks with no own fix round, no important+ first-review finding, no branch-fix touch, size at most 168 lines (the 75th percentile of clean Sonnet tasks; hindsight), and a planned kind Sonnet handled clean at least 3 times. **19 of 70 qualify:** agent-world:S21 T3, agent-world:S23 T2, agent-world:S32 T6, agent-world:S27 T5, agent-world:S28 T1, agent-world:S28 T3, agent-world:S28 T4, agent-world:S28 T5, agent-world:S29 T8, agent-world:S29 T9, agent-world:S26 T6, agent-world:S43 T3, agent-world:S43 T4, agent-world:S44 T5, agent-world:S44 T6, agent-world:S47 T1, agent-world:S46 T3, agent-world:S35 T8 and agent-world:S36 T3. Their spawn-time medians: brief 3080 characters, 3 files, 3 of them under .claude.

Observed per-pass volumes, by brief-size tercile (cuts at 2541 and 3608 characters). All are medians; dollars are own turns only.

| pass, brief | model | n | turns | cache read | cache write | output | dollars (median / mean) |
|---|---|---|---|---|---|---|---|
| implement, small | sonnet | 35 | 9 | 260k | 39k | 5.8k | 0.18 / 0.20 |
| implement, small | opus | 17 | 11 | 510k | 55k | 11.8k | 0.58 / 0.67 |
| implement, mid | sonnet | 32 | 9 | 294k | 42k | 7.6k | 0.22 / 0.27 |
| implement, mid | opus | 19 | 12 | 553k | 61k | 13.4k | 0.63 / 0.85 |
| implement, large | sonnet | 17 | 12 | 505k | 48k | 8.4k | 0.24 / 0.50 |
| implement, large | opus | 34 | 15 | 866k | 71k | 16.2k | 0.85 / 0.99 |
| first review, small | sonnet | 37 | 6 | 154k | 27k | 3.9k | 0.12 / 0.17 |
| first review, small | opus | 15 | 6 | 175k | 34k | 4.6k | 0.32 / 0.32 |
| first review, mid | sonnet | 32 | 6 | 147k | 27k | 3.7k | 0.12 / 0.16 |
| first review, mid | opus | 19 | 7 | 231k | 39k | 6.2k | 0.35 / 0.40 |
| first review, large | sonnet | 14 | 9 | 313k | 54k | 6.1k | 0.22 / 0.34 |
| first review, large | opus | 36 | 7 | 239k | 41k | 6.3k | 0.39 / 0.47 |

- **Task pairs.**
  - sonnet/sonnet: 78 tasks, 41.28 dollars own (median 0.33 a task) plus 29.67 advisor.
  - opus/opus: 65 tasks, 86.36 own (median 1.08) plus 27.13 advisor.
- **Downgrade price.** Each candidate's Opus implement and review passes are replaced by the Sonnet median or mean of its brief tercile. The saving is 7.87 to 11.63 dollars of the 18.70 observed. The naive half-price figure is 9.35. Sonnet ran fewer turns and read less within every tercile. That is partly the easier Sonnet tasks again, so the range is an estimate.
- **The candidates' advisor dollars (5.31) are not in the saving.** Every advisor pass is Opus (table below), so a downgrade does not change their price, only possibly how often they are called.

| agent and model | spawns | spawns with an advisor call | calls | on Opus | on Sonnet | advisor dollars | own dollars |
|---|---|---|---|---|---|---|---|
| implementer sonnet | 100 | 24 | 46 | 46 | 0 | 16.33 | 23.49 |
| implementer opus | 83 | 53 | 61 | 61 | 0 | 26.54 | 70.78 |
| reviewer sonnet | 103 | 26 | 47 | 47 | 0 | 18.60 | 20.83 |
| reviewer opus | 99 | 28 | 29 | 29 | 0 | 11.65 | 48.38 |

For a Sonnet implementer, the advisor is 41% of what the spawn costs.

## 3. Reviews (question 3)

| first review by | reviews | important+ found | followed by a fix round | minors per review |
|---|---|---|---|---|
| Sonnet | 83 | 7 (8.4%) | 7 own | 1.53 |
| Opus | 70 | 6 (8.6%) | 6 own | 1.86 |

The verdict could not be read reliably: re-reviews that append without their own Findings heading overwrite it in the parse. A fix round is used instead.

- **Fault labels follow the reviewer's model.** Of the 13 own fix rounds, the 7 first reviewed by Sonnet were all labelled input and the 6 first reviewed by Opus were all labelled unit (results.json q3_fault_by_reviewer). This includes agent-world:S31 T4 (Sonnet implementer, Opus reviewer: unit) and agent-world:S31 T1 (Opus implementer, Sonnet reviewer: input). So Sonnet reviewers blamed the plan and Opus reviewers blamed the work.
  - Neither label was checked against the cases here.
  - This matters for any reviewer swap, Haiku included. The fault field feeds planner amends and agent-world:S35's records, so a change of reviewer model can change what is counted as "the plan was wrong".

- **The pairs.** Pairs were almost always one model end to end: 143 of 153 tasks.
  - sonnet/sonnet: important+ in 6 of 78.
  - opus/opus: 5 of 65.
  - opus/sonnet: 1 of 5.
  - sonnet/opus: 1 of 5.
  - The cross pairs are too few to say whether a stronger reviewer finds more.
- **Escapes.** These come from the 2026-11-27 escapes.csv, for the 17 population steps it covers. The 8 important branch-review findings:
  - agent-world:S32 T7, named: the finding concerns the `--since` of spawn-wait re-runs in SKILL.md, which Tasks 4 and 5 wrote. T7 is named only because the branch review mentions T7's resolved open: line. **No clean Sonnet-reviewer miss.**
  - agent-world:S26: four findings attributed by path to T2 to T6, reviewed by Sonnet (T2, T3) and Opus (T4 to T6). They cannot be pinned on one reviewer.
  - agent-world:S26 T5: Opus-reviewed, named.
  - agent-world:S25 T2 and T7: one finding, reviewed by Opus and Sonnet respectively.
  - agent-world:S44: one finding not attributed to any task.
- **Other escapes.**
  - Branch-review minors: 11 on Sonnet-reviewed tasks, 7 on Opus-reviewed, 11 mixed, 11 unattributed.
  - Later deferred records: 7 on Opus-reviewed tasks, 4 mixed.
  - Owner walks: one on each model.
  - Nothing here says Sonnet task reviews miss more. With 0 clean cases among 8 important findings, nothing says they do not, either.
- **The mechanical review passes** (labelled re-reviews and branch re-reviews):

| kind and model | spawns | own dollars | advisor dollars | median turns |
|---|---|---|---|---|
| re-review sonnet | 11 | 3.19 | 4.09 | 9 |
| re-review opus | 1 | 0.69 | 0.35 | 16 |
| branch re-review sonnet | 4 | 0.84 | 0.65 | 8 |
| branch re-review opus | 1 | 0.67 | 0 | 10 |

- **What the re-reviews found.** The population has 21 task fix rounds, so 21 re-reviews (only 12 spawns carry a re-review label; the others were labelled as reviews). Six were followed by another fix round, so 6 of 21 found something blocking.
  - The 7 re-review sections that carry their own Findings heading hold 5 important findings in total: agent-world:S31 T1 (4) and agent-world:S31 T7 (1).
  - The re-review is not empty work: 6 of 21 asked for more.
  - No catch-up review spawn exists in the population (no step ran in lanes).

## 4. Haiku (question 4)

- **No data.** There are zero Haiku spawns in 936.
- **Spawnable.** The Agent tool's model parameter accepts "haiku", and the model id is claude-haiku-5-5.
- **Price ratio from the table.** Haiku costs 0.05 of Sonnet for input, cache writes and output, and 0.10 for cache reads. Against Opus it is 0.025, and 0.05 for reads. These are table values, not checked again here.

| spawn kind (population) | spawns | by model | own dollars | advisor dollars | same tokens at Haiku prices |
|---|---|---|---|---|---|
| re-review | 12 | sonnet 11, opus 1 | 3.88 | 4.44 | 0.20 |
| branch re-review | 5 | sonnet 4, opus 1 | 1.51 | 0.65 | 0.07 |
| first review | 162 | sonnet 88, opus 74 | 48.92 | 20.14 | 1.89 |
| fix | 12 | sonnet 10, opus 2 | 5.25 | 6.48 | 0.25 |
| implement | 164 | sonnet 86, opus 78 | 85.39 | 34.36 | 3.11 |

The "same tokens" column is a lower bound. Haiku may take more turns, and the advisor (Opus) would stay.

- **Candidates**, in order of risk: re-reviews of a fix diff (17 spawns, 5.4 dollars), then the first review of a task whose planned files are at most 2 and under .claude only. First reviews and implementers are not candidates until a re-review trial passes.
- **Can Haiku meet the reviewer contract?** .claude/agents/reviewer.md asks for:
  - REPL scripts with batched reads.
  - Running the plan's full check itself and recording full check: EXIT=n, with a background-and-poll protocol for long checks.
  - A check of every changed pinned value against the plan.
  - A finding-by-finding severity with "— check: hard|soft" (and a rule tag when the plan has rules).
  - A check of the implementer's five summary lines.
  - An amend line for later tasks.
  - Writing the review file and a marker last.
  - Returning the full contract: verdict, full_check, critical, important, minor, pinned_values_unplanned, fault, amend, summary.

  Nothing in the contract needs a capability Haiku lacks on paper. Whether it follows the "null exit is never a pass" rule, reads a summary against a diff and grades severity like the usual reviewer is exactly what is unknown. **This study does not claim Haiku suffices.**
- **Trial design, a proposal to the owner only:**
  - **A shadow review.** On a live step, every re-review spawn gets a second Haiku reviewer on the same diff and prompt, writing to a shadow file and marker that no reader uses. Compare per diff: verdict, full_check, and each important+ finding (matched by file and claim).
  - **Cheaper, a replay.** Replay past re-review diffs with known outcomes: the 6 that led to another fix and about 6 that approved. Both runs spend money and need the owner's approval.
  - **Reversal trigger:** Haiku misses any important+ finding the usual reviewer found. Or it returns full_check other than an EXIT line it saw finish. Or it drops a contract field. Any one of these ends the trial for that spawn kind.
  - **Success:** zero important+ misses on at least 12 re-review diffs. That still says nothing about first reviews.

## 5. Cache cost of switching models (question 5, I26)

**TTL.** Every first-turn cache write in 936 spawns went to the 5-minute bucket: 14.2M tokens, none 1-hour. So a prefix is warm only if a spawn with the same prefix ran within 5 minutes.

**Groups.** Each spawn is grouped by which earlier spawns, in any session, were active within 5 minutes before its start: one of the same model and agent type; else one of the same model and another type; else only other models; else none.

| agent and model | group | n | first-turn cache read (median, p10 to p90) | first-turn write (median) | first-turn dollars (median) |
|---|---|---|---|---|---|
| implementer opus | same model and type | 56 | 9769 (8421 to 10317) | 6071 | 0.032 |
| implementer opus | same model, other type | 42 | 7383 (0 to 7454) | 10193 | 0.053 |
| implementer opus | other model only | 19 | 0 | 15952 | 0.080 |
| implementer sonnet | same model and type | 55 | 9712 (8421 to 10317) | 5889 | 0.016 |
| implementer sonnet | same model, other type | 8 | 7453 | 9635 | 0.025 |
| implementer sonnet | other model only | 50 | 0 | 15938 | 0.040 |
| reviewer opus | same model and type | 63 | 10600 (8421 to 11483) | 6118 | 0.033 |
| reviewer opus | same model, other type | 77 | 7454 (7383 to 7454) | 9635 | 0.050 |
| reviewer opus | other model only | 16 | 0 | 16425 | 0.082 |
| reviewer sonnet | same model and type | 50 | 10209 (8421 to 11483) | 5975 | 0.016 |
| reviewer sonnet | same model, other type | 61 | 7454 | 10063 | 0.026 |
| reviewer sonnet | other model only | 17 | 0 | 16786 | 0.042 |

- **What the prefixes share.**
  - Same model and agent type: about 10k tokens.
  - An implementer and a reviewer on one model: about 7.4k, so the tool lists differ but most of the prefix is common.
  - Different models: nothing.
  - Planners share nothing with the other types.
  - These measured figures agree with the 2026-11-25 check (cold 18k to 22k against 6k warm). The cold writes measured here are a little lower: medians 15k to 17k, p90 about 18k to 19k.
- **Price of one switch.** It is the cold first turn minus the same-model-other-type first turn: about 0.016 dollars for a Sonnet spawn and 0.03 for an Opus spawn.
  - Upper bound: the largest cold write (about 20k) at Opus (5 − 0.2 per million) is 0.10 dollars.
  - The median task costs 0.84 dollars with advisor (0.73 own).
- **Per step.** 91 consecutive-spawn model switches occurred among 364 consecutive task-role spawn pairs (per step in results.json; agent-world:S44 had 14, agent-world:S31 12). In the population, 65 implementer and reviewer spawns were cold because only another model had run. Their excess over a same-model start was **1.41 dollars in total, 0.07 a step**.
- **The two policies:**
  - **"One model per step"** saves at most 1.41 dollars over 21 steps. It would force every task in a mixed step onto one model, and section 2.3 shows a model choice is worth 0.4 to 0.6 dollars per task. It would cost more than it saves.
  - **"Same model for a task's implementer and reviewer"** is already practice: 143 of 153 tasks. Keeping it saves about 0.02 to 0.03 dollars per task. The risk is reviewer independence: a reviewer that shares the implementer's model may share its blind spots. These data cannot measure that, with 10 cross pairs and 1 clean escape. The cache saving is too small to be a reason either way.
  - Overlapping spawns (14 Opus reviewers started while another spawn was still running) were left in. They do not change the medians.

## 6. Proposed routing table (question 6)

Inputs are the ones known at spawn time: the plan's **Files:** for the task (count, paths, kind), saboteur scope, the fix round and the spawn kind. Brief size is not used, because only 1 of 154 briefs passed 12k.

| spawn | model | trigger to move up |
|---|---|---|
| planner | opus | — |
| implementer | sonnet when **Files:** names ≤ 3 files, no path under crates/ or *.rs, and no saboteur scope; else opus | a third fix round moves up a tier (as now); a first-try *unit* fault on a Sonnet task routes that task's next round to Opus (not priced) |
| first task review | the implementer's model | Opus when the task has saboteur scope or touches pinned values (not priced) |
| re-review of a fix diff | sonnet | — (Haiku only after the shadow trial in section 4) |
| saboteur, branch review | opus | — |
| branch re-review | sonnet | opus when the branch fix touched more than one task (not priced) |

**Expected effect on agent-world:S21 to agent-world:S47** (128 tasks, 117.13 dollars own, 58.56 advisor). Each moved pass is replaced by the other model's observed median or mean in its brief tercile:

| variant | moved | saving (dollars, range) | per step | tasks moved to Sonnet that had a fix (or important+) under Opus |
|---|---|---|---|---|
| A: the table above | 31 impl to Sonnet, 17 to Opus; reviews follow | 10.74 to 19.54 | 0.63 to 1.15 | 2 (2) |
| B: the stated rule (3+ .claude files or 12k characters) | 13 to Sonnet, 23 to Opus | −4.26 to 2.61 | −0.25 to 0.15 | 1 (1) |
| C: everything on Sonnet but Rust and saboteur | 56 to Sonnet | 34.49 to 45.43 | 2.03 to 2.67 | 6 (6) |
| D: as A, but every first review on Opus | 31 to Sonnet, 17 to Opus, 71 reviews to Opus | −4.11 to 3.92 | −0.24 to 0.23 | 2 (2) |

- Variant A prices only the first column: implementer and first review both by the 3-file rule. The three "not priced" clauses are not in its figures; no population task had saboteur scope.
- **The 3-file line was chosen after seeing these data.** A and B differ mainly in which side of the line 3 files falls, so A's figure is in-sample and optimistic. The reversal triggers below are what guard it.
- A saves 9% to 17% of task own spend, or 6% to 11% with advisor. C is the upper bound and moves 6 tasks that needed fixes under Opus onto Sonnet.
- None reaches agent-world:S35's roughly 50% per-task threshold, so the marks will not see any of these. The effect has to be read from direct counts.
- **What these figures cannot price** is the risk side: extra fix rounds or escapes on moved tasks. That is the reversal triggers' job.

**Reversal triggers** a later step can test, over the first 10 tasks that variant A moves to Sonnet (tasks that the old judgment would have put on Opus):
1. Two or more of them need an own fix round, whatever its fault label (the label follows the reviewer's model, section 3). Over 128 tasks, Opus had 6 own fix rounds in 70 and the 31 moved tasks had 2. When the trigger fires, return those planned kinds to Opus.
2. Any important+ branch-review finding is named on a moved task.
3. The moved tasks' implement-plus-review cost exceeds the Opus median of their brief tercile. That would mean Sonnet churned and the saving is gone.
4. For the cache: if a step shows more than 0.5 dollars of cold-by-other-model excess (about seven times today's per-step figure), group same-model spawns back to back.

## 7. The case against

- **Selection.** Every comparison here is between tasks the orchestrator judged easy (Sonnet) and hard (Opus). Equal fix rates do not show that the models are equal. The Sonnet token volumes used to price a downgrade come from easier tasks, so the saving in 2.3 and 6 is probably too high. How much too high is unknown.
- **Too few cases.** 13 own fix rounds and 8 important branch findings over 154 tasks. The fault labels depend on the reviewer's model (section 3), so even the kind of failure is measured through the model under study. Both "Sonnet is as good" and "Opus avoided failures we never saw" fit the data.
- **The population is narrow.** It is all pipeline tooling, text and view: no Rust, no economy, no saboteur scope. The rule that sends ledger, Spark and state-hash work to Opus is untested here, and the proposal keeps it.
- **Advisor dollars are half of the "Sonnet" cost and stay on Opus.** A routing change on agents touches only the own share. 58.56 of 175.69 task dollars on agent-world:S21 to agent-world:S47 are advisor dollars.
- **Haiku is a guess.** The price ratio is large and the eligible spend is tiny (about 5 dollars). A trial costs money and owner attention for at most about 0.25 dollars a step.
- **The planner is the larger cost and is out of scope.** 26 planner spawns cost 62.21 own plus 35.73 advisor dollars in the population. No routing of implementers and reviewers comes near that.
- **Review parsing.** 41 old reviews were counted by a fallback, and re-review findings are mostly derived from fix rounds. A miscount of one or two important findings would not change any conclusion above, because none of them rests on a difference of that size.
