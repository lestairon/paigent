# SDD ledger — plan: /home/lestairon/projects/agent-pipeline/.worktrees/F44-rewrite-the-readme/docs/superpowers/plans/2026-12-08-rewrite-the-readme.md

Branch `step/F44-rewrite-the-readme`, worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F44-rewrite-the-readme` (created 2026-12-08T22:51:50Z; plan written 2026-12-08).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| plan | planner | opus | 103137 | 303 s |
| T1 | implementer | sonnet | 33217 | 30 s |
| T1 review | reviewer | sonnet | 35695 | 23 s |
| T2 | implementer | opus | 53570 | 63 s |
| T2 review | reviewer | opus | 55363 | 48 s |
| branch review | reviewer | opus | 67317 | 106 s |
| branch fix 1 | implementer | opus | 33341 | 36 s |
| branch re-review 1 | reviewer | sonnet | 38198 | 30 s |

Task 1: complete (commits 0073df7..cdc2e77, review approved: task-1-review.md)
Task 2: complete (commits cdc2e77..b454ca5, review approved: task-2-review.md)

## Pre-flight scan
| scope | what was checked | finding |
|---|---|---|
| step | codebase-memory index | graph: indexed |

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | — |  | F45 is well-formed and matches the brief; check record verified for the tip, backlog-check clean (task-1-review.md) |
| T2 | 1 | first | — |  | the README is composed to the brief, has exactly the five limits and no internal state, the only test edit is the named assertion, and the check record verified EXIT=0 (task-2-review.md) |
| T2 | 2 | fix | — |  | the Both adapters need: lead-in separates the lists so each renders seven items, the Prerequisites bullet stands apart inside Harnesses, only README.md changed, and the full check ended EXIT=0 (task-2-review.md) |

## Summary
did: opened F45 (configuration gate requires the optional guarded scope, citing F25-D1 and F39-D2) and rewrote README.md as one composed document: Claude Code and OpenCode under the same seven labels, one install block, a shared prerequisites bullet, exactly five user-facing limits, internal state removed; graph-optional-text.test.mjs now rejects "Tied to Claude Code" and pins the OpenCode-pending limit
found: the branch review caught the Prerequisites bullet rendering as an eighth OpenCode list item; one lead-in line fixed it
differs: a shared /step sentence opens the adapter lists and a lead-in line precedes the shared bullet, neither named in the plan
open: none
safe: only the graph-optional-text assertion changed; readme.test.mjs and harness-contract-text.test.mjs untouched

## History
- 2026-12-08 18:04 branch branch fix wave 1: corrected after branch review: README Prerequisites bullet rendered as an eighth OpenCode item; added a lead-in line (branch-review.md, task-2-report.md, task-2-review.md) (task-2-review.md)

## Measures
- window: 2026-12-08T22:51:50.000Z .. 2026-12-08T23:04:54.000Z; transcripts: 8
- reviewer: 4 agents, 5.8 turns/agent, 3.09 actions/turn, 3.74 inner/script; scripts 0/1/2-3/4+: 0/3/8/8
- implementer: 3 agents, 7.7 turns/agent, 2.43 actions/turn, 2.8 inner/script; scripts 0/1/2-3/4+: 2/2/11/5
- planner: 1 agents, 12 turns/agent, 4.33 actions/turn, 4.73 inner/script; scripts 0/1/2-3/4+: 1/2/3/5
- orchestrator: 1 sessions, 34 turns, 10 wait-only (0.9M reads), returns 8 (7.1k tok), printed 6.6k tok, advisor 0 calls (ctx n/a-n/a), context 62.3k to 103.1k, unattributed growth 21.0k (thinking 2.1k), re-writes 0 (0.0k tok; gap 5m-1h 0)
- re-writes: compaction 0 (0.0k tok); model switch 0 (0.0k tok); gap>1h 0 (0.0k tok); gap 5m-1h 0 (0.0k tok); prefix changed 0 (0.0k tok)
- zero-logged scripts: 3 of 50 (helper 0, tool 1, none 2)
- attempts: 3 rows over 2 tasks (0 unreadable); kinds: first 2, fix 1, escalate 0, re-specify 0, split 0; faults: input 0, context 0, unit 0; first-pass clean: 1; prep: used 0, stale 0, discarded 0
- findings: not recorded
- concerns: 0 of 2 reports
- summaries: 1 errors (safe 0); 1.7k tok of 419.8k ledger tokens, final context not usage (0.4%); cost rows unreadable 0
- history: 0 task fix rounds, 0 branch fix waves, 0 reports lost
- reads: 82 reads (413.4k tok); by type: planner 24 (54.9k tok), main 9 (13.9k tok), implementer 14 (115.9k tok), reviewer 35 (228.8k tok); tool code 7 (7.1k tok); graph snippets 0 (0.0k tok); partial 6
- not measured here: read-ahead time to first commit and waste (prep fates are on the attempts line); lanes (the umbrella's lanes marks line); untraced rules (validate-plan trace-untraced) and rulings (the item's Decisions)
- text in force: ab9d94e
- owner: not asked
