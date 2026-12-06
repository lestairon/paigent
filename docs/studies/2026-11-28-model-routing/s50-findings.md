# agent-world:S50 findings: agent-world:S39's routing against its reversal triggers (2026-11-30)

Every figure below comes from `node docs/studies/2026-11-28-model-routing/scripts/s50-check.mjs`, run from the worktree root (branch step/S50-routing-reversal-check). The script reads the ledgers under `.superpowers/sdd/`, the plans, the step branches' first reflog lines and `git merge-base --is-ancestor`, and prints numbers, ids and paths only; each block below is the part of its output named in the text. Tests: `node --test docs/studies/2026-11-28-model-routing/scripts/s50-check.test.mjs`. Benchmarks and cut points come from `study.md` section 2.3 and section 6, and `scripts/analyze.mjs` (`bin`, line 72).

## 1. Population

How selected (the pinned reading): implementer model `sonnet` (`impl_model` in each step's `measures.csv`); the step branch's first reflog line gives its base commit, and the step counts when `git merge-base --is-ancestor 9e088dd <base>` holds; the task's plan **Files:** (the plan named in the ledger's `plan-path`, as it stands on this branch) names 2 or 3 distinct paths (Create, Modify and Test together, a path named twice once, a directory path once, `Test: none` none). Order: branch creation, then task number. The `files` column of `measures.csv` is not used. The `plan revisions` column below counts the commits on each plan's path; the plans of agent-world:S40, agent-world:S51 and agent-world:S52 (the three steps holding the ten) each have one, so the plan as it stands is the revision in force at the first implementer spawn. The script asserts that the ten equal the plan's list and exits 1 with the difference otherwise; it did not.

Steps with a `measures.csv` (command: `node docs/studies/2026-11-28-model-routing/scripts/s50-check.mjs`, first block; `created` is epoch seconds):

```text
step | branch | created | first commit | after 9e088dd | text_in_force | text_in_force after 9e088dd | plan revisions
S36 | step/S36-backlog-writes-without-orchestrator | 1795831977 | 1b10ebe | false | 1e1a77f | false | 1
S35 | step/S35-measure-pipeline-changes | 1795814866 | 598d7a8 | false | cc54081 | false | 1
S49 | step/S49-readable-pane | 1795840360 | 4db52cf | false | c3704ed | false | 1
S54 | step/S54-homes-lodging-and-place-purchases | 1795907601 | aa6d069 | true | 40b95ab | true | 2
S52 | step/S52-layer-labels | 1795864918 | c4fa7fd | true | 721c6c4 | true | 1
S39 | step/S39-model-routing-from-data | 1795852143 | f0296ce | false | c3704ed | false | 1
S62 | step/S62-parallel-owner-test | 1795913923 | c875d50 | true | 40b95ab | true | 1
S53 | step/S53-place-affordances | 1795891933 | 70de1e2 | true | 40b95ab | true | 1
S40 | step/S40-progress-from-files | 1795854257 | 1c422e5 | true | e08c021 | true | 1
S61 | step/S61-slow-owner-test | 1795909950 | 1be785a | true | 40b95ab | true | 2
S51 | step/S51-task-size-from-the-work | 1795863748 | ec0b519 | true | afb33d6 | true | 1
S63 | step/S63-full-check-fast-parts-first | 1796000106 | 0f99c3b | true | 40b95ab | true | 1
S55 | step/S55-home-contents-and-privacy | 1795942307 | 65357a9 | true | 40b95ab | true | 2
S64 | step/S64-measure-parallel-test-binaries | 1796001255 | 98406b4 | true | 34c3951 | true | 1
S75 | step/S75-adopt-nextest-full-check | 1796011913 | 503ff92 | true | 34c3951 | true | 1
S65 | step/S65-reviewer-reuses-a-proven-check | 1796014125 | 8fe0d33 | true | 5ddcc28 | true | 2
```

agent-world:S35, agent-world:S36, agent-world:S39 and agent-world:S49 were cut before 9e088dd and are not in the population (agent-world:S39 T1 included, as the plan rules). The separate `text_in_force` stamp also descends from 9e088dd for every step after the cut (agent-world:S40 e08c021, agent-world:S51 afb33d6, agent-world:S52 721c6c4: true).

The 16 qualifying tasks: the ten, then the six past the cut (command: same, second block):

```text
# | task | plan paths | files (commits) | task_kind | usd | fix_rounds | attempts_fix | branch_important
1 | S40 T1 | 2 | 2 | text | 0.3229 | 0 | 0 | 0.333
2 | S40 T2 | 2 | 3 | tool | 0.4324 | 0 | 1 | 0.333
3 | S40 T3 | 2 | 4 | tool | 0.5855 | 0 | 0 | 0.333
4 | S40 T4 | 2 | 2 | tool | 0.5045 | 0 | 0 | 0
5 | S40 T5 | 2 | 2 | tool | 0.4201 | 0 | 0 | 0
6 | S40 T6 | 2 | 2 | tool | 0.4109 | 0 | 0 | 0
7 | S40 T7 | 2 | 2 | text | 0.5235 | 0 | 0 | 0
8 | S40 T8 | 2 | 4 | none | 0.3635 | 0 | 0 | 0
9 | S51 T2 | 3 | 3 | text | 0.3573 | 0 | 0 | 0
10 | S52 T2 | 3 | 3 | view | 0.3654 | 0 | 1 | 0
11 (past the cut) | S52 T3 | 3 | 3 | text | 0.3246 | 0 | 0 | 0
12 (past the cut) | S63 T1 | 2 | 2 | text | 0.2987 | 0 | 0 | -
13 (past the cut) | S75 T1 | 2 | 2 | text | 0.2864 | 0 | 0 | 0
14 (past the cut) | S65 T1 | 2 | 2 | tool | 5.498 | 0 | 0 | 0
15 (past the cut) | S65 T2 | 3 | 3 | tool | 4.3291 | 0 | 0 | 0
16 (past the cut) | S65 T3 | 2 | 2 | tool | 1.4445 | 0 | 0 | 0
```

sonnet tasks outside the rule: agent-world:S75 T2 (1 paths), agent-world:S65 T4 (1 paths), agent-world:S65 T7 (1 paths). The population list matches the plan's ten: yes.

The ten's plan paths (command: same, third block):

```text
S40 T1: .claude/agents/reviewer.md; .claude/tools/tests/reviewer-pass-lines-text.test.mjs
S40 T2: .claude/tools/lib/review-passes.mjs; .claude/tools/tests/review-passes.test.mjs
S40 T3: .claude/tools/lib/ledger-derive.mjs; .claude/tools/tests/ledger-derive.test.mjs
S40 T4: .claude/tools/lib/ledger-rebuild.mjs; .claude/tools/tests/ledger-rebuild.test.mjs
S40 T5: .claude/tools/backlog-write.mjs; .claude/tools/tests/backlog-write-rebuild.test.mjs
S40 T6: .claude/tools/step-resume.mjs; .claude/tools/tests/step-resume.test.mjs
S40 T7: .claude/skills/step/SKILL.md; .claude/tools/tests/step-rebuild-text.test.mjs
S40 T8: .claude/tools/tests/ledger-rebuild-real.test.mjs; .claude/tools/tests/fixtures/ledger-rebuild/s39/
S51 T2: .claude/agents/planner.md; docs/superpowers/specs/2026-11-24-split-during-planning-design.md; .claude/tools/tests/planner-size-text.test.mjs
S52 T2: .claude/tools/backlog-view/static/app.js; .claude/tools/backlog-view/static/style.css; .claude/tools/tests/backlog-view-static-role.test.mjs
```

## 2. Trigger 1

Own fix round: `fix_rounds` > 0 in `measures.csv`, cross-checked against `impl-T<n>-<try>.done` markers with try 2 or more and the `fix` rows of the task's own review cycle (command: `node docs/studies/2026-11-28-model-routing/scripts/s50-check.mjs`, "trigger 1" block).

```text
S40 T1: fix_rounds 0, impl markers max try 1, review markers max try 1, fix rows 0
S40 T2: fix_rounds 0, impl markers max try 1, review markers max try 1, fix rows 1 [try 2 fault input task-2-review.md]
S40 T3: fix_rounds 0, impl markers max try 1, review markers max try 1, fix rows 0
S40 T4: fix_rounds 0, impl markers max try 1, review markers max try 1, fix rows 0
S40 T5: fix_rounds 0, impl markers max try 1, review markers max try 1, fix rows 0
S40 T6: fix_rounds 0, impl markers max try 1, review markers max try 1, fix rows 0
S40 T7: fix_rounds 0, impl markers max try 1, review markers max try 1, fix rows 0
S40 T8: fix_rounds 0, impl markers max try 1, review markers max try 1, fix rows 0
S51 T2: fix_rounds 0, impl markers max try 1, review markers max try 1, fix rows 0
S52 T2: fix_rounds 0, impl markers max try 1, review markers max try 2, fix rows 1 [try 2 fault - task-2-review.md]
own fix rounds (deciding): 0 of 10 []; marker cross-check mismatches: []
side count (tasks with any fix row): 2 ["S40 T2","S52 T2"]
```

Reading: agent-world:S40 T2's fix row (try 2, fault input) is the branch fix wave that corrected FLAG_LINE (its why names task-2-review.md); no implementer marker beyond try 1 exists. agent-world:S52 T2's fix row (try 2, no fault) is a second review pass with no implementer spawn (markers: impl-T2-1 only; rev-T2-1 and rev-T2-2) and no code change. Neither is an own fix round, and the markers agree with `fix_rounds` for all ten. Deciding count: 0 of 10 against a threshold of 2. Side count (any `fix` row in `## Attempts`, branch fix waves and review-only second passes included): 2, agent-world:S40 T2 and agent-world:S52 T2. Under that wider reading the trigger would fire; the pinned reading does not count them.

verdict: not fired

## 3. Trigger 2

Findings read from each of the three steps' `branch-review.md` (command: `node docs/studies/2026-11-28-model-routing/scripts/s50-check.mjs`, "trigger 2" block). A finding names a task by a path of its **Files:** (full path, or its last component on a name boundary) or by the task (T<n>, Task <n>, or a task-<n>- file name). Fault labels exempt nothing. Only agent-world:S40's file holds an important finding; agent-world:S51's and agent-world:S52's hold minor findings only (`important: none`, `critical: none`).

```text
finding 0: S40 branch-review.md important, fault input
finding 1: S40 branch-review.md minor, fault input
finding 2: S40 branch-review.md minor, fault input
finding 3: S51 branch-review.md minor, fault -
finding 4: S51 branch-review.md minor, fault -
finding 5: S51 branch-review.md minor, fault -
finding 6: S52 branch-review.md minor, fault -
finding 7: S52 branch-review.md minor, fault -
hit: finding 0 (important, fault input) names S40 T1 by path [".claude/agents/reviewer.md"], by task name true
hit: finding 0 (important, fault input) names S40 T2 by path [".claude/tools/lib/review-passes.mjs"], by task name true
hit: finding 0 (important, fault input) names S40 T3 by path [], by task name true
hit: finding 0 (important, fault input) names S40 T7 by path [".claude/skills/step/SKILL.md"], by task name false
important+ findings: 1; naming one of the ten (deciding): 1
side count (branch_important in measures.csv, per task of the ten): S40 T1=0.333, S40 T2=0.333, S40 T3=0.333, S40 T4=0, S40 T5=0, S40 T6=0, S40 T7=0, S40 T8=0, S51 T2=0, S52 T2=0
```

The one important finding (the `flagged` regex of `lib/review-passes.mjs`, fault input) names four of the ten: agent-world:S40 T1 (path `.claude/agents/reviewer.md`, and T1 by name), agent-world:S40 T2 (path `.claude/tools/lib/review-passes.mjs`, and T2 by name), agent-world:S40 T3 (T3 by name, no path) and agent-world:S40 T7 (path `.claude/skills/step/SKILL.md`). Which of them the owner treats as affected is left to Task 3; one hit fires the trigger. Deciding count: 1 important+ finding naming one of the ten (here, four of them). The branch-review.md file holds the first branch review's pass only; the fix wave's re-review (marker rev-branch-1) is not in it, so no re-review finding was read. Side count: `branch_important` in `measures.csv` is agent-world:S40's one finding split evenly over the 3 tasks it touched (T1, T2, T3 at 0.333 each), 0 for every other task of the ten.

verdict: fired

## 4. Trigger 3

Own dollars are the task row's `usd` in `measures.csv` (advisor dollars are a separate column and left out). Brief characters are the length of `task-<N>-brief.md`; terciles small <= 2541, mid <= 3608, else large; the benchmark is the Opus implement median plus the Opus first-review median (study 2.3: small 0.58 + 0.32 = 0.90, mid 0.63 + 0.35 = 0.98, large 0.85 + 0.39 = 1.24). Command: `node docs/studies/2026-11-28-model-routing/scripts/s50-check.mjs`, "trigger 3" block.

```text
task | brief chars | tercile | benchmark | own usd | exceeds
S40 T1 | 16785 | large | 1.24 | 0.3229 | false
S40 T2 | 3386 | mid | 0.98 | 0.4324 | false
S40 T3 | 4151 | large | 1.24 | 0.5855 | false
S40 T4 | 3539 | mid | 0.98 | 0.5045 | false
S40 T5 | 3253 | mid | 0.98 | 0.4201 | false
S40 T6 | 2832 | mid | 0.98 | 0.4109 | false
S40 T7 | 7494 | large | 1.24 | 0.5235 | false
S40 T8 | 2859 | mid | 0.98 | 0.3635 | false
S51 T2 | 4499 | large | 1.24 | 0.3573 | false
S52 T2 | 2608 | mid | 0.98 | 0.3654 | false
summed own usd 4.2860 against summed benchmarks 10.84 (benchmarks minus own dollars 6.55); tasks over their own benchmark (side) 0 of 10
```

The ten's own dollars (4.2860) are below the sum of their benchmarks (10.84) by the 6.55 the last line prints, and no task exceeds its own benchmark (side figure: 0 of 10).

verdict: not fired

## 5. Trigger 4

Cold-by-other-model excess per step, from the subagent transcripts under `~/.claude/projects/-home-lestairon-projects-agent-world/<session>/subagents/` (numbers only: usage, model, timestamps, agent type; the spawn description is read in memory to classify the spawn and dropped). Command: `node docs/studies/2026-11-28-model-routing/scripts/s50-cache.mjs`, run from the worktree root (it finds the main checkout's transcript directory through `git rev-parse --git-common-dir`; `--transcripts <dir>` overrides). Tests: `node --test docs/studies/2026-11-28-model-routing/scripts/s50-cache.test.mjs` (13 tests).

How it is computed (the pinned reading, study 5 and `analyze.mjs` `cold_first_turn_excess_usd_in_pop`): all spawns of all sessions are grouped as `build.mjs` groups them (a neighbour is any other spawn that started earlier and was still running, or ended no more than 5 minutes before, at this spawn's start; same model and agent type, then same model, then another model only). A step's excess is the sum, over its implementer and reviewer spawns on `opus` or `sonnet` in group `other model only`, of the first-turn dollars (`input` x in + `cache write` x 5-minute rate + `cache read` x read rate, `analyze.mjs` `ft`) minus the median for that agent and model in "same model, other type" (`data/results.json` `q5_switch_cost`: implementer opus 0.0525, implementer sonnet 0.0248, reviewer opus 0.0497, reviewer sonnet 0.0259). The step fires when its excess is more than 0.5 dollars. Spawns are attributed to steps with `classifySpawn` (`.claude/tools/lib/spawn-label.mjs`). The deciding steps are agent-world:S40, agent-world:S51 and agent-world:S52, which hold the ten; the others are side figures. "Cold by other model" counts every agent type in group `other model only`; "counted in excess" is the part of them that is an implementer or reviewer on opus or sonnet.

Checks the script prints (same command, the lines after the step table):

```text
excess summed over the listed steps: 0.2582
implementer or reviewer spawns after the first S40 spawn with no step: 0
grouping against data/spawns.csv: 936 rows, matched 936, differ 0, missing 0
```

The grouping line is the check on `groupSpawns`: re-grouped from the transcripts, it reproduces the `group` of every row of the study's `data/spawns.csv` (matched on session and start time). The line before it counts implementer and reviewer spawns after agent-world:S40's first spawn that no step claims: none, so no implementer or reviewer is missing from the step table. The header lines of the output (spawns read, sessions, spawns with no step) grow as later sessions add transcripts, and a later spawn whose label names an old step id would add to that step's "spawns found" (`classifySpawn`'s fallback reads `S<n>` from any label); the groups and excess of the closed steps below do not move, because a spawn's group depends only on spawns that started before it.

```text
step | role | spawns found | cold by other model | counted in excess | excess usd | result
S40 | deciding | 20 | 2 | 2 | 0.0515 | not over 0.5
S51 | deciding | 7 | 1 | 1 | 0.0148 | not over 0.5
S52 | deciding | 10 | 2 | 2 | 0.0559 | not over 0.5
S53 | side | 14 | 0 | 0 | 0.0000 | not over 0.5
S54 | side | 23 | 1 | 1 | 0.0199 | not over 0.5
S55 | side | 27 | 1 | 1 | 0.0181 | not over 0.5
S61 | side | 7 | 0 | 0 | 0.0000 | not over 0.5
S62 | side | 3 | 0 | 0 | 0.0000 | not over 0.5
S63 | side | 3 | 1 | 1 | 0.0152 | not over 0.5
S64 | side | 8 | 0 | 0 | 0.0000 | not over 0.5
S65 | side | 19 | 2 | 2 | 0.0303 | not over 0.5
S75 | side | 6 | 2 | 2 | 0.0525 | not over 0.5
```

All three deciding steps are far under the 0.5 limit: the highest is agent-world:S52 at 0.0559 dollars (2 cold spawns of 10 found), then agent-world:S40 at 0.0515 (2 of 20) and agent-world:S51 at 0.0148 (1 of 7). Side figures: the highest is agent-world:S75 at 0.0525 (2 of 6); no step after 9e088dd is over 0.5, and every step has spawns found, so none is "cannot test". Summed over the twelve rows the excess is 0.2582 dollars (the "excess summed" line), about 0.022 a step, against the study's 0.07 a step for its population (study 5).

verdict: not fired
