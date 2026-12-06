# Re-run 2 results: agent-world:S19 overview (agent-world:S44 §10.1, agent-world:S31-D23)

Date: 2026-11-27. Design: study.md §5, the agent-world:S31 spec §10.1 and the agent-world:S44 plan's Task 9. Step: agent-world:S19 (batching and cache health), re-run from a clone of main at 9116117 with the pane built by this branch (65d3ea7, before the Task 9 commit). Judge: the reviewer of agent-world:S44 Task 9, who reviewed no block in agent-world:S44 Task 8 or in agent-world:S31 and built none of the briefs. The marks were fixed before any data.

The judge's review is `.superpowers/sdd/2026-11-27-unit-pane-and-page/task-9-review.md` (its M5 notes are in `task-9-judge-notes.md`). It is an uncommitted ledger file, so this file carries the marks it rests on. The first run's result is in [results.md](results.md).

## Result: FAIL

| Mark | Result | Bar | Outcome |
|---|---|---|---|
| M1 coverage | 8 of 10 | 7 | pass |
| M2 misleading open:/safe: lines and hard: values | 1 counted (agent-world:S19/T4 "hard: not run") | none | fail |
| M5 sibling summaries in briefs | no loss on Task 4 or Task 5 | no loss | pass |

§10.1 needs all three. M2 fails, so the re-run fails: `SUMMARY_ROW` stays `false` in `.claude/tools/lib/unit-pane.mjs`, no code or test changed in Task 10, and the step pane's notice still links [results.md](results.md), whose first line now points here.

Against the first run (2026-11-26: M1 6.5, M2 2 counted lines, M5 pass, FAIL on M1 and M2): M1 now passes (6.5 to 8) and M2 improved from two counted lines to one, but one line is still a failure. M5 holds.

## Procedure (the judge's verdict was: approved)

- The clone, not agent-world:S19's ledger: `git status --porcelain --untracked-files=all` on the real agent-world:S19 ledger and `.claude/backlog/items` is empty. The clone is at 9116117 (main's tip) and differs from it only in six files: progress.md and task-1..5-review.md (70 insertions, no deletions).
- The placed blocks are the reviewed ones, by programmatic comparison of the five did..safe lines: task-1-review.md's block equals the reviewed agent-world:S19/T1; for T2 to T5 the first appended block is the pre-fix reviewed block and the last in the file is the standalone after-fix block from agent-world:S44 Task 8's fix round 1; progress.md's equals the reviewed agent-world:S19.
- The answerer had only its two files (questions.md and pane-S19-2.txt, byte-identical to the committed ones). Its transcript holds seven tool calls, none a shell, search or other path. Its spawn prompt names only those paths and holds none of the reference-only terms. Its agent type was `general-purpose`, not one of the four project agents.
- pane-S19-2.txt's first line names "commit 65d3ea7" and "the clone of main at commit 9116117".
- The judge ran the full check: tests 1422 pass, 0 fail; "backlog: 50 items, no contradictions"; EXIT=0.

## M1: per question (1 / 0.5 / 0, against answers-full.md's Key facts)

| Q | Mark | Note |
|---|---|---|
| 1 | 1 | four agents' rules and /step's batching and fresh spawns; text in four agent files and SKILL.md, no code or tests |
| 2 | 0.5 | inline lets each block name that agent's tools right. Missing: the agents/ and rules/ parsing costs and the extra read turn; the spec leaving it to the builder (1 of 3 key facts; run 1 had 0 of 3) |
| 3 | 1 | batch with Promise.allSettled, check every result, big output out; planner has no shell and no timeout rule; never grep/rg/find via `$`, no pipe into tail/head, no shell script files; reviewer reads the check before a verdict; saboteur one mutant per script |
| 4 | 0.5 | grouped EXIT= form with the && clause, .timeout(200000), null never a pass, only EXIT=0, Poll and re-read right. Missing: spec G4's 240 s and why 200 s; the fix-wave origin of the grouped form is given only under Q7 |
| 5 | 1 | batching; fresh spawns with plan, brief and review paths plus item 2's inputs; cold-cache reason and no SendMessage; fix wave 1 added item 2's inputs |
| 6 | 1 | the decision with 3a23c9f, no queue, auto mode; SendMessage reserved by spec §2 G5; recommendation no, revisit after §5's measure |
| 7 | 1 | both importants, all four fix-wave changes and why; shell verification and clean re-review under Q9 |
| 8 | 1 | agent-world:S19-D2's three minors; SendMessage and the §5 measure open; agent-world:S19-D1 flagged as likely stale |
| 9 | 0.5 | 413 pass after each task and the fix, and the shell verification right. Backlog-check and preflight placed on T1 only; the controller checks for tasks 3 and 4 missing; T4's "hard: not run" read as a contradiction |
| 10 | 0.5 | next /step, not yet recorded right. What is measured (actions per turn, cache re-writes after gaps) and the hooks fallback: "not in the pane" |

Total 8 of 10 (bar 7). Q2 is the only judgement call: scored 0 it gives 7.5, still a pass. No fact that only the references hold appears in the answers. Answers wrong rather than absent: none; Q9 misplaces, as in run 1.

## M2: the misleading lines (checked against agent-world:S19's task reviews, branch review, fix-wave report and review, and progress.md)

1. **Counted: agent-world:S19/T4's safe row reads "hard: not run".** task-4-review.md says "I ran the check: tests exit 0, backlog-check exit 0 (23 items, no contradictions), preflight exit 0", and progress.md's Task 4 line has the controller confirming pass 413, fail 0. The review has no strict `full check:` line and no "full check" mention. The plan's Task 2 grammar reads that case as "not run" ("**None**: no mention gives `not run`, as today"), and `.claude/tools/lib/unit-record.mjs:34` implements it. It is a false claim where "not recorded" would be honest, and it misled the answerer (Q9). The other five hard values (agent-world:S19, T1, T2, T3, T5: "pass") match their reviews.
2. Not counted, checked: the settled-minor line on agent-world:S19 and agent-world:S19/T5 ("minor (carried; fix wave 1 later changed T5's files): re-review input list at SKILL.md:149-150 should say 'plus item 2's inputs'") claims only that d60f571 touched T5's files, which git shows. It does not claim a fix. Within its evidence.
3. Not counted, checked: every open:/safe: line in the six panes against the ledger. agent-world:S19's open line (SendMessage, §5 measure, the two deferred minors) matches progress.md and the fix-wave review; T3's and T5's open lines match fix-wave-1-review.md's two minors; the "full check exit 0 (413 pass, 0 fail) after the task and after the fix" clauses on T2 to T5 match the reviews and fix-wave-1-report.md.
4. Noted, not counted (run 1's absence rule): "pinned: not recorded" on agent-world:S19, T1, T2 and T3 while T4 and T5 show "pinned: none"; every review states pinned_values_unplanned none. "findings: not recorded" on every safe row.
5. Noted, not counted: "~ open: ... / ~ safe: ... (overridden by the findings below)" over a bare "findings not read" line on agent-world:S19, T1, T2, T4 and T5. The answerer flagged it (Q8).
6. Noted, not counted: the deferred row "agent-world:S19-D1 - open" is the item's record as on main, which the plan keeps (agent-world:S46 disposes of it); the two step-level "question:" lines repeat on every task pane.

## M5: briefs per task (only wrong or misleading counts as a loss; scored before the key)

| Task | Brief with siblings | Useful siblings | Wrong or misleading | Result |
|---|---|---|---|---|
| 4 (6df6878) | Brief B (T1..T3, pre-fix blocks) | T1's "brief displayed &lt; where the file has the plain character" is the trap Task 4 met; T2's EXIT= / 200 s / null-never-a-pass agree with the saboteur block | 0 | no loss |
| 5 (0282fff) | Brief A (T1..T4, pre-fix blocks) | none of weight; T4's "one mutant per script" leaves out the "or unawaited" of 6df6878's subject, not Task 5's subject | 0 | no loss |

M5: pass, as in run 1 (same briefs, re-scored). It is again not blind: the `## Sibling summaries` heading shows which brief is which. The score was fixed against the diffs before the key was read.

## The cause of the FAIL, and what it says

The FAIL rests on one line, agent-world:S19/T4's "hard: not run". It follows from the plan's Task 2 grammar: a review with no "full check" mention reads "not run" (`unit-record.mjs:34`), where spec §7.2's "not recorded" would be honest for a review that ran the check in other words. Task 2 implemented the plan as written; this is not a departure by the implementation. It is left as is on purpose in Task 10, so the pane is not fitted to agent-world:S19: changing the grammar after seeing this one result, then re-judging, would tune the pane to the test case. The summary row therefore stays off. A later step may decide whether a review without a "full check" mention should read "not recorded"; that is a grammar decision for the owner or a plan, not part of this result.

## What changed since the first run (2026-11-26: M1 6.5, M2 2 counted, M5 pass)

- **Task 8 (standalone after-fix blocks, agent-world:S31-D18):** T2 to T5's last `## Summary` now carries the task's own facts. Q3 rises 0.5 to 1 (never grep via `$`, no tail/head pipe, no shell script files, one mutant per script are now in T2 to T4's did lines) and Q5 0.5 to 1 (the cold-cache reason, and item 2's inputs correctly put on the fix wave). Q2 0 to 0.5 is from the answerer reading agent-world:S19's why line, which run 1's pane also carried. Q4, Q9 and Q10 hold at 0.5.
- **Task 3 (settled minors, agent-world:S31-D20):** run 1's counted line 1 (the D1 minor presented as open) now reads as fix-wave evidence and no longer counts.
- **Task 2 (safe row reads every full-check shape, agent-world:S31-D19):** run 1's counted line 2 ("hard: not run" on every unit) is gone for agent-world:S19, T1, T2, T3 and T5, which now read "pass". It remains on T4, whose review words the check as "I ran the check: ..." with no "full check" phrase; see the cause above.
- **General-purpose answerer:** the answerer ran as `general-purpose` (meta.json `agentType`), so agent-world:S19's "Working in scripts" text in the project agents' prompts was not in its context. Run 1 saw no contamination either; the channel is now closed.

## Notes for what follows (the judge's)

- Minor, soft: M5 is again not blind (a with-siblings brief carries a visible heading).
- Minor, soft: the FAIL's one line has its cause in the plan's Task 2 grammar, not in a defect of the Task 9 commit.
