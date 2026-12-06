# SDD ledger — plan: docs/superpowers/plans/2026-11-28-model-routing-from-data.md

Branch `step/S39-model-routing-from-data`, worktree `.worktrees/S39-model-routing-from-data` (created 2026-11-28T07:49:04Z; plan written 2026-11-28).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| plan | planner | opus | 120897 | 390 s |
| T1 | implementer | sonnet | 32468 | 37 s |
| T1 review | reviewer | opus | 45139 | 46 s |

Task 1: complete (commits 00b6cd1..21acaf8, review approved: task-1-review.md)

## Pre-flight scan
| scope | what was checked | finding |
|---|---|---|
| plan (one task) | task pairs sharing a file or interface | none: a one-task plan has no pairs |
| T1 | its text against itself: the table text, the test that pins it, the files it modifies against the files it creates | clean on the plan text (read by the planner; validate-plan exit 0); the review loop is the net |
| T1 | against Global Constraints | clean: only SKILL.md and the new text test; agent files untouched |

Pre-flight scan clean; owner answered the one open question (first review of a Sonnet task on sonnet) with "Proceed" on 2026-11-28.

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | — |  | approved first review, no findings (task-1-review.md) (task-1-review.md) |

## Summary
- did: SKILL.md section 4's model table now picks the implementer model from the task's `**Files:**` (`sonnet` for at most 3 distinct paths with none under `crates/`, no `.rs` and nothing in saboteur scope, else `opus`); first review and fix rounds follow the implementer, re-reviews run on `sonnet`, planner, saboteur and whole-branch review on `opus`, with a "Moves up when" column; a text test pins the table.
- found: nothing the plan did not say; the old table was exactly the four lines the plan named, and the paragraphs around it are unchanged.
- differs: none.
- open: the 3-file line was chosen after seeing the data, so the saving (10.7 to 19.5 dollars over S21 to S47) is in-sample; S50 checks the four reversal triggers on the first 10 moved tasks.
- safe: none; text and its text test only, full check EXIT=0 (1668 tool tests).

## History

## Measures
- window: 2026-11-28T07:49:04.000Z .. 2026-11-28T08:01:12.405Z; transcripts: 3
- reviewer: 1 agents, 5 turns/agent, 3.4 actions/turn, 4.25 inner/script; scripts 0/1/2-3/4+: 1/0/1/2
- planner: 1 agents, 14 turns/agent, 10.57 actions/turn, 11.38 inner/script; scripts 0/1/2-3/4+: 1/4/3/5
- implementer: 1 agents, 8 turns/agent, 3.13 actions/turn, 3.57 inner/script; scripts 0/1/2-3/4+: 0/3/2/2
- orchestrator: 1 sessions, 12 turns, 1 wait-only (0.2M reads), returns 2 (1.3k tok), printed 5.3k tok, advisor 0 calls (ctx n/a-n/a), context 150.6k to 169.9k, unattributed growth 10.3k (thinking 3.0k), re-writes 0 (0.0k tok; gap 5m-1h 0)
- re-writes: compaction 0 (0.0k tok); model switch 0 (0.0k tok); gap>1h 0 (0.0k tok); gap 5m-1h 0 (0.0k tok); prefix changed 0 (0.0k tok)
- zero-logged scripts: 2 of 24 (helper 0, tool 0, none 2)
- attempts: 1 rows over 1 tasks (0 unreadable); kinds: first 1, fix 0, escalate 0, re-specify 0, split 0; faults: input 0, context 0, unit 0; first-pass clean: 1; prep: used 0, stale 0, discarded 0
- findings: not recorded
- concerns: 0 of 1 reports
- summaries: 0 errors (safe 0); 0.3k tok of 198.5k ledger tokens, final context not usage (0.1%); cost rows unreadable 0
- history: 0 task fix rounds, 0 branch fix waves, 0 reports lost
- reads: 138 reads (412.6k tok); by type: planner 120 (305.5k tok), main 4 (5.4k tok), implementer 5 (38.1k tok), reviewer 9 (63.6k tok); tool code 2 (3.5k tok); graph snippets 0 (0.0k tok); partial 0
- not measured here: read-ahead time to first commit and waste (prep fates are on the attempts line); lanes (the umbrella's lanes marks line); untraced rules (validate-plan trace-untraced) and rulings (the item's Decisions)
- text in force: c3704ed
- owner: not asked
