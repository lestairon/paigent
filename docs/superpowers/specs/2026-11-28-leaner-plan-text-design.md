# Leaner plan text: the task cycle once, inline file lists — design

**Date:** 2026-11-28 · **Status:** draft for the owner; nothing here is decided. S37 stays closed unbuilt (S34's Decisions, 2026-11-28); whether to reopen it is the owner's call (section 9, question 1) · **Item:** S37 (parent S34) · **Builds on:** `docs/superpowers/specs/2026-11-27-pipeline-measures-design.md` (S35: change tag, verdict over about five steps) · **Evidence:** the counts in section 1.2, made on 2026-11-28 from the 25 plans in `docs/superpowers/plans/` dated 2026-11-24 to 2026-11-28 that have tasks, and from the 270 implementer, 309 reviewer and 50 planner subagent transcripts of this project · **Marks:** [owner] said by the owner; (proposal) the spec author's reading, not decided; [count] a count made for this spec
**Stages:** plan, task, review, close-out

Every number here is a count made on 2026-11-28 by scripts kept outside the repo (bytes of plan text, read with the repo's own `planTasks`), or comes from the S35 and S36 studies, named where used. Tokens are bytes divided by 4, a rough rate for this English-and-code text. Prices are the list prices in `docs/studies/2026-11-24-cache-health/scripts/cost.mjs` (Opus: output 20, cache read 0.2 dollars per million tokens; Sonnet: 10 and 0.1).

## 1. Intent and what was measured

### 1.1 The owner's words

1. 2026-11-26, on S31 Task 3's steps (write the failing pure tests, write the failing fixture-repository test, implement, run the full check, commit): "I see we are repeating the same pattern of steps for each task. Maybe this can be DRYed by the CLAUDE.md file, or another way. For agents, this is repeated boilerplate we could potentially optimize. For humans, this is not that much of information, step 2 is the most valuable." [owner]
2. 2026-11-26, on the Files block (one "Modify:" line per file and a "Test:" line): "Why are we listing tests inline and modifies per row? If for humans: I really care more about the context of the tool, rather than the files. These details seem to be oriented towards agents, and an agent should do well with an inline list. For humans this probably can be converted later from a list to another way to show this data." [owner]
3. 2026-11-27, on S49: approach A (the page only, no change to agent text); the per-task "for people" line (approach B) is left under study, readable-pane spec §9. [owner]
4. 2026-11-28: S37 and S38 will not be run; closed unbuilt so S39 is no longer held behind them (S34's Decisions). [owner]

Both points of 2026-11-26 were floated as ideas. This spec studies them; it records no decision.

### 1.2 What the plan text holds today [count]

**Population.** The 25 plans dated 2026-11-24 to 2026-11-28 with at least one task (split proposals left out): 177 tasks, 1,673,516 bytes. Task sections (each `### Task N:` heading to the next level 1–3 heading) are 645,337 bytes, 38.6% of the plan bytes. The rest is the header, Global Constraints, Review Focus, the trace and, above all, `### Context`. So the task cycle can move at most a small share of a plan.

**The cycle's own text.** Each `- [ ] **Step N:**` step was classed by its title:

| part | steps | bytes | what goes under this spec |
|---|---|---|---|
| short run or check steps (at most 120 bytes, e.g. "Run them and see them fail.", "Run the full check.") | 185 | 12,814 | all of it |
| long run or check steps (over 120 bytes) | 80 | 17,195 | only the wrapper, about 40 bytes each (3.2k); the rest is task-specific ("every existing test passes unedited, including …", "every test but the last fails") and moves to a Check line |
| commit steps | 169 | 29,370 | the "Step N:" wrapper, about 2k; up to about 10k if the `git add` lists and attribution templates of the older plans also go |
| the `- [ ] **Step N:**` prefix on content steps | — | 7,154 | about 3.3k, after two short labels (Tests, Build) take its place |
| `**Files:**` blocks | 501 lines | 40,548 | 3.6k with every annotation kept; 8.7k with annotations dropped (152 of the 501 lines carry prose beside the path; 15 Test lines repeat a path the Create line already names) |

- **Cycle and Files text that goes: 24.9k to 38.0k bytes**, 1.5% to 2.3% of plan bytes and 3.9% to 5.9% of task-section bytes.
- **Per task: 141 to 215 bytes, about 35 to 54 tokens.** Per plan (7.1 tasks on average): about 1.0k to 1.5k bytes, 250 to 380 tokens.

**How often a task departs from the cycle.** The step shapes were read by a classifier, then every task it called a departure was checked by hand; the figures are approximate. The classifier first read S27's tasks as departures because they put the commit inside a "Full check, then Commit" step; that was corrected.
- 128 of 177 tasks (72%) follow the cycle exactly: optional fixture, failing tests, optional red run, build, run, commit. 139 (79%) follow it with a preparation step before the tests (for example "Export the splitter").
- 34 tasks (19%) have no failing-test step. Read by hand, they are:
  - agent or skill text with no new test (S19's five tasks, two of S18's, one of S21's): about 8;
  - data or record edits (ledger back-fill, renumbering, record dispositions, closing S26): about 7;
  - evidence and investigation (a smoke run, a study question, the code-graph mechanism, the walk evidence): about 5;
  - runs the orchestrator drives (pane dump, answerer, judge, M5 briefs): about 8;
  - tests that are the deliverable (pins of the current text form, compatibility on real files, real-ledger agreement): about 4;
  - two that read as departures only by their wording: their "update the pins, see them fail" is the red step.
- Four tasks put steps in an odd order (a run between two builds), with no failing step missing.

**Who reads plan text.** Each subagent transcript was scanned for `### Task N:` headings inside its tool results, to see how many tasks entered its context:

| agent | spawns | 3 or more tasks seen | 1 or 2 tasks | none | turns per spawn |
|---|---|---|---|---|---|
| implementer | 270 | 64 (24%) | 175 (65%) | 31 (11%) | 73 |
| reviewer | 309 | 81 (26%) | 166 (54%) | 62 (20%) | 45 |
| planner | 50 | 31 (62%) | 7 | 12 | 130 |

A median implementer or reviewer sees one task: its brief, which the plugin's `task-brief` script cuts from the plan verbatim. About a quarter see most of the plan. Whole-file Read calls on a plan were not usable as a signal: nearly all of them sit inside REPL scripts, whose results enter the context only when returned.

## 2. The cycle, stated once

### 2.1 Where it lives

The cycle is what the implementer runs, so it belongs where the implementer reads it on every spawn. The cycle lives once, in .claude/agents/implementer.md, and a task states only what differs from it. (proposal)

- **implementer.md** (proposed). Its **Plan format.** paragraph says today "Follow the task's steps in order, run the plan's full check before the commit, make the one commit the task names" (184 characters). The cycle replaces that sentence.
- **CLAUDE.md** (the owner's first idea). It loads into every session and every spawn, the orchestrator and sessions with no step included, so its cost lands where the cycle is never run. Not proposed.
- **SKILL.md.** Only the orchestrator reads it; an implementer never does. Not proposed.
- **Global Constraints, once per plan.** Each plan would still carry the cycle, and the brief does not include Global Constraints. Not proposed.

planner.md says that tasks omit the cycle and how a task declares a departure; reviewer.md gets one check (2.3); saboteur.md changes only its **Plan format.** sentence.

**The plugin template.** /step section 4 uses superpowers:subagent-driven-development's prompt templates as the spawn prompt, and its implementer template says "Write tests (following TDD if task says to)". Once tasks stop saying so, that clause reads as leave to skip the red step. The cycle text in implementer.md says plainly that the cycle is the default whatever the template says, and /step section 4's override list names it.

### 2.2 The cycle text, drafted

The draft is 877 characters, about 700 more than the sentence it replaces: about 175 tokens on every implementer turn, counted against the saving in 6.1.

~~~text
**The task cycle.** A task with no `**Departs:**` line runs this cycle, and its text says only what differs: (1) write the tests its `**Tests:**` text describes, run them, see each new test fail, and put `red: <command> — <n> failing` in your report; (2) build what `**Build:**` says; (3) run those tests, then the plan's full check; (4) make the one commit `**Commit**` names. A new test that passes before the build is a finding to report, not a reason to skip (1). `**Departs:** tests only` (pins, characterisation, compatibility) writes tests that pass on today's code and reports `red: none — tests only`; `**Departs:** no test — <why>` (text, data, evidence) skips (1); `**Departs:** steps` follows the task's own `- [ ]` steps in order, as does any task of an older plan. The cycle is the default whatever the prompt template says (its "following TDD if task says to").
~~~

### 2.3 Departures

A task that departs from the cycle says so in one line, with one of three fixed forms. (proposal)

- tests only: tests that pass on today's code are the deliverable (pins of a text form, characterisation, compatibility on real files). About 4 of the 34.
- no test, with a reason: agent or skill text with no text test, data and record edits, evidence and investigation. About 20 of the 34.
- steps: the task keeps its own step list, because order matters or someone other than the implementer runs a step (orchestrator-run trials, verify-then-edit sequences, baselines). About 8 of the 34.

A fixture, including a fixture repository, is part of the Tests text, not a departure. A task that departs with no test still runs the full check and makes its one commit. The reviewer checks the red line: for every task with no departure line, a report with no red line naming at least one failing test is an important soft finding.

#### Rules
Group: the cycle is stated once, in implementer.md; a task that departs says so; the red run is recorded.

- **R1 Cycle in implementer** · stage: task · [call]
  - When: an implementer runs any task of a plan written after this change (§2.1)
  - Must: run the cycle as implementer.md states it, unless the task has a departure line (§2.1; owner 2026-11-26)
  - Never: read the plugin template's "if task says to" as leave to skip the red step (§2.1)
  - Says: "The cycle lives once, in .claude/agents/implementer.md, and a task states only what differs from it."
- **R2 Departure declared** · stage: plan · [call]
  - When: the planner writes any task that does not follow the cycle (§2.3)
  - Must: give that task one departure line in one of the three forms: tests only, no test with a reason, or steps (§2.3)
  - Says: "A task that departs from the cycle says so in one line, with one of three fixed forms."
- **R3 Red run recorded** · stage: review · [call]
  - When: a reviewer reviews any task with no departure line (§2.3)
  - Must: write an important soft finding when the implementer's report has no red line naming at least one failing test (§2.3)
  - Says: "The reviewer checks the red line: for every task with no departure line, a report with no red line naming at least one failing test is an important soft finding."

## 3. What a task keeps

What a task's tests check is the part the owner called the most valuable, so it stays in full; only the wrapper around it goes. A task keeps five things:

- **Files**, as one line: create, modify and test groups separated by semicolons, every path in backticks, a test path named once, annotations in parentheses beside their path (section 9, question 4). The line after an inline Files line starts with a bold label, so that no path is read from the lines after it. The Interfaces line comes next and is such a label.
- **Interfaces**, unchanged (Consumes, Produces). The prep note and the amend check read it (implementer.md **Note for the next task.**, reviewer.md **Amend.**).
- **Tests**: what each test checks, as today's "Write the failing tests" step says it, without the step wrapper and without "run them and see them fail".
- **Build**: what to write, with the excerpts, signatures and pinned values it needs.
- **Check**, only when the task expects more than "all pass" (for example "every existing test passes unedited, including transcript-rewrites.test.mjs"); and **Commit**: one `- [ ] **Commit**` line with the message.

S40 Task 2 in this form (the Tests text cut short here):

~~~markdown
### Task 2: Read a review file's passes

**Files:** create `.claude/tools/lib/review-passes.mjs`; test `.claude/tools/tests/review-passes.test.mjs`
**Interfaces:**
- Consumes: Task 1's `PASS_BLOCK`; `blockSections` semantics (a block runs to the next line starting `#`).
- Produces: `export const PASS_KEYS`; `export function readPasses(text) → { passes, problems }`. Task 3 consumes it.

**Tests:** in `review-passes.test.mjs`, each with an inline review text:
  - one pass … gives one pass with `n` 1, range `{ base: '00b6cd1', tip: '21acaf8' }`, verdict `approved` …;
  - …
**Build:** `.claude/tools/lib/review-passes.mjs`: a header comment naming reviewer.md **Pass lines.** as the form; pure, never throwing, lines split on `/\r?\n/`.
- [ ] **Commit** `S40 T2: readPasses reads a review file's passes and their fixed lines`
~~~

The Files block it replaces had four lines, with the test file named twice (Create and Test). The run and commit steps it replaces were "Run the tests and the full check." and "Commit. Message …".

#### Rules
Group: a task keeps what its tests check, what to build and its commit; files go on one line.

- **R4 Tests text kept** · stage: plan · [call]
  - When: the planner writes any task with no departure line, or a tests only departure (§3)
  - Must: state what each test checks, in full (§3; owner 2026-11-26)
  - Says: "What a task's tests check is the part the owner called the most valuable, so it stays in full; only the wrapper around it goes."
- **R5 One-line Files** · stage: plan · [call]
  - When: the planner writes any task of a new plan (§3)
  - Must: write its files as one Files line, every path in backticks, each path named once (§3; owner 2026-11-26)
  - Must: keep the one checkbox Commit line with the message (§3)
  - Says: "The line after an inline Files line starts with a bold label, so that no path is read from the lines after it."

## 4. Readers of plan text, and old plans

Every reader keeps reading the plans already written, and the new form needs one new validator rule and no parser change. Each reader, what it reads, and what happens:

| reader | reads | under the new form |
|---|---|---|
| `plan-rules.mjs` `checkPlan`, rule `task-files` | a line starting `**Files:**` in each task | holds: the inline line starts the same way |
| `checkPlan`, rule `task-commit` | a `- [ ]` line containing Commit | holds: the task keeps `- [ ] **Commit**` |
| new rule `task-cycle` (proposal) | each task of a plan whose item is not closed | a task needs a Tests line, a departure line or `- [ ] **Step` lines; every old task has the last, so old plans pass. It also checks a departure line's form, and that the line after an inline `**Files:**` line starts with `**`. planner.md's rule list and `planner-checks-text.test.mjs`'s `PLAN_IDS` gain the id |
| `plan-deferred.mjs` `planFiles` (deferred matching; the context pack's sibling `files:` line) | backtick paths from the `**Files:**` line to the next line starting `**` | unchanged: the inline line is read as today, and the next line, `**Interfaces:**`, ends it (R7). A parser that stopped after any inline line was considered and dropped: 8 old Files lines (plans of 2026-11-09 to 2026-11-11) are inline already, and for one of those plans (2026-11-11-fast-ticks-parallel-seeds) it would return 9 paths where `planFiles` returns 10 today, against R6 |
| SKILL.md section 4, the implementer model row (S39) | the orchestrator counts the task's paths, "Create, Modify and Test together; a path named twice counts once" | the count is the same on either form; the words become "create, modify and test together", and `step-model-routing-text.test.mjs` changes with them |
| SKILL.md 2.5 and **Lanes.** | a sibling plan's `**Files:**` paths, for economy and saboteur scope | holds |
| implementer.md **Note for the next task.**; planner.md **Deferred records.** and **Plan revision.** | shared `**Files:**` paths; "keeping `**Files:**`, `**Interfaces:**` and the commit step" | holds: the same labels, and a commit line still exists |
| the four agents' **Plan format.** sentences | describe `- [ ]` steps | rewritten: tasks with Files, Interfaces, Tests, Build and a Commit line, or their own steps; `step-read-ahead-text`, `rules-text` and `step-deferred-text` keep their anchors |
| `planTasks` readers: `plan-trace`, `resume-digest`, `ledger-derive` (the Superseded by line), `backlog-write`, `snapshot`, `routes.mjs` `taskPane`, `close-measures`, the plugin's `task-brief` | `### Task N:` headings only | unaffected |
| `task-commits.mjs` | the `T<n>` tag in the commit subject | unaffected: the message is still the plan's |
| `unit-changed.mjs`, `unit-pane.mjs` (the task pane's Changed and safe rows) | commit files from git and the ledger, not plan text | unaffected |
| `deferred-backfill.mjs`, `deferred-records.mjs` | an item's `plan:` path stem; the records' own grammar | unaffected: neither parses `**Files:**` |

Old plans stay as written; no plan is rewritten. The old fixtures (`validate-plan.test.mjs`, `plan-deferred.test.mjs`, `context-pack.test.mjs`, `fixtures/rules/plan-traced.md`) stay as compatibility tests, and each parser test gains a new-form case beside them.

#### Rules
Group: old plans read as before; the inline Files line adds no paths from the lines below it.

- **R6 Old plans read** · stage: always · [call]
  - When: any reader in the §4 table reads any plan written before this change (§4)
  - Must: return what it returns today for that plan (§4)
  - Never: rewrite an old plan to the new form (§4)
  - Says: "Every reader keeps reading the plans already written, and the new form needs one new validator rule and no parser change."
- **R7 Inline Files ends** · stage: plan · [call]
  - When: the planner writes any inline Files line in a new plan (§3; §4)
  - Must: start the next line with a bold label, the Interfaces line (§3; §4)
  - Never: change planFiles for the new form (§4)
  - Says: "The line after an inline Files line starts with a bold label, so that no path is read from the lines after it."

## 5. The human side

This step changes nothing a person sees, apart from a shorter fold. The S49 task pane already leads with the task's title and its state in plain words, and folds the brief's raw text under "The plan's text for this task", closed (readable-pane spec §6.2). Agent-shaped text, Files included, is one click away.

What the owner asked for, "the context of the tool, rather than the files", needs a sentence no plan holds today: what the task is for and what the tool does. That is S49's approach B, a "for people" line per task, which the owner left under study on 2026-11-27 (readable-pane spec §9). It is a later study, not part of S37: S34 changes one thing per step, and the line would be new planner and implementer text whose effect has to be read on its own (section 9, question 6).

#### Rules
Group: the page is not changed by this step.

- **R8 Pane unchanged** · stage: always · [call]
  - When: any step builds this spec (§5)
  - Never: change the backlog view's code or its text form (§5; owner 2026-11-27)
  - Says: "This step changes nothing a person sees, apart from a shorter fold."

## 6. Saving, risk and measurement

### 6.1 The saving: about zero

The saving in tokens and dollars is about zero, and may be slightly negative. Per step of 8 tasks, with about 10 implementer and 11 reviewer spawns and one planner (S49 had 9, 11 and 1):

- **Planner.** It writes 280 to 430 fewer output tokens per plan: 0.006 to 0.009 dollars at the Opus output price. They are also carried as cache reads through its later turns: 0.003 to 0.005. About 0.01 dollars.
- **Implementers.** Each spawn carries 83 to 126 fewer tokens (65% see one task, at 35 to 54 tokens; 24% see most of the plan, at 250 to 380) over about 60 turns. At Sonnet to Opus cache-read prices that is 0.005 to 0.015 dollars for 10 spawns.
- **Reviewers.** 87 to 132 fewer tokens per spawn over about 40 turns: 0.004 to 0.012 dollars for 11 spawns.
- **Gross: 0.02 to 0.04 dollars per step.**
- **What the change adds.** About 175 tokens of cycle text in implementer.md, carried on each of about 73 turns of 10 spawns: 0.013 to 0.026 dollars. About 50 tokens in reviewer.md (the red check) over 45 turns and 11 spawns: 0.0025 to 0.005. About 100 tokens in planner.md over 130 turns: 0.003. **Added: 0.018 to 0.034 dollars.**
- **Net: between about −0.015 and +0.02 dollars per step**, about 0.2% or less (gross 0.3% at most) of a median step's 12.60 dollars of tasks, planner and reviews (S35 study §7). In tokens it is the same. The cycle leaves the brief and enters the agent file, which comes out even for the median spawn (it sees one task) and wins only for the quarter that see most of the plan. S36 saved 0.6% to 2% of a step and was called small (S36 study §3); this is smaller.

So the case for S37 is not cost. It rests on the owner's other point: task text that holds only what differs is quicker to read and to write, and leaves planners less boilerplate to vary from plan to plan. This spec did not measure that.

### 6.2 Risk

- **Implementers skipping the red step.** Today the red step is written into 72% of tasks. Under the change it is a default in agent text, and the plugin template's "if task says to" invites skipping it. Mitigation: the cycle text overrides the template by name (2.1), and the report's red line becomes a direct count the reviewer checks (R3). Today nothing checks the red run: tests and code land in one commit, so a reviewer cannot see it.
- **Reviewers losing the step list.** The reviewer judges "the commit against the task's text" (reviewer.md **Plan format.**). The list of what each test checks stays (R4). The run and commit steps it loses say nothing a reviewer checks beyond the full check, which it runs itself, and a long run step's task-specific expectation moves to the Check line.
- **A confounder for S50.** S50 (planned) reads the first 10 tasks that run on Sonnet under S39's routing, by fix rounds and cost. Changing implementer text and the task form inside that window mixes two changes, against S34's one change per step (2026-11-26). See section 9, question 5.

### 6.3 Change under test, the direct counts, and reversal

A reopened S37 carries the change-under-test line in its Scope. **Change-under-test line** (S35 R4): "Change under test: the task cycle stated once in implementer.md instead of in each task, departures declared on one line, and one inline Files line (planner.md, implementer.md, reviewer.md, plan-rules)".

S35's marks cannot see this change: a step's cost must fall by about half to show after five steps (S35 study §5), and this is about 0.2% or less. It is judged by direct counts over the first five steps planned under it, against the 25 plans of section 1.2.

- task-section bytes per task, and the share of tasks with a departure line;
- red lines: of the tasks with no departure line, how many reports carry a red line naming a failing test;
- fix rounds whose fault is input and whose review cites the task text (a missing cycle step, a wrong departure form).

Reversal triggers. When one fires, the per-task step list returns in planner.md, with a dated ruling on S37.

1. Two or more of the first ten tasks with no departure line have no red line, or a red line naming no failing test.
2. A review finds that a new test passed before the build and the implementer did not report it.
3. Two fix rounds with fault input cite the task text's form, not its content.
4. Task-section bytes per task fall by less than 100 bytes at the median: the change then buys nothing, and the extra agent text costs a little.

#### Rules
Group: the change is judged by direct counts over five steps and reversed on fixed triggers.

- **R9 Change named** · stage: close-out · [call]
  - When: S37 is reopened and closes (§6.3)
  - Must: carry the change-under-test line of §6.3 in its item's Scope (§6.3; study: pipeline-measures)
  - Says: "A reopened S37 carries the change-under-test line in its Scope."
- **R10 Reversal on triggers** · stage: review · [call]
  - When: any of the four §6.3 triggers fires within the first five steps planned under this change (§6.3)
  - Must: restore the per-task step list in planner.md with a dated ruling on S37 (§6.3)
  - Says: "When one fires, the per-task step list returns in planner.md, with a dated ruling on S37."

## 7. Plan size

S37's own plan should be as small as the work allows: two tasks, in the old form, since the new form does not exist until the plan's own tasks build it. (proposal)

1. **Validator.** `task-cycle` in `plan-rules.mjs` (with its id in planner.md and `PLAN_IDS`); new-form cases beside the old fixtures for `checkPlan` and `planFiles`, and a pin of what `planFiles` returns today on the 8 old inline lines.
2. **Agent and skill text.** The cycle in implementer.md; the task form and departures in planner.md (**Plan format.**, **What validate-plan checks.**, **Plan revision.**); the red check in reviewer.md; the **Plan format.** sentences of reviewer.md and saboteur.md; SKILL.md section 4's routing words and the template override; the text pins that change with them.

The close-out count of plan bytes per task (6.3) needs no third task: it is a one-off script, like the counts here.

More widely, the number of tasks is a far larger lever than the text inside each. A median step's tasks cost 8.27 dollars in all (S35 study §7), about a dollar a task over a median of 8 tasks; how much of that dollar is the fixed cost of a spawn was not measured (proposal). The S35 study also found that steps with more tasks have dearer tasks (rank 0.36). One task fewer per step is worth about 25 to 50 times this change's gross saving (about 1 dollar against 0.02 to 0.04). Merging tasks has costs too (bigger diffs to review, coarser fix rounds), so it is a study, not part of S37 (section 9, question 7).

#### Rules
Group: S37's own plan is two tasks.

- **R11 Two tasks** · stage: plan · [call]
  - When: the planner plans S37 (§7)
  - Must: plan at most two tasks, written in the old form (§7)
  - Says: "S37's own plan should be as small as the work allows: two tasks, in the old form, since the new form does not exist until the plan's own tasks build it."

## 8. Testing

- **Parsers.** `validate-plan` accepts a new-form plan and every old fixture unchanged. `task-cycle` flags a task with no Tests line, no departure line and no step list, a departure line in none of the three forms, and an inline Files line whose next line does not start with `**`. `planFiles` reads an inline line followed by `**Interfaces:**` as that line's paths only, and returns today's result on the 8 old inline lines and on a bare Files block.
- **Real plans.** `validate-plan` on all 25 plans of section 1.2 gives the same findings before and after.
- **Text pins.** The cycle paragraph names the three departure forms, the red line and the template override; planner.md lists `task-cycle`; reviewer.md holds the red check; SKILL.md's routing row keeps every phrase `step-model-routing-text.test.mjs` needs but the capitalised group names.
- **Full check.** `node --test '.claude/tools/tests/*.test.mjs'` and `backlog-check.mjs --check`.

## 9. Open questions only the owner can answer

Each has a recommendation (proposal) and its cost if wrong.

1. **Build S37 at all?** The cost case is about zero (6.1); the reading case was not measured. Recommendation: leave S37 closed as a cost change; reopen it only if shorter task text is wanted for its own sake, as the two tasks of section 7, after question 5's wait. If wrong: either a cheap readability gain stays unbuilt, or two tasks of pipeline churn buy nothing.
2. **Where does the cycle live?** implementer.md, CLAUDE.md (your first idea) or SKILL.md. Recommendation: implementer.md (2.1). CLAUDE.md loads into every session, the orchestrator and non-step sessions included, and an implementer never reads SKILL.md. If wrong: the text is paid where it is not used, or not seen where it is.
3. **How does a task depart?** Recommendation: one departure line in three fixed forms (tests only; no test with a reason; steps), checked by `task-cycle`. If wrong: too few forms push real departures into "steps", and the plan grows back.
4. **Keep the Files annotations?** 152 of 501 Files lines carry prose beside the path (for example "only if it needs to pass the variable through"); dropping them saves about 5k more bytes over 25 plans. Recommendation: keep them, in parentheses on the inline line; they tell the implementer why a file is touched. If wrong: about 30 bytes a task more than needed.
5. **When, relative to S50?** S50 is judging S39's routing on the next 10 Sonnet tasks. Recommendation: build S37, if at all, only after S50 has read its tasks, so each change is read on its own (S34, 2026-11-26). If wrong: S50's verdict mixes two changes, or S37 waits a few steps longer.
6. **When to study the per-task "for people" line (S49 approach B)?** Recommendation: as its own study after S50, not inside S37; it is new writer text a person would read in the task pane, and the page already shows where the title is not enough. If wrong: the owner's "context of the tool" waits one more study.
7. **Study fewer tasks per plan?** The number of tasks is the larger lever (section 7). Recommendation: a study of whether merging tasks that edit the same files and test together keeps fix rounds and escaped findings level; not part of S37. If wrong: the planner's median of 8 tasks stays, at about a dollar a task.
