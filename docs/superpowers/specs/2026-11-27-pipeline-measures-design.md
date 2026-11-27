# Measuring a pipeline change — design

**Date:** 2026-11-27 · **Status:** approved by the owner 2026-11-27 with the answers at the top of section 8 (question 2, the pilot, still open) · **Item:** S35 (parent S34) · **Builds on:** `docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md` (section 6 rules, section 10 measures) · **Evidence:** `docs/studies/2026-11-27-pipeline-measures/study.md` and its `data/` and `scripts/` · **Marks:** [owner] said by the owner; (proposal) the spec author's or the orchestrator's reading, not decided; [study] a study finding
**Stages:** close-out, read, verdict

Every number here comes from the study (section numbers given as "study §N") or from a file named beside it. Prices are list prices.

## 1. Intent and goals

S34 changes the pipeline one step at a time: cheaper backlog writes, leaner plans and reviews, model routing. S35 must say whether each change helped or hurt.

What the owner has said, oldest first:

1. S35 scope: measure each new pipeline step's impact, in groups, with a value that says whether a change helped or hurt and which change it was, using the papers' methods. [owner]
2. 2026-11-25, prompt #115 (`docs/studies/2026-11-26-session-ideas/study.md`): "The idea is with these changes to improve in one axis without negatively impacting other." and "I want to do this in a good and measured way, if possible." [owner]
3. 2026-11-26, on S34: measurement comes first; one change per child step, each scored against the steps before it. [owner]
4. 2026-11-27: "I care about cost, noise, quality, speed, and any other important measurement." This answered "which measure wins when they disagree". [owner]
5. 2026-11-27: "I do not mind if measurements come after more than 1 step. measurement by step was a bit too much haha" [owner]

**Conflict, and which line this spec follows.** Line 3 says each change is scored against the steps before it. Line 5, the newer one, says a verdict may come after more than one step. This spec follows line 5: a verdict is read over several steps, never after each single step. Line 3's "one change per child step" still stands.

**Goals**
- G1 Every step records its numbers at close-out, by a script, with no model tokens spent. (proposal)
- G2 Each mark gets its own verdict: better, worse, or can't tell. No mark wins over another, and no single combined score is made (line 4; proposal). Section 8 asks whether a combined score is wanted.
- G3 A verdict says which change or changes it covers.
- G4 Each mark shows its own noise: its spread, and the smallest change the data can detect.

**Non-goals**
- A verdict on one step from history. The study shows it cannot be read (study §4).
- Any reading of fix rounds as a rate. 89% of tasks have none (study §2).
- Spending money on side-by-side runs before the owner approves it.
- Changing the ledger's cost table header, which `lib/view-ledger.mjs` matches exactly (2026-11-24 spec §3).

#### Rules
Group: one change per child step, a verdict over several steps, every mark judged on its own.

- **R1 One change per step** · stage: close-out · [owner]
  - When: a child step of S34 that changes pipeline text or tools closes (§1)
  - Must: change one thing, and name that change on its backlog item (owner 2026-11-26)
  - Says: "Line 3's "one change per child step" still stands."
- **R2 No single-step verdict** · stage: verdict · [call]
  - When: a verdict is read for any change of every S34 child step (§1)
  - Never: read better or worse from the steps of one child alone (owner 2026-11-27; study: pipeline-measures)
  - Says: "This spec follows line 5: a verdict is read over several steps, never after each single step."

## 2. The unit and the record

- **Unit.** The plan task, nested in its step (study §1.1). A task's passes are its implementer, reviewer, fix, re-review and saboteur spawns. Advisor passes inside those spawns belong to the task.
- **Step-level parts.** Planner, branch review, branch fix waves and orchestrator are recorded once per step, not split over tasks (study §1.2).
- **Record.** At close-out, a script writes measures.csv into the step's ledger directory (.superpowers/sdd/<plan>/), committed with the ledger. One row per task, shaped like the study's data/tasks.csv, plus one row per step-level part. (proposal)
- **Why a script.** It reads transcripts and git and spends no model tokens. Line 5 is about when a verdict is read; it says nothing clear about recording. So recording stays at every close-out, and section 8 asks the owner to confirm. (proposal)
- **Spawn labels in one form.** A task's spawns are joined to it only through their free-text label, which comes in about 20 word orders (study §9). /step should label every spawn `S<id> T<n> <kind>`. (proposal)
- **Change tag.** Each child step's item gets one line in its Scope: `Change under test: <what>`. A step with no pipeline change says Change under test: none. (proposal)

The step's `## Measures` block in `progress.md` stays as it is. `measures.csv` sits beside it.

#### Rules
Group: every closed step leaves a measures file, written by a script from transcripts and git.

- **R3 Record at close-out** · stage: close-out · [call]
  - When: every /step closes after this spec is approved (§2)
  - Must: write measures.csv into that step's ledger directory, one row per plan task and one per step-level part, and commit it with the ledger (§2)
  - Never: spend model tokens to compute a row (§2)
  - Says: "At close-out, a script writes measures.csv into the step's ledger directory (.superpowers/sdd/<plan>/), committed with the ledger."
- **R4 Change named** · stage: close-out · [call]
  - When: every child step of S34 closes (§2)
  - Must: carry one Change under test line in that step's item Scope, naming the change or none (§2; owner 2026-11-26)
  - Says: "A step with no pipeline change says Change under test: none."

## 3. The marks

Marks are grouped under cost, speed, quality and other. Noise is not a group: every mark carries its own spread and smallest detectable change. (line 4; proposal)

"Spread" is the per-task CV over the 128 pooled tasks (study §2). "Detectable at 5" is the smallest change seen 8 times in 10 with five "after" steps against the twelve baseline steps (study §5). "Not measured" means the study did not compute it.

### 3.1 Cost

The owner pays in plan usage limits, so each cost mark gives tokens by type first: input, cache write, cache read, output (the tasks.csv columns). The list-price dollar weight stands beside them. Advisor passes are inside every total and also shown apart.

| mark | what | source today | state | spread | detectable at 5 |
|---|---|---|---|---|---|
| C1 tokens per task | sum over the task's passes, by type | study `build-tasks.mjs` only | missing from /step | CV 1.13 | −60% / +200% |
| C2 dollars per task | C1 at list price | study `build-tasks.mjs` only | missing | CV 1.23 | −80% / none |
| C3 adjusted cost per task | C2 over the frozen fit on size and model (study §3); 1 means as expected | study `analyze.mjs` only | missing | CV 1.17; per step 0.45 | −50% / +150% |
| C4 advisor share | advisor tokens and dollars of the task, apart | study only; `transcript-measures.mjs` reads top-level usage | missing; 33% of task dollars (study §2) | not measured | not measured |
| C5 step parts | planner, branch review, fix waves, orchestrator tokens and dollars | orchestrator: `step-measures.mjs` (context figures, not cost); others: study `steps.csv` | partly recorded | not measured | not measured |

The study's dollar figure for advisor cache writes uses the 5-minute rate, since no split is recorded (study §11).

### 3.2 Speed

| mark | what | source today | state | spread | detectable at 5 |
|---|---|---|---|---|---|
| S1 wall seconds per task | sum of the task's passes' own spans | study only | missing | CV 1.20 | not measured |
| S2 step wall hours | first commit to merge | study `steps.csv` (`wall_h`) | missing from /step | not measured | not measured |

### 3.3 Quality

| mark | what | source today | state | spread | detectable at 5 |
|---|---|---|---|---|---|
| Q1 fix rounds per step | implementer passes after the first, counted per step | `## Attempts` via `ledger-measures.mjs` | recorded | CV 3.16 per task; 89% zero | none |
| Q2 escaped findings, branch review | branch-review findings, by severity | branch-review.md; study only | missing | CV 1.80 | not measured |
| Q3 escaped findings, later | records first made after the task's review approved | study `escapes.csv` | missing; 30% not tied to a task | CV 1.59 (M3 total) | −70% / none (M3 total) |
| Q4 first-pass clean | tasks approved with no fix round | `ledger-measures.mjs` | recorded | not measured | not measured |
| Q5 saboteur survivors | mutants that survived, per saboteur pass | the saboteur's `survived` field (`.claude/agents/saboteur.md`) | in reports, not counted | not measured | not measured |

Q3 is censored: old steps have had more time and a fix step (study §1.5). Only Q2 is fit to compare until a follow-up window is fixed (section 8).

### 3.4 Other (proposed by the spec author)

| mark | what | source today | state |
|---|---|---|---|
| O1 cache re-writes | context re-written after gaps, by cause | `step-measures.mjs` re-writes line | wrong after advisor turns (3.5) |
| O2 reports lost and re-spawns | lost reports; passes beyond the plan's implement and review | `ledger-measures.mjs` history line; study `passes.csv` | lost reports recorded; re-spawns missing |
| O3 owner interventions | owner messages that redirect or fix a step mid-run, and owner walks that find a fault | no source found | missing |

None of the "other" marks has a measured spread. They are reported, and read as can't tell until they have one.

### 3.5 Two recording faults

- **Advisor passes are missed** by every reader of top-level usage. A turn with an advisor call lists its passes in `usage.iterations`. They are 33% of task dollars in the study population, 0% to 53% per step (study §2, §9).
- **step-measures appears to over-count re-writes after advisor turns.** `lib/transcript-measures.mjs` takes each turn's top-level `message.usage`, which adds both passes of an advisor turn. `lib/orchestrator-measures.mjs` already corrects this with `ownUsage`. Replicating the re-write rule on 467 subagent transcripts: all 220 pairs after an advisor turn are flagged with top-level usage, 97 with the last pass; flagged pairs fall from 1702 to 1580. This was found by replicating the rule, not by running the tool (study §9).

#### Rules
Group: tokens by type first, advisor passes always counted, and each mark with its own noise.

- **R5 Tokens before dollars** · stage: close-out · [call]
  - When: every cost mark is written for any step (§3.1)
  - Must: give input, cache write, cache read and output tokens, with the list-price dollars beside them (§3.1)
  - Says: "The owner pays in plan usage limits, so each cost mark gives tokens by type first: input, cache write, cache read, output (the tasks.csv columns)."
- **R6 Advisor passes counted** · stage: close-out · [call]
  - When: any turn of every spawn of a step lists passes in usage.iterations (§3.5)
  - Must: count every pass in the totals and show advisor passes apart (§3.5; study: pipeline-measures)
  - Says: "Advisor passes are inside every total and also shown apart."
- **R7 Own noise per mark** · stage: verdict · [call]
  - When: a verdict is read for every mark (§3)
  - Must: show that mark's spread and smallest detectable change, or say not measured (§3; owner 2026-11-27)
  - Says: "Noise is not a group: every mark carries its own spread and smallest detectable change."

## 4. The baseline

- **Steps.** S21 to S32, 12 steps, 98 tasks, frozen from the study's `data/tasks.csv` (study §1.1). The cost fit of C3 is frozen with it (study §3).
- **Known faults.** S21 to S24 are cheaper and logged no fix rounds (study §4). Orchestrator figures are lost for S21 to S25 (study §1.4). Q3 for the baseline has had a longer window than any new step.
- **Recent steps.** S43 to S47 (5 steps, 30 tasks) are recorded in the same table. They are not "after" any S34 change.
- **Pruning.** Transcripts are assumed pruned after 30 days. On that rule the baseline's go around 2026-12-25 to 2026-12-26 (study §1.4). `tasks.csv` and `steps.csv` already hold every number C1 to C5 need, so they must stay committed. Every new step's `measures.csv` is written at close-out, well inside 30 days. (proposal)

Where the baseline should start (S21 or S26) is an owner question (section 8).

#### Rules
Group: the baseline is frozen, and numbers are saved before transcripts go.

- **R8 Baseline frozen** · stage: read · [call]
  - When: any change of every S34 child is read against history (§4)
  - Must: use the study's tasks.csv rows for S21 to S32 and the cost fit frozen with them (§4; study: pipeline-measures)
  - Never: refit the cost model on steps that carry a change under test (§4)
  - Says: "The cost fit of C3 is frozen with it (study §3)."

## 5. Reading a verdict

- **Comparison.** "Before" is the baseline, plus any later steps with no change under test. "After" is the steps carrying the change or changes being read.
- **Interval.** A 95% interval by nested bootstrap: resample steps, then tasks inside each step (study §2). Cost and speed marks read as a ratio of medians. Counts read as a difference of means.
- **Three answers, per mark.**
  - Better: the whole interval is on the better side of no change.
  - Worse: the whole interval is past the owner's "not worse" margin for that mark.
  - Can't tell: anything else.
- **Can't tell by rule.** A side with fewer than five steps reads can't tell, whatever its interval shows (study §4: one step gives false signals in 26% to 70% of draws; five steps give 4% to 10%).
- **Line 2.** A change is called an improvement when at least one mark reads better and no mark reads worse. (proposal)

**The tension.** About five steps a side are needed (study §4, §5). One change per child step (line 3) means five steps after a change usually hold other changes too. Then the verdict cannot name one change. Options:

- **A. Groups of changes.** Ship one change per child step, as now. Read a verdict once five tagged steps have closed; the verdict covers the changes those steps carry. If a group reads worse, find the change by reverting them one at a time. Cost: attribution is per group.
- **B. Hold.** After each change, run four more steps with no pipeline change before the next. Cost: S36 to S39 stretch to about 20 steps.
- **C. Side-by-side.** Re-run some of a finished plan's tasks under old and new text (study §7). Only this design might name one change from one step. Whether it can depends on run-to-run noise, never measured. Cost: about 8 dollars per arm at list price for a median step's tasks.

**Owner ruling, 2026-11-27:** both A and C are possible, with the priority on A (grouped). C is added for a change only when the owner approves it, and only after the pilot shows low run-to-run noise.

The papers' methods (study §7) are ablations on fixed task sets, run once. They support C. They give no method for reading a change from a history of different steps; the nested bootstrap is the study's own choice.

#### Rules
Group: three answers per mark, and can't tell while a side has fewer than five steps.

- **R9 Five-step floor** · stage: verdict · [call]
  - When: a verdict is read for any mark of every change group (§5)
  - Must: read can't tell while either side holds fewer than five steps (§5; study: pipeline-measures)
  - Says: "A side with fewer than five steps reads can't tell, whatever its interval shows (study §4: one step gives false signals in 26% to 70% of draws; five steps give 4% to 10%)."
- **R10 Steps resampled** · stage: verdict · [call]
  - When: an interval is computed for any mark of every change group (§5)
  - Must: resample steps first, then tasks inside each resampled step (§5; study: pipeline-measures)
  - Says: "A 95% interval by nested bootstrap: resample steps, then tasks inside each step (study §2)."

## 6. The first build, and what waits

**First build (one /step, no paid runs):**

1. A close-out script that writes `measures.csv` (section 2) from transcripts and git. It reuses the study's `build-tasks.mjs` logic: tokens by type, advisor passes in `usage.iterations` counted and kept apart, wall seconds, size, fix rounds, branch-review findings by severity, saboteur survivors, lost reports.
2. Fix the re-write reader in `lib/transcript-measures.mjs` to use each turn's own pass, as `ownUsage` does in `lib/orchestrator-measures.mjs`.
3. /step text: run the script at close-out; label spawns `S<id> T<n> <kind>`; add the Change under test line.

**Waits:**
- The verdict reader (the study's `analyze.mjs` turned into a tool). Nothing can be read until five tagged steps have closed, so it is built then.
- Side-by-side runs and the pilot: wait for the owner's approval.
- A fixed follow-up window for Q3: waits for the owner's answer.
- A source for O3 (owner interventions).

## 7. Testing

- Fixture transcripts with and without advisor passes in `usage.iterations`: totals include them, the advisor columns hold them alone.
- A fixture advisor turn followed by a normal turn: the re-write reader flags no re-write.
- The script on a pruned or partial transcript set never writes zeros over a saved row (as `build-tasks.mjs` refuses today).
- The script prints numbers only, never transcript text.
- Tests run with `node --test '.claude/tools/tests/*.test.mjs'`.

## 8. Open questions only the owner can answer

**Owner answers, 2026-11-27.** Questions 1, 4, 5, 6 and 7: the recommendations are approved. Question 3: both grouped (A) and side-by-side (C) are possible, with the priority on grouped. Question 2: asked what the pilot tests; answer given: it re-runs the same finished tasks under the same text twice, to measure run-to-run noise, and tests neither the framework nor two versions. Still open until the owner approves or declines it.

Each has a recommendation (proposal) and what it costs if wrong.

1. **How much worse is still "not worse", per mark?** Line 2 needs a margin. Recommendation: cost and speed +10%; Q2 and Q3 no added important finding per step; Q5 no added survivor. Note: the data can see only about −50% / +150% on adjusted cost after five steps (study §5), so a 10% margin will mostly read can't tell. If wrong: too tight a margin keeps everything at can't tell; too loose lets a real loss pass.
2. **Spending per change.** History alone costs nothing. The pilot (3 to 4 finished tasks re-run twice, about 7 dollars) would measure run-to-run noise; it is not approved. A side-by-side per change costs about 8 dollars per arm, about 17 for both arms. Recommendation: approve the pilot only; decide on side-by-side after it. If wrong: without the pilot, no change can ever be named from fewer than five steps.
3. **Grouped or one-at-a-time changes?** Recommendation: option A of section 5. If wrong: a bad group needs reverts to find its change.
4. **Where does the baseline start?** S21 (12 steps, orchestrator lost for 5) or S26 (orchestrator kept, fewer steps). Recommendation: S21 for task marks, S26 on for orchestrator figures. If wrong: a narrower baseline widens every interval.
5. **Follow-up window for escaped findings.** A fixed number of later steps, or a fixed time. Recommendation: the five steps after the step closes, matching the verdict floor. If wrong: Q3 stays not comparable.
6. **Recording at every close-out.** Line 5 is about verdicts. Recommendation: keep recording at every step, since it costs no model tokens. If wrong: a few seconds of script time per step.
7. **One combined score?** Line 4 named no winner. Recommendation: none; each mark keeps its own verdict. If wrong: the owner reads several verdicts instead of one.
