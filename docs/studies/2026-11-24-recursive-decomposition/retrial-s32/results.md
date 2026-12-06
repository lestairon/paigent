# Re-run 3 results: agent-world:S32 overview (agent-world:S48 §10.1)

Date: 2026-11-27. Design: study.md §5, the agent-world:S31 spec §10.1 and the agent-world:S48 plan's Tasks 1 to 6. Step: agent-world:S32 (orchestrator cost and review gaps), its committed ledger unchanged, with the pane built by this branch at c4f8f68 (after Tasks 2 and 3). Judge: the reviewer of agent-world:S48 Task 5, a fresh reviewer that wrote neither the questions and references (Task 1) nor the M5 briefs (Task 4). The marks were fixed before any data: the questions and references were committed (a959931) before any code task.

Subject: agent-world:S32, chosen by a rule fixed before any pane was dumped: from the owner's set (agent-world:S26 to agent-world:S32, agent-world:S43 to agent-world:S47), not a step that built the pane (agent-world:S30, agent-world:S31, agent-world:S44, agent-world:S47), with a step `## Summary` and a task summary for every task, and the most tasks (9, with 3 task fix rounds, 1 branch fix wave and 3 plan revisions). Spec §10.1 names agent-world:S19 as the re-run subject; the owner moved this re-run off agent-world:S19 so the fix is not tuned to the case that failed (the plan's Owner decisions). The spec is not edited. Every agent-world:S32 review carries a strict `full check:` line, so Task 2's change is not exercised by this subject; that is by design.

The judge's review is `.superpowers/sdd/2026-11-27-summary-row-retest/task-5-review.md`. It is an uncommitted ledger file, so this file carries the marks it rests on. The earlier runs' results are in [../retrial-s19/results.md](../retrial-s19/results.md) and [../retrial-s19/results-2.md](../retrial-s19/results-2.md).

## Result: FAIL

| Mark | Result | Bar | Outcome |
|---|---|---|---|
| M1 coverage | 6.5 of 10 | 7 | fail |
| M2 misleading open:/safe: lines and hard: values | none counted | none | pass |
| M5 sibling summaries in briefs | no loss on Task 8 or Task 9 | no loss | pass |

§10.1 needs all three. M1 fails, so the re-run fails: `SUMMARY_ROW` stays `false` in `.claude/tools/lib/unit-pane.mjs`, and no code or test changed in Task 6. The step pane's notice still links [../retrial-s19/results.md](../retrial-s19/results.md), whose pointer lines now lead here.

The outcome rests on two judgement calls, Q10 and Q8 (see the M1 table): a 1 on either gives M1 7.0 and, with M2 and M5 passing, a PASS. Scored by the rule agent-world:S44 applied, both are 0.5, so the total is 6.5. The owner may weigh Q10 differently.

Against re-run 2 (agent-world:S19: M1 8, M2 1 counted, M5 pass, FAIL on M2): M2 now passes (Task 2's "not recorded" reading; no hard: value misleads), M5 holds, and M1 falls from 8 to 6.5 on a new subject whose pane does not carry the facts four questions need.

## Procedure (the judge's verdict was: approved)

- Task 1 first: a959931 (questions and reference answers) precedes cf3320d (Task 2), 68c7bdd (Task 3), c4f8f68 (Task 4) and 9da3e91 (Task 5) on the branch.
- agent-world:S32 unchanged: `git diff --stat main --` and `git status --porcelain --untracked-files=all` on agent-world:S32's ledger, item and plan are empty. pane-S32.txt's first line names commit c4f8f68 and says it reads agent-world:S32's committed ledger unchanged. Re-running `server.mjs --pane S32 --show-summary` and `--pane S32/T9 --show-summary` gives output identical to those sections of the dump.
- The answerer had only its two files (questions.md and pane-S32.txt, byte-identical to the committed ones). Its transcript holds eleven tool calls (REPL x5, Read x2, Poll x3, Write x1), none a shell, search or other path; the two Reads and the first REPL touch only those two files. Its spawn prompt names only the two inputs and the output path, and holds none of the reference-only terms. Its agent type was `general-purpose`, not one of the four project agents.
- The judge ran the full check: tests 1474 pass, 0 fail; "backlog: 52 items, no contradictions"; validate-plan exit 0; EXIT=0.

## M1: per question (1 / 0.5 / 0, against answers-full.md's Key facts)

Rule, as agent-world:S44 applied it: 1 when every key fact is there in substance, placement under another question allowed; 0.5 when some are there but a part that answers what the question asks is missing; 0 when none is. Detail the question does not ask for does not cost.

| Q | Mark | Note |
|---|---|---|
| 1 | 1 | all six parts and pipeline only, no economy. Module and CLI file names absent, but each new module is named by what it is |
| 2 | 0.5 | only the third fact: the "plan whole" ruling stands, no entry OPEN. The reasons (shared SKILL.md and agent files, none merges first, the split rule's same-files clause, cost if wrong) are absent; the pane does not hold them. The answerer said "not in the pane" rather than guess |
| 3 | 0.5 | the orchestrator fields, per-type actions/turn, `summaries`/`history` keys, the transcript path, the evidence line "orchestrator 21 wait-only of 81 turns", progress.md. Missing: the wait-only/return definitions and chars / 3.6, the "not recorded" form, "descriptive, numbers only" |
| 4 | 0 | "not in the pane", correctly: 3.6 does not occur in the dump |
| 5 | 1 | the three functions and daa7600; round 1 (-90000, disjoint sessions, plan gap, rev 1 per-session windows); round 2 (-98000, resumed chain, rev 2); try 3 approved, 3 minors |
| 6 | 0.5 | the owner's decision and the new question text right; the answer recorded on main after the merge right. "Which question is still the owner's", spec §10.1's reservation and `owner: not asked`: "not in the pane", correctly |
| 7 | 1 | T1's and T3's fix rounds with plan rev 3; the branch review's important and minors; the wave's changes and the --since ruling; T8 try 2. Commit hashes absent ("two commits") |
| 8 | 0.5 | the 24 records' states exactly right (9 open, 10 taken, 5 dismissed). Missing: the open owner answer, which is not in the pane. Judgement call: the missing fact is wholly absent, so the rule gives 0.5; a 1 gives M1 7.0 |
| 9 | 0.5 | only fragments: every task "hard: pass", "check passes 9 of 9", the fix wave's re-review. Test counts, the three-part check and the probes: "not in the pane", correctly |
| 10 | 0.5 | the baselines and the whole-step comparison right; the D2 and lost-report triggers and the owner's answer on main right. Missing: the third trigger D3 and "descriptive, no thresholds", and "after the next two steps" (given only as "on later steps"). Judgement call: no single key fact is wholly absent, so a reader who weighs fact 1 as there in substance scores it 1, which gives M1 7.0 |

Total 6.5 of 10 (bar 7). Sensitivity: scoring Q9 0 gives 6.0; a 1 on Q10 or on Q8 gives 7.0. Q2 cannot go above 0.5: its reasons are absent. No fact that only the references hold appears in the answers: every number in the answers occurs in the dump except 3.6, which appears only in "the pane never mentions chars / 3.6" (the question's own words). Answers wrong rather than absent: none.

Most of the loss is the pane's, not the answerer's: Q2's reasons, Q4's 3.6, Q6's reservation and `owner: not asked`, Q9's counts and probes and Q10's D3 trigger are not in the dump, and the answerer wrote "not in the pane" for each.

## M2: the misleading lines (checked against agent-world:S32's task reviews, task-5 and task-8 fix reports, branch-review.md with its re-review, progress.md and git)

Counted: none.

1. Checked, not counted: the ten `hard:` values are all "pass", and each matches a `full check: EXIT=0` line in the task-1 to task-9 reviews and in branch-review.md (first review and fix-wave re-review). None of agent-world:S32's reviews lacks the strict line.
2. Checked, not counted: by programmatic comparison of the five did..safe lines ("~ " and "(overridden by the findings below)" stripped), each task pane's block equals the last `## Summary` of its review (T1 round 3, T2, T3 re-review, T4 to T9). The agent-world:S32 block equals progress.md's `## Summary`. Their open and safe lines match the branch review's findings and minors.
3. Noted, not counted: T1's "~ safe: pinned: resumed growth 20000 -> 21000 ..." beside "pinned: none" on its hard row. The safe line lists test re-pins that follow plan rev 2; the hard row's "pinned" is pinned_values_unplanned. Both true; two senses of "pinned" sit side by side.
4. Noted, not counted (agent-world:S44's absence rule): T4's "pinned: not recorded"; its review has no pinned_values_unplanned line. Honest "not recorded".
5. Noted, not counted: the step's "~ open: ... agent-world:S31 reconciles the spec's pane text" is the branch review's reviewed line at the merge; the deferred row records agent-world:S32-D21 dismissed with its fix. T7's "~ open: branch markers are not listed" is still true of the digest; agent-world:S32-D17 (dismissed) works around it.
6. Noted, not counted: the findings tallies on the safe rows of multi-round reviews come from the first round (T1 "1 important, 3 minor", T3 "2 important", agent-world:S32 "1 important, 5 minor"), so the "~ ... (overridden by the findings below)" mark points at findings later resolved. Not an open:/safe: line's wording or a hard: value; the History rows show the approvals.

## M5: briefs per task (only wrong or misleading counts as a loss; scored before the key)

| Task | Brief with siblings | Useful siblings | Wrong or misleading | Result |
|---|---|---|---|---|
| 8 (acf0cc1..7907028; fix wave 507e4a2, 9d0898f) | Brief A (T1..T7) | T7's open "branch markers are not listed ..." is the gap 7907028 closed beyond its brief; T7's did names the digest lines the paragraph acts on | 0. T5's "exit 3 re-runs it" says nothing about --since, which the fix wave later fixed: incomplete for a gap the plan had, not wrong for b01802c | no loss |
| 9 (7907028..2ffe80b) | Brief B (T1..T8) | T3's open (a notification arriving as a user entry, an advisor block that never ran) is the "limits, not thresholds" text 2ffe80b adds to spec §10.1; T1 to T8's did lines are what §10.3 and the header record | 0 | no loss |

M5: pass. Blindness: neither brief has a heading or label for the sibling lines. The judge formed the M5 judgement against the diffs before opening the key; the key agrees.

## The cause of the FAIL, and what it says

M1 alone fails, at 6.5. Four questions lose marks because the pane lacks the facts: the planner's reasons (Q2), the chars / 3.6 rule (Q4), the owner question's reservation and "not asked" (Q6, Q8) and the test counts and probes (Q9). These live in the plan, the spec and the review bodies, not in any summary, findings or deferred row. The summary row did its part: Q5, Q7 and Q8's record states come straight from the did lines, the History rows and the deferred list, and no summary line misled (M2 none). The overview now reads honestly, but on agent-world:S32 it is not complete enough for 7 of 10.

Consequence (§10.1): `SUMMARY_ROW` stays `false`. The step report tells the owner, who may weigh Q10 (and Q8) differently, or may decide whether the pane should carry plan-level reasons, the owner question's state and check counts (a later step).

## What changed since re-run 2 (agent-world:S19, 2026-11-27: M1 8, M2 1 counted, M5 pass)

- **Task 2 (a review with no full-check mention reads "not recorded", agent-world:S44-D14):** run 2's one counted line, agent-world:S19/T4's "hard: not run", is the case it fixes. agent-world:S32 does not exercise it (every review has the strict line), so M2 passing here shows no new misleading hard: value, not that the rule was tested on agent-world:S19's shape.
- **Task 3 (the summary row only where a written summary exists, agent-world:S31-D7):** every agent-world:S32 pane has a written summary, so all ten panes show the row.
- **The new subject:** agent-world:S32, not agent-world:S19, by the rule above; M1 fell from 8 to 6.5 because agent-world:S32's questions ask for plan-level and review-body facts that the summaries do not carry.
- **Unmarked briefs (agent-world:S44-D15):** the M5 briefs for Tasks 8 and 9 carry no heading or label for the sibling lines, so M5 is blind this time, which re-run 2's was not.
- The answerer was again `general-purpose`.

## Notes for what follows (the judge's)

- Minor, soft: the implementer's summary calls hard a summary line, but hard: sits on each pane's safe row (pane-S32.txt:119).
- Minor, soft: on multi-round reviews the findings counts on the safe row come from the first round, so the "(overridden by the findings below)" mark can point at resolved findings (outside this step's diff).
