# M5 briefs: agent-world:S32 tasks 8 and 9 (agent-world:S48 Task 4, §10.1)

Each task has two briefs, Brief A and Brief B. Which is which is not stated here.

# Task 8

## Task 8 Brief A

### Task 8: Resume and print hygiene in /step

**Files:**
- Modify: `.claude/skills/step/SKILL.md` (line 5; a new paragraph after the History paragraph)
- Test: `.claude/tools/tests/step-orchestrator-text.test.mjs`

**Interfaces:**
- Consumes: the step-resume CLI (Task 7).
- Produces: text. Line 5 gains `Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/step-resume.mjs *)` (still one line). A new paragraph **Resume and printing.** after the History paragraph and before `## 1. Premise`, with no backticked `- <YYYY-MM-DD>` example: when a session picks up a step already in flight (a new session, after `/clear` or after a compaction), run `node ${CLAUDE_PROJECT_DIR}/.claude/tools/step-resume.mjs --ledger <ledger dir>` and act on its lines; never print into your context a memory file, a directory listing, a whole report or review, a diff, or a prompt template or skill section you have already read: keep such text in a script variable, fill a template inside the script, and return only a path, a count or the one line you need; read a report or review when a ruling, a concern or close-out needs it (agents keep their full context; this limits only what you print); side questions about measures go to another session.
T1 did: orchestratorMeasures takes entries by first, then last, in-window turn, and starts a session's growth at a predecessor an earlier entry counted (resumed probe: 102000 / 2000, both orders); commit 880333d
T1 found: the sort also moves the "turn left outside an earlier window" case, whose growth now spans the gap between the two windows (145000); the plan did not name that re-pin
T1 differs: entries tied on both turn keys keep the passed order, so the Interfaces' "does not depend on the order passed" does not hold for them; turns still carry serverTool and ownChars, advisor is a count
T1 open: Minor, ruling or Task 3 note: ties (probe: growth 110000 or null by order); compaction and items before an entry's window start are not flagged or subtracted after a counted predecessor, reached from Task 3 only if two files of one chain get different from values; whether resumed files repeat entries is unrecorded; carried: untested synthetic, owner text parts, compaction re-write cause, last-entry usage, ctxMin below ctxMax
T1 safe: pinned: resumed growth 20000 -> 21000, unattributed 16300 -> 17300; left-outside growth 120000 -> 145000, unattributed 20000 -> 45000; no real transcript read
T2 did: ledgerMeasures adds summaries (errors, safeErrors, tokens, stepTokens) and history (taskFixRounds, branchFixWaves, reportsLost, unreadable), zeros in the catch-all, old keys unchanged; commit 647945e
T2 found: agent-world:S25 task-7-review.md:70 holds two findings on one line, counted once by its first key; waves match SKILL.md's "branch fix wave <n>:" form; lost reports also accept branch, branch fix wave <n> (no text writes it) and plan rev <n> units beyond Task 5's T<n>; summary characters include the heading and joining newlines; stepTokens ends a cost table at the first non-table line (the plan's rule), unlike readLedger, so the two 2026-11-23 ledgers with prose between rows are undercounted
T2 differs: none
T2 open: none
T2 safe: no pinned value changed; step-measures text output unchanged (rendering is Task 3), its --json ledger object already carries the two new keys; the new keys hold only numbers and null
T3 did: a turn with usage.iterations now takes ctx and re-write figures from its last own message pass (tested, canary absent); agent-world:S25 baseline rerun (advisor ctx 107.3k-248.0k, orchestrator re-writes 0) with a cause for every gap and rev 3's reversal baselines; commit d059364
T3 found: advisor turns are [message, advisor_message, message] and the top level sums the message passes; the study's 5 advisor calls are the 5 advisor_message passes in the window (input sum 0.864M); the 16:27:48 advisor block never ran; a 15th return arrived as a user entry, not an attachment; the study's 135k is not reproduced even by its own table C rows (126.5k); a sixth advisor pass sits in a turn the window drops at --to
T3 differs: none
T3 open: returns miss a notification that arrives as a user entry and advisor calls count a block that never ran (both documented, plan input for a ruling); one bullet in s25-baseline.md is glued to the next
T3 safe: no pinned value changed; real transcripts read for key names and numbers only; no fixture edited; files are those plan rev 3 names
T4 did: Added the spawn-wait helper: pure waitLine/hasSummary lib plus a CLI that polls a marker, then reports DONE-word, LOST (no fresh summary) or WAITING with exit codes 0, 1, 3 and usage exit 2.
T4 found: nothing the plan did not say
T4 differs: none (--report is required too; waited seconds print with one decimal)
T4 open: none
T4 safe: none
T5 did: The implementer and reviewer now write the marker the spawn prompt names as their very last act, one line holding their status or verdict; /step names a unique marker per implementer and reviewer spawn, awaits spawn-wait in the same script as the Agent call, and acts on its line (exit 3 re-runs it, null or refusal one Poll, LOST a report lost History line and a fresh spawn).
T5 found: step-unit-text's implementer Summary slice and reviewer Checks and Summary check slices run to **Run safety.**, so both Marker paragraphs fall inside them; their pinned words and first examples still hold.
T5 differs: added the rule "never name a marker that already exists under <ledger>/.markers/; a taken name takes the next <try> or <w>" (re-spawns after LOST would otherwise reuse a name), and "unit branch for a branch spawn" on the LOST History line.
T5 open: none
T5 safe: none; no pinned value changed; text and one new test file only
T6 did: A reviewer now files a found: line naming a gap in the task's own deliverable as a finding at the gap's severity (unless the plan defers it by name). On the whole range it reads every task-<N>-review.md summary, judges each found:/open: line resolved, deferred or a finding, writes branch-review.md with a branch-wide Summary and returns the full eight-field contract. /step passes the implementer's Summary to the task reviewer, and the branch-review spawn names the ledger directory and the full contract. Spec §5.3 and §5.5 record both rules.
T6 found: step-unit-text's Checks and Summary check slices run to **Run safety.**, so the new Branch review paragraph falls inside them. It carries no backticked finding example or fence, so their first examples hold.
T6 differs: the section 5 branch-review spawn also names the marker <ledger>/.markers/rev-branch-0.done (next free <w>) and **Spawn and wait.**, per Task 5's marker ruling; the Task 6 brief does not list it.
T6 open: none
T6 safe: none; no pinned value changed; text and one new test file only
T7 did: Added a pure resume digest lib and a step-resume.mjs CLI that turn a ledger into at most 30 short lines: plan and complete/superseded tasks, the next task with tries and last attempt (or branch review / close-out), markers of unfinished tasks, last three History lines, and open: values of complete tasks' reviews.
T7 found: Reviews carry the reviewed open: in their Summary block, so readSummary gives it; marker names carry the task as -T<n>-, which is how unfinished-task markers are picked; Attempts rows are written after each review, so row count is completed tries.
T7 differs: none beyond "next: unknown" when the plan names no tasks (the brief is silent)
T7 open: branch markers are not listed, so an in-flight branch review or fix wave is not visible in the digest (brief-mandated)
T7 safe: none; no pinned value changed; three new files (lib, CLI, test), no existing file edited

- [ ] **Step 1: Write the failing tests**, appended to `step-orchestrator-text.test.mjs`: line 5 contains the step-resume entry; the **Resume and printing.** paragraph lies after the History paragraph's example and before `## 1. Premise`, and contains `step-resume.mjs`, `--ledger`, `memory file`, `directory listing`, `diff`, `template`, `path` and `ruling`; every flag it names appears in `step-resume.mjs`' usage.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/step-orchestrator-text.test.mjs` and see the new tests fail.
- [ ] **Step 3: Edit** `SKILL.md` as Interfaces says.
- [ ] **Step 4: Run** the full check (`step-history-text.test.mjs` included); all pass.
- [ ] **Step 5: Commit** with message `feat(step): resume digest and print hygiene (S32)`.

## Task 8 Brief B

### Task 8: Resume and print hygiene in /step

**Files:**
- Modify: `.claude/skills/step/SKILL.md` (line 5; a new paragraph after the History paragraph)
- Test: `.claude/tools/tests/step-orchestrator-text.test.mjs`

**Interfaces:**
- Consumes: the step-resume CLI (Task 7).
- Produces: text. Line 5 gains `Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/step-resume.mjs *)` (still one line). A new paragraph **Resume and printing.** after the History paragraph and before `## 1. Premise`, with no backticked `- <YYYY-MM-DD>` example: when a session picks up a step already in flight (a new session, after `/clear` or after a compaction), run `node ${CLAUDE_PROJECT_DIR}/.claude/tools/step-resume.mjs --ledger <ledger dir>` and act on its lines; never print into your context a memory file, a directory listing, a whole report or review, a diff, or a prompt template or skill section you have already read: keep such text in a script variable, fill a template inside the script, and return only a path, a count or the one line you need; read a report or review when a ruling, a concern or close-out needs it (agents keep their full context; this limits only what you print); side questions about measures go to another session.

- [ ] **Step 1: Write the failing tests**, appended to `step-orchestrator-text.test.mjs`: line 5 contains the step-resume entry; the **Resume and printing.** paragraph lies after the History paragraph's example and before `## 1. Premise`, and contains `step-resume.mjs`, `--ledger`, `memory file`, `directory listing`, `diff`, `template`, `path` and `ruling`; every flag it names appears in `step-resume.mjs`' usage.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/step-orchestrator-text.test.mjs` and see the new tests fail.
- [ ] **Step 3: Edit** `SKILL.md` as Interfaces says.
- [ ] **Step 4: Run** the full check (`step-history-text.test.mjs` included); all pass.
- [ ] **Step 5: Commit** with message `feat(step): resume digest and print hygiene (S32)`.

# Task 9

## Task 9 Brief A

### Task 9: The section 8 question, and the spec's measures text

**Files:**
- Modify: `.claude/skills/step/SKILL.md` (section 8)
- Modify: `docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md` (header line 3, §10.1, §10.3)
- Modify: `.claude/tools/tests/step-measures-text.test.mjs`

**Interfaces:**
- Consumes: the owner's decision on the item; Task 3's output lines.
- Produces: section 8's question becomes "could you follow this step from the backlog view as it is now (its ledger page, summaries and rungs)?", followed by: section 8 runs after the merge, so record the answer on `main`: set the `- owner:` line under the ledger's `## Measures` block and add the answer to this step's `## Evidence` line on the item, then run `backlog-check.mjs --root <repo root>` (write mode) and commit the ledger, the item and `.claude/backlog.md` together on `main` with the message `backlog(<id>): owner answer` (agent-world:S23-D2). The spec as Context "Spec text this step changes" says for §10.1, §10.3 and line 3.

- [ ] **Step 1: Update the failing test** in `step-measures-text.test.mjs`: the last test slices from `skill.indexOf('## 8. Report')` (asserting it is found; agent-world:S23-D18), asserts the new question, that the section no longer contains `unit pane`, and that it contains `main`, `- owner:`, `## Evidence` and `backlog-check.mjs`; a new test asserts the spec contains the new question and not "could you follow this step from its unit pane", that §10.1 (from `### 10.1` to `### 10.2`) names `wait-only turns` and `orchestrator`, and that §10.3 names `orchestrator`.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/step-measures-text.test.mjs` and see it fail.
- [ ] **Step 3: Edit** section 8 and the spec as Interfaces says. Do not edit §7.2 (agent-world:S31's).
- [ ] **Step 4: Run** the full check; all pass.
- [ ] **Step 5: Commit** with message `docs(step): section 8 asks about the view as built; spec measures text (S32)`.

## Task 9 Brief B

### Task 9: The section 8 question, and the spec's measures text

**Files:**
- Modify: `.claude/skills/step/SKILL.md` (section 8)
- Modify: `docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md` (header line 3, §10.1, §10.3)
- Modify: `.claude/tools/tests/step-measures-text.test.mjs`

**Interfaces:**
- Consumes: the owner's decision on the item; Task 3's output lines.
- Produces: section 8's question becomes "could you follow this step from the backlog view as it is now (its ledger page, summaries and rungs)?", followed by: section 8 runs after the merge, so record the answer on `main`: set the `- owner:` line under the ledger's `## Measures` block and add the answer to this step's `## Evidence` line on the item, then run `backlog-check.mjs --root <repo root>` (write mode) and commit the ledger, the item and `.claude/backlog.md` together on `main` with the message `backlog(<id>): owner answer` (agent-world:S23-D2). The spec as Context "Spec text this step changes" says for §10.1, §10.3 and line 3.
T1 did: orchestratorMeasures takes entries by first, then last, in-window turn, and starts a session's growth at a predecessor an earlier entry counted (resumed probe: 102000 / 2000, both orders); commit 880333d
T1 found: the sort also moves the "turn left outside an earlier window" case, whose growth now spans the gap between the two windows (145000); the plan did not name that re-pin
T1 differs: entries tied on both turn keys keep the passed order, so the Interfaces' "does not depend on the order passed" does not hold for them; turns still carry serverTool and ownChars, advisor is a count
T1 open: Minor, ruling or Task 3 note: ties (probe: growth 110000 or null by order); compaction and items before an entry's window start are not flagged or subtracted after a counted predecessor, reached from Task 3 only if two files of one chain get different from values; whether resumed files repeat entries is unrecorded; carried: untested synthetic, owner text parts, compaction re-write cause, last-entry usage, ctxMin below ctxMax
T1 safe: pinned: resumed growth 20000 -> 21000, unattributed 16300 -> 17300; left-outside growth 120000 -> 145000, unattributed 20000 -> 45000; no real transcript read
T2 did: ledgerMeasures adds summaries (errors, safeErrors, tokens, stepTokens) and history (taskFixRounds, branchFixWaves, reportsLost, unreadable), zeros in the catch-all, old keys unchanged; commit 647945e
T2 found: agent-world:S25 task-7-review.md:70 holds two findings on one line, counted once by its first key; waves match SKILL.md's "branch fix wave <n>:" form; lost reports also accept branch, branch fix wave <n> (no text writes it) and plan rev <n> units beyond Task 5's T<n>; summary characters include the heading and joining newlines; stepTokens ends a cost table at the first non-table line (the plan's rule), unlike readLedger, so the two 2026-11-23 ledgers with prose between rows are undercounted
T2 differs: none
T2 open: none
T2 safe: no pinned value changed; step-measures text output unchanged (rendering is Task 3), its --json ledger object already carries the two new keys; the new keys hold only numbers and null
T3 did: a turn with usage.iterations now takes ctx and re-write figures from its last own message pass (tested, canary absent); agent-world:S25 baseline rerun (advisor ctx 107.3k-248.0k, orchestrator re-writes 0) with a cause for every gap and rev 3's reversal baselines; commit d059364
T3 found: advisor turns are [message, advisor_message, message] and the top level sums the message passes; the study's 5 advisor calls are the 5 advisor_message passes in the window (input sum 0.864M); the 16:27:48 advisor block never ran; a 15th return arrived as a user entry, not an attachment; the study's 135k is not reproduced even by its own table C rows (126.5k); a sixth advisor pass sits in a turn the window drops at --to
T3 differs: none
T3 open: returns miss a notification that arrives as a user entry and advisor calls count a block that never ran (both documented, plan input for a ruling); one bullet in s25-baseline.md is glued to the next
T3 safe: no pinned value changed; real transcripts read for key names and numbers only; no fixture edited; files are those plan rev 3 names
T4 did: Added the spawn-wait helper: pure waitLine/hasSummary lib plus a CLI that polls a marker, then reports DONE-word, LOST (no fresh summary) or WAITING with exit codes 0, 1, 3 and usage exit 2.
T4 found: nothing the plan did not say
T4 differs: none (--report is required too; waited seconds print with one decimal)
T4 open: none
T4 safe: none
T5 did: The implementer and reviewer now write the marker the spawn prompt names as their very last act, one line holding their status or verdict; /step names a unique marker per implementer and reviewer spawn, awaits spawn-wait in the same script as the Agent call, and acts on its line (exit 3 re-runs it, null or refusal one Poll, LOST a report lost History line and a fresh spawn).
T5 found: step-unit-text's implementer Summary slice and reviewer Checks and Summary check slices run to **Run safety.**, so both Marker paragraphs fall inside them; their pinned words and first examples still hold.
T5 differs: added the rule "never name a marker that already exists under <ledger>/.markers/; a taken name takes the next <try> or <w>" (re-spawns after LOST would otherwise reuse a name), and "unit branch for a branch spawn" on the LOST History line.
T5 open: none
T5 safe: none; no pinned value changed; text and one new test file only
T6 did: A reviewer now files a found: line naming a gap in the task's own deliverable as a finding at the gap's severity (unless the plan defers it by name). On the whole range it reads every task-<N>-review.md summary, judges each found:/open: line resolved, deferred or a finding, writes branch-review.md with a branch-wide Summary and returns the full eight-field contract. /step passes the implementer's Summary to the task reviewer, and the branch-review spawn names the ledger directory and the full contract. Spec §5.3 and §5.5 record both rules.
T6 found: step-unit-text's Checks and Summary check slices run to **Run safety.**, so the new Branch review paragraph falls inside them. It carries no backticked finding example or fence, so their first examples hold.
T6 differs: the section 5 branch-review spawn also names the marker <ledger>/.markers/rev-branch-0.done (next free <w>) and **Spawn and wait.**, per Task 5's marker ruling; the Task 6 brief does not list it.
T6 open: none
T6 safe: none; no pinned value changed; text and one new test file only
T7 did: Added a pure resume digest lib and a step-resume.mjs CLI that turn a ledger into at most 30 short lines: plan and complete/superseded tasks, the next task with tries and last attempt (or branch review / close-out), markers of unfinished tasks, last three History lines, and open: values of complete tasks' reviews.
T7 found: Reviews carry the reviewed open: in their Summary block, so readSummary gives it; marker names carry the task as -T<n>-, which is how unfinished-task markers are picked; Attempts rows are written after each review, so row count is completed tries.
T7 differs: none beyond "next: unknown" when the plan names no tasks (the brief is silent)
T7 open: branch markers are not listed, so an in-flight branch review or fix wave is not visible in the digest (brief-mandated)
T7 safe: none; no pinned value changed; three new files (lib, CLI, test), no existing file edited
T8 did: /step now has a Resume and printing paragraph: a resuming session runs step-resume.mjs --ledger and acts on its lines, lists <ledger>/.markers/ (names only) at next: branch review or close-out before re-spawning a branch review or fix wave, and prints no memory file, listing, whole report, diff or already-read template, returning only a path, count or one line; line 5 allows step-resume.
T8 found: the existing History test's slice ends at ## 1. Premise, so it now also spans the new paragraph; harmless. Digest next-line wording matches resume-digest.mjs.
T8 differs: added the markers-directory instruction beyond the brief text (resolves Task 7's open gap).
T8 open: none
T8 safe: none; no pinned value changed; text and tests only

- [ ] **Step 1: Update the failing test** in `step-measures-text.test.mjs`: the last test slices from `skill.indexOf('## 8. Report')` (asserting it is found; agent-world:S23-D18), asserts the new question, that the section no longer contains `unit pane`, and that it contains `main`, `- owner:`, `## Evidence` and `backlog-check.mjs`; a new test asserts the spec contains the new question and not "could you follow this step from its unit pane", that §10.1 (from `### 10.1` to `### 10.2`) names `wait-only turns` and `orchestrator`, and that §10.3 names `orchestrator`.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/step-measures-text.test.mjs` and see it fail.
- [ ] **Step 3: Edit** section 8 and the spec as Interfaces says. Do not edit §7.2 (agent-world:S31's).
- [ ] **Step 4: Run** the full check; all pass.
- [ ] **Step 5: Commit** with message `docs(step): section 8 asks about the view as built; spec measures text (S32)`.
