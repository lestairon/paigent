# Re-run answers, reference (full records)

Step agent-world:S32, orchestrator cost and review gaps. Range 5b7d5a8..2ffe80b (plan commit 5b7d5a8, task commits through 2ffe80b, with plan revisions c001116, 27340ba and 100add3), plus the branch fix wave 507e4a2 and 9d0898f and the close-out cdfc3f1, merged to main as 9f1c53c. Sources: the ledger `.superpowers/sdd/2026-11-25-orchestrator-cost-and-review-gaps/` (written "ledger/" below), the item `.claude/backlog/items/S32-orchestrator-cost-and-review-gaps.md` ("item"), the plan `docs/superpowers/plans/2026-11-25-orchestrator-cost-and-review-gaps.md` ("plan"), the spec `docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md` ("spec"; "spec at cdfc3f1" where the text has changed since), and `git log --numstat 5b7d5a8^..cdfc3f1` ("git"; cdfc3f1 is the agent-world:S32 branch tip, 9f1c53c's second parent).

Written before any pane of agent-world:S32 was dumped; no ## Summary block is a source.

Each answer ends with **Key facts**, the points an overview-based answer is judged on, each with the file it comes from.

## 1. What agent-world:S32 changes; world code or pipeline only

agent-world:S32 measures the orchestrator and closes review gaps in the pipeline: `step-measures` now reads the orchestrator's own session transcript (wait-only turns, returns, printed tokens, advisor calls with their context, context at start and close, unattributed growth), prints actions per turn by agent type, and counts summary errors, summary cost and History events; a `spawn-wait` helper and agent-written marker files let `/step` spawn an agent and wait for it in one script, for both report shapes (a report inside the notification, or a hand-back message plus a notification); a task review's `found:` gap in its own deliverable becomes a finding, and the branch review reads every task's reviewed `found:` and `open:` lines and returns the full reviewer contract (`full_check`, `fault`, `summary`); a `step-resume` digest and print hygiene limit what a resuming orchestrator prints; and the section 8 owner question stops naming a unit pane that was not built. It is pipeline only: new and changed files under `.claude/tools/`, `.claude/agents/implementer.md` and `reviewer.md`, `.claude/skills/step/SKILL.md`, the spec and the ledger; no world code, no cargo.

Key facts:
- the six parts: orchestrator measures (D1), spawn-and-wait (D2), found gaps as findings and the branch review judging found:/open: (D3), the branch-review contract (D4), resume digest and print hygiene (D5), the section 8 wording (plan **Goal**; item `## Scope`; plan Context "Where each scope line lands");
- new modules `lib/orchestrator-measures.mjs`, `lib/spawn-wait.mjs`, `lib/resume-digest.mjs`, CLIs `spawn-wait.mjs`, `step-resume.mjs`, `step-measures.mjs` extended (plan **Architecture**; git daa7600, eee4bf2, acf0cc1, 5f2a796);
- pipeline only: "No world code, no cargo" (plan Global Constraints); git shows only `.claude/`, `docs/` and ledger paths in the range.

## 2. Why one plan, not a split

The planner ruled "Plan whole, no split": D1 to D5 and the wording fix all edit `.claude/skills/step/SKILL.md` and the agent files, none touches economy code, none must merge before another can start, and the whole is 9 tasks, so the split rule's "same files" clause keeps them together. Cost if wrong: one longer branch review. The item's Decisions confirm the plan's dated planner rulings stand and that no entry was OPEN.

Key facts:
- the parts share SKILL.md and the agent files; none touches economy code; none must merge first; 9 tasks (plan Owner decisions, "Plan whole, no split");
- the split rule's "same files" clause keeps them together; cost if wrong one longer branch review (plan Owner decisions);
- the rulings stand, none OPEN (item `## Decisions`, the 2026-11-25 ruling on the plan's dated planner rulings).

## 3. What the orchestrator measures record, and where they go

`step-measures.mjs` gains a `- orchestrator:` line after the per-agent-type lines: sessions, turns, wait-only turns with the tokens they re-read, returns with their tokens, printed tokens, advisor calls with their context range, context at start and close, unattributed growth (with thinking beside it) and re-writes; `- orchestrator: not recorded (no session transcript)` when there is none. It reads `<transcripts>/<session>.jsonl`, the sibling of the subagent directory, and with `--match` clips each session to the step window (from the first turn whose REPL code names the worktree path). The evidence line gives actions per turn per agent type (agent-world:S23-D1) and ends `orchestrator <w> wait-only of <t> turns`. Two more lines follow `- concerns:`: `- summaries:` (summary errors, safe errors, summary tokens as a share of step tokens) and `- history:` (task fix rounds, branch fix waves, reports lost). The measures are descriptive: the tool prints numbers, never transcript text, and a person reads the reversal triggers from the `## Measures` block. The orchestrator writes them as before, at close-out, into `progress.md`'s `## Measures` block and the item's evidence line; agent-world:S32's own block reads 81 turns, 21 wait-only, 28 returns.

Key facts:
- the `- orchestrator:` line's fields, its "not recorded" form, and the evidence line with per-type actions/turn and "orchestrator <w> wait-only of <t> turns" (plan Task 3 Interfaces; git 5f2a796);
- definitions: a wait-only turn has no non-blank text and no server tool, and its tool uses are none, `Poll`, or a REPL running `spawn-wait.mjs` without `Agent`; returns are deduped by task id; tokens are chars / 3.6 (plan Context "Orchestrator measures");
- `- summaries:` and `- history:` lines from Task 2's new `ledgerMeasures` keys (plan Tasks 2 and 3; git 647945e);
- descriptive, numbers only, no thresholds; agent-world:S32's own Measures block 1 session, 81 turns, 21 wait-only, returns 28 (plan Owner decisions "New measures are descriptive"; spec §10.1; ledger/progress.md `## Measures`).

## 4. Token estimates from characters: chars / 3.6

Every token figure the new measures estimate from characters is the character count divided by 3.6, rounded: returns (notification prompt chars), printed tokens (tool_result text of REPL and Poll calls), advisor result tokens, own tokens, owner tokens, and the summary tokens of Task 2 (characters of every `## Summary` block / 3.6). The plan's reason is "as the returns study does", so the figures compare with the study's on the same basis. The Task 1 reviewer judged it a planned value, not an unplanned pin, because the plan names it.

Key facts:
- "Token estimates from characters use chars / 3.6, rounded, as the returns study does" (plan Global Constraints);
- applied to returns, printed, advisor results, own and owner tokens (plan Context "Orchestrator measures") and to summary tokens (plan Task 2 Step 1);
- "3.6 is named by the plan", so pinned_values_unplanned none (ledger/task-1-review.md, first review).

## 5. Task 1, and its two fix rounds

Task 1 created `lib/orchestrator-measures.mjs` (`parseSession`, `stepStart`, `orchestratorMeasures`; pure, never throws, code read only to classify a wait), a fixture `fixtures/orchestrator/sess-o.jsonl` and its tests (daa7600). Fix round 1: the first review (changes requested, fault input) found that over several disjoint sessions the module took context start and close from the earliest and latest turn of all, so growth and unattributed went wrong (a probe gave unattributed -90000); the plan defined the measures over one session and window only. Plan rev 1 (c001116) ruled per-session windows, summed; the fix 2fdd7ae built it. Fix round 2: the re-review found a resumed chain charged the later session for items before its first new turn while the jump between sessions sat in no growth (probe: unattributed -98000, and order-dependent results), and that the reported open line was incomplete. Plan rev 2 (27340ba) ruled that a later session's growth starts at the predecessor an earlier session counted, with entries ordered by the lib; fix 880333d built it, and round 3 approved with three minors. Each ruling is on the item.

Key facts:
- Task 1's three files and functions (plan Task 1; git daa7600);
- round 1: negative growth over disjoint sessions, fault input, plan gap; plan rev 1, per-session windows summed (ledger/task-1-review.md first review; git c001116, 2fdd7ae; item `## Decisions`);
- round 2: resumed-chain growth dropped the jump between sessions (probe -98000); plan rev 2, growth starts at the counted predecessor, entries ordered by the lib (ledger/task-1-review.md round 2; git 27340ba, 880333d; item `## Decisions`);
- approved after 2 fix rounds, 3 minors (ledger/progress.md Task 1 line and `## Attempts`; ledger/task-1-review.md round 3).

## 6. (OWNER) Owner decisions and the question still open

The owner decided, on following a step from its unit pane: "my yes was it was readable, not that it was fully implemented, so yes, the question wording needs fixing". So section 8's question became "could you follow this step from the backlog view as it is now (its ledger page, summaries and rungs)?". The orchestrator's rulings are on the item: per-session windows summed, growth from the counted predecessor, a multi-pass turn's context from its last own pass, the turns-per-return trigger compared whole step with whole step against agent-world:S25's baseline, and spawn-wait's `--since` on a re-run and a resume. The plan's dated planner rulings stand, and none was OPEN. Still the owner's: the yes or no to that section 8 question, which spec §10.1 reserves ("the owner's yes or no, asked in the `/step` report"). agent-world:S32's Measures block reads `owner: not asked`, and the item's Evidence has no owner answer. The planner's recommendation, in its ruling "The section 8 question", is about wording and recording, not about the answer. It rewords the question as the owner asked, records the answer after the merge on `main` in one commit with its evidence line (agent-world:S23-D2), and lets agent-world:S31 restore the pane's name once it builds the pane. The question's wording was later changed again (agent-world:S32-D20, taken by agent-world:S45), and the current spec reads differently.

Key facts:
- the owner's decision on the question wording (item `## Decisions`, 2026-11-25 owner);
- the new question text (spec at cdfc3f1 §10.1; plan Task 9 Interfaces; git 2ffe80b);
- still open: the owner's yes or no, reserved by spec §10.1; `- owner: not asked` (ledger/progress.md `## Measures`; item `## Evidence` has no answer);
- the planner's ruling: reword per the owner, answer recorded on `main` after the merge (plan Owner decisions "The section 8 question"; plan Task 9).

## 7. (OWNER) What failed, what the branch fix wave changed, and why

During the tasks, Task 1 needed two fix rounds (question 5). Task 3 needed one, with fault unit: `s25-baseline.md` left three gaps against the study (returns 14 against 15, advisor calls 6 against 5, unattributed 115.4k against about 135k) with no cause, though Step 6 asks for one. The review also confirmed that advisor turns read about twice their real context (summed passes, up to 494.9k against 248.0k). Plan rev 3 (100add3) ruled that a multi-pass turn takes its context from its last own pass and that the turns-per-return trigger compares whole step with whole step. The fix d059364 explained every gap. The branch review then asked for changes, with fault input. Important: a spawn-wait call's `--since` had a source only on the first call. A re-run after exit 3, or a resuming session that finds a marker, would pass a later time. A report written before that time reads `LOST`, which writes a false `report lost` History line, pays a re-spawn (about 100k tokens) and fires the D2 reversal trigger. Minors: no `.nothrow()`, no action for exit 2, no word on which `--report` a branch fix wave passes, and the unstated A1 and A4 assumptions. Branch fix wave 1 has two parts. Part 1 (opus, 507e4a2): an exit-3 re-run keeps the same `--since`; on resume, `--since` is the mtime of the newest earlier marker of the same stem, or 0; `.nothrow()` and the Agent result kept in a variable; exit 2 means fix the call and run it again; the fix-wave `--report` is the lowest-numbered named task's report; one sentence names A4 and A1. Part 2 (sonnet, 9d0898f): the `rev-branch` re-review's `--report`, and `stat -c %Y` times 1000 for the marker mtime, with `Bash(stat -c %Y *)` on line 5. The Attempts rows are T5 and T8, try 2, kind fix, fault input.

Key facts:
- T3 fix round: unexplained agent-world:S25 gaps and inflated advisor context; plan rev 3 (ledger/task-3-review.md; ledger/progress.md `## History`; git 100add3, d059364; item `## Decisions`);
- branch review changes_requested, fault input: `--since` without a source on a re-run or resume, leading to a false LOST, a re-spawn and the D2 trigger; minors on `.nothrow()`, exit 2, the fix-wave `--report`, A1/A4 (ledger/branch-review.md `## Findings`);
- fix wave part 1 (507e4a2) and part 2 (9d0898f), in SKILL.md and step-orchestrator-text.test.mjs (ledger/task-5-report.md and ledger/task-8-report.md fix reports; git 507e4a2, 9d0898f);
- the `--since` ruling (item `## Decisions`, branch fix wave 1); T5 and T8 try 2, fix, input (ledger/progress.md `## Attempts`; History "branch fix wave 1").

## 8. (OWNER) Deferred, left as minor, or open after the merge

Close-out recorded 24 deferred records, agent-world:S32-D1 to agent-world:S32-D24. D1 to D21 come from the carried minors in `progress.md`, and D22 to D24 from the branch review and its re-review. At the merge, D14, D17 and D24 were dismissed and the other 21 were open. As the item holds them now:
- open (9): D1 to D4 (orchestrator-measures: untested definition clauses, extra turn keys, ties keeping the passed order, a compaction after a counted predecessor), D7 (returns miss a notification that arrives as a user entry, and an advisor block that never ran still counts; waiting for an orchestrator ruling), D10 and D11 (spawn-wait: a reused marker name, an empty first word), D13 (a copied `fill` in a test), D18 (no `-T1-`/`-T10-` test; `parseArgs`);
- taken by later steps (10): D5 and D6 by agent-world:S43, D8 by agent-world:S27, D15 and D16 by agent-world:S28, D12, D19, D20, D22 and D23 by agent-world:S45;
- dismissed (5): D9, D14 (the branch review answered it: commit `.markers/`), D17 (ruled in Task 8), D21 (fixed by agent-world:S31 and agent-world:S44's 0691181), D24 (done at close-out: the comparator is 0.71).

The owner's section 8 answer is still open (question 6).

Key facts:
- 24 records, from the carried minors and the branch review (item `## Deferred`; ledger/progress.md "Carried minors"; ledger/branch-review.md minors and re-review minors);
- 9 open: D1-D4, D7, D10, D11, D13, D18 (item `## Deferred` states);
- taken: D5, D6 (agent-world:S43), D8 (agent-world:S27), D15, D16 (agent-world:S28), D12, D19, D20, D22, D23 (agent-world:S45); dismissed: D9, D14, D17, D21, D24 (item `## Deferred`);
- the open owner answer (ledger/progress.md `- owner: not asked`).

## 9. How the build and the fix wave were checked

The full check before each commit has three parts: `node --test '.claude/tools/tests/*.test.mjs'` (all pass), `backlog-check.mjs --check --root <worktree>` (exit 0, "backlog: 36 items, no contradictions") and `preflight.mjs --root <worktree>` (exit 0, "configuration matches the repo"). Each reviewer reran it. The test count grew with the tasks: 696 at the first Task 1 review, 701 and 704 at its re-reviews, 715 at Task 3's review, 717 at its re-review, 757 after Task 8, and 758 at Task 9's review and at the branch review. Fix wave part 1 reports 765 pass, 0 fail (step-orchestrator-text RED 13 pass, 6 fail, then GREEN 19 pass). Part 2 reports 767 pass, 0 fail (RED 19 pass, 2 fail, then green). Reviewers also ran probes. Task 1's reviewers imported the module with `node --input-type=module -e` (the -90000 and -98000 cases), and Task 3's re-review reran the agent-world:S25 command and got the same orchestrator line. The fix-wave re-review (2ffe80b..9d0898f) walked four flows: the first spawn, a re-run after exit 3, a resume (rev-T, impl-branch, rev-branch) and a re-review. Each has a `--since` no newer than the earlier spawn's own report. It also checked that spawn-wait accepts only whole digits and compares the report's mtimeMs with `--since`. It ran the full check (EXIT=0) and found two new minors (D22, D23).

Key facts:
- three-part full check, each reviewer reran it (plan Global Constraints; ledger/task-<n>-review.md "full check: EXIT=0");
- test counts: 696 → 704 (T1), 715 → 717 (T3), 757 (T8), 758 (T9 and branch review), 765 and 767 (fix wave) (ledger/task-1-review.md, task-3-review.md, task-8-report.md, task-9-review.md, branch-review.md, task-5-report.md fix reports);
- probes: the module imported in-process for growth cases; the agent-world:S25 command rerun (ledger/task-1-review.md "Checks run"; ledger/task-3-review.md re-review);
- the fix wave was verified by walking four `--since` flows and checking the mtime comparison, then the full check; two new minors (ledger/branch-review.md "Re-review of branch fix wave 1").

## 10. How it is measured whether the changes work, and when

The measures are descriptive, with no thresholds (§10.1). The item names three reversal triggers, and a person reads them after the next two steps. Each step's `## Measures` block is set against `s25-baseline.md`:
- D2, "wait-only turns do not fall": the `- orchestrator:` line's wait-only turns per return (agent-world:S25 baseline 10 of 14 = 0.71 on this tool's definition, not the study's "about 14 of 15"), and turns per return against agent-world:S25's whole-step 4.93 (not the study's 2.0 and 2.5, which are for a task-loop sub-window);
- D3, "task fix rounds rise with no fall in branch fix waves": the `- history:` line against agent-world:S25's 2 task fix rounds and 1 branch fix wave, beside the `- attempts:` line's fix kind (agent-world:S25: fix 4);
- D2, "a report is lost": `reports lost` above 0 in either step (agent-world:S25: 0).

agent-world:S32's own block reads 81 turns, 21 wait-only and 28 returns, with 3 task fix rounds, 1 branch fix wave and 0 reports lost. The owner's section 8 yes or no is the other measure. It is recorded on `main` after the merge, and has not been asked yet.

Key facts:
- the three reversal triggers, read after two steps from each Measures block against `s25-baseline.md` (item `## Scope` "Reverse a change when"; plan Review Focus "Reversal triggers");
- the baselines: 4.93 turns per return, 0.71 wait-only per return, 2 task fix rounds, 1 branch fix wave, fix 4, 0 reports lost (ledger/s25-baseline.md "Reversal baselines"; item `## Evidence`);
- whole step against whole step, 0.71 as the comparator (item `## Decisions`, the D2 ruling; item agent-world:S32-D24);
- descriptive, no thresholds; the owner's answer recorded on `main` after the merge (spec §10.1; plan Owner decisions "New measures are descriptive" and "The section 8 question").
