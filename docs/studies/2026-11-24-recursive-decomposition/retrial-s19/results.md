# Re-run results: agent-world:S19 overview (agent-world:S31 §10.1)

Re-run 2 (agent-world:S44, 2026-11-27): see [results-2.md](results-2.md).

Re-run 3 (agent-world:S48, 2026-11-27, on agent-world:S32): see [../retrial-s32/results.md](../retrial-s32/results.md).

Date: 2026-11-26. Design: study.md §5 and the agent-world:S31 spec §10.1. Step: agent-world:S19 (batching and cache health), re-run on main's tip 4c0e032 with the agent-world:S31 pane. Judge: the reviewer of agent-world:S31 Task 11. The marks were fixed before any data.

The judge's review is `.superpowers/sdd/2026-11-26-unit-pane-and-deferred-view/task-11-review.md`. It is an uncommitted ledger file (the ledger directory is not committed on this branch), so this file carries the marks it rests on.

## Result: FAIL

| Mark | Result | Bar | Outcome |
|---|---|---|---|
| M1 coverage | 6.5 of 10 | 7 | fail |
| M2 misleading open:/safe: lines | misleading lines present | none | fail |
| M5 sibling summaries in briefs | no loss on Task 4 or Task 5 | no loss | pass |

Consequence (§10.1): `SUMMARY_ROW = false` in `.claude/tools/lib/unit-pane.mjs`. The pane shows "summary row hidden: acceptance re-run failed" and links this file.

## Procedure (the judge's verdict was: approved)

- Questions and references (questions.md, answers-full.md) were committed before any summary existed (b1e4519 before d04b71c).
- The pane was dumped from a clone of main (4c0e032) with the ten reviewed blocks as `## Summary` in its agent-world:S19 review and progress copies. The real agent-world:S19 ledger and item were untouched.
- The answerer read only questions.md and pane-S19.txt (transcript checked). No fact that only the reference holds appears in its answers.

## M1: per question (1 / 0.5 / 0)

| Q | Mark | Note |
|---|---|---|
| 1 | 1 | the four agents and /step; pipeline only |
| 2 | 0 | "not in the pane" (0 of 3 key facts) |
| 3 | 0.5 | batch, fail loudly, big output and the planner's difference right. Missing: never grep/rg/find via `$`, no pipe into tail/head, no shell script files, one mutant per script |
| 4 | 0.5 | grouped EXIT= form, 200 s timeout and the && clause right. Missing: null is never a pass, Poll and re-read, unawaited only on (dispatched #N), why 240 s became 200 s |
| 5 | 0.5 | batching and fresh spawns right. Missing: the cold-cache reason. Wrong: put item 2's inputs in Task 5, but the fix wave added them |
| 6 | 1 | |
| 7 | 1 | omits the conditional unawaited start, a minor fix |
| 8 | 1 | D2's three minors; D1 shown open though fixed; SendMessage and the §5 measure open |
| 9 | 0.5 | 413 pass and the shell verification right. Backlog-check, preflight and the controller checks misplaced or missing |
| 10 | 0.5 | the next /step and "not yet recorded" right. What is measured and the hooks fallback: "not in the pane" |

Total 6.5 of 10, below the bar of 7. Answers wrong rather than absent: Q5 (item 2's inputs placed in Task 5), and Q9 (checks placed on Task 1 only).

Main cause: the pane shows only the last `## Summary` of a task. For agent-world:S19 T2..T5 that is the after-fix block, and its did: line opens "as in agent-world:S19/T<n>", which refers to a block the pane no longer shows. Each task's own facts are therefore missing: T5's cold-cache reason and its plan, brief and review paths (Q5); T2..T4's "never grep via `$`", "no shell script files", "null is never a pass", "(dispatched #N)" and "one mutant per script" (Q3, Q4).

## M2: the misleading lines

The ten reviewed blocks' open:/safe: lines were checked against the agent-world:S19 reviews, the branch review, the fix wave and progress.md: none misleads. The pane lines are what fail:

1. **Counted.** The agent-world:S19 and agent-world:S19/T5 panes carry "minor (carried): re-review input list at SKILL.md:149-150 should say 'plus item 2's inputs'". By the override rule it presents the minor as still open after the merge. The ledger contradicts it: fix-wave-1-report change 4 added the inputs (d60f571), and progress.md's branch review line lists "re-review inputs" as fixed. Source: progress.md's Task 5 line read without the later fix line, plus the item's stale agent-world:S19-D1.
2. **Counted (a safe? row error).** Every unit's safe row reads "hard: not run". Every agent-world:S19 task review, the branch review and the fix-wave review ran the full check (tests exit 0, 413 pass; backlog-check and preflight exit 0). The reviews use no `full check: EXIT=` line, so "not recorded" would be the honest reading of an unparsed shape. It misled the answerer (Q9).
3. Noted, not counted: agent-world:S19, T1, T2 and T3 show "pinned: not recorded" while T4 and T5 show "pinned: none"; all reviews state pinned_values_unplanned none. This is absence wording, not a false claim.
4. Noted, not counted: for agent-world:S19, T1, T2, T4 and T5 the pane prints "~ open: ... / ~ safe: ... (overridden by the findings below)", but the only following lines are "findings not read". The mark points at nothing. The answerer flagged it (Q8).

## M5: briefs per task (only wrong or misleading counts as a loss)

| Task | Brief with siblings | Useful siblings | Wrong or misleading | Result |
|---|---|---|---|---|
| 4 (6df6878) | Brief B (T1..T3, pre-fix blocks) | 2: T1's "brief displayed &lt; where the file has the plain character" is exactly the trap Task 4 met; T3's "extracted programmatically from the brief" fits a byte-for-byte insert | 0 | no loss |
| 5 (0282fff) | Brief A (T1..T4, pre-fix blocks) | none of weight | 0 | no loss |

Defects shared by both briefs of a task cancel: for Task 4, the EXIT= example gives a false pass for a compound command and the brief displays &lt; &gt; &amp; where the file needs the plain characters; for Task 5, the item-3 text omits item 2's inputs for a fresh re-review. M5: pass.

## Notes for what follows (the judge's)

- **The pane shows only the last `## Summary` of a task.** After-fix blocks open with "as in agent-world:S19/T<n>", so the pane drops each task's own facts. This caused most of the M1 losses.
- **Every safe row reads "hard: not run"** for a review shape the parser does not read, though each agent-world:S19 review ran the full check. This is the other pane-side cause (M2 item 2).
- **The answerer ran as the reviewer agent type**, whose prompt carries agent-world:S19's own "Working in scripts" text, part of the answer to Q3 and Q4. The answers show no use of it (they leave out the 240 s reason, null-never-a-pass and (dispatched #N)), so no contamination is seen, but a neutral agent type would close the channel in the next re-run.
- **M5 was not blind.** A brief with siblings carries a `## Sibling summaries` heading, so which brief was which was visible before the key. The judge scored against the diffs and the plan text first, then read the key. The agent-world:S18 trial lost blinding the same way.
- **The with-siblings brief label.** m5-key.md's first line says "Brief B = original brief plus `## Sibling summaries`", but its per-task lines are right: Task 4 Brief B, Task 5 Brief A carry the siblings. The report's M5 section repeats the generic "Brief B".
- Sibling summaries in the briefs were the pre-fix reviewed blocks of tasks 1..n-1, since the after-fix blocks did not exist when task n was briefed.
