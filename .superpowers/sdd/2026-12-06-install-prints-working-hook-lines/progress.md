# SDD ledger — plan: docs/superpowers/plans/2026-12-06-install-prints-working-hook-lines.md

Branch `step/F36-install-prints-working-hook-lines`, worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F36-install-prints-working-hook-lines` (created 2026-12-06T23:51:42Z; plan written 2026-12-06).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| plan | planner | opus | 48427 | 66 s |
| plan fix | planner | opus | 31080 | 18 s |
| T1 | implementer | opus | 32460 | 34 s |
| T1 review | reviewer | opus | 34041 | 18 s |
| T2 | implementer | sonnet | 38383 | 52 s |
| T2 review | reviewer | sonnet | 48622 | 29 s |
| T2 amend | planner | opus | 32175 | 20 s |
| T2 re-review 1 | reviewer | sonnet | 37037 | 28 s |
| branch review | reviewer | opus | 34134 | 28 s |

Task 1: complete (commits 9434323..c21c609, review approved: task-1-review.md)
Task 2: complete (commits c21c609..ec54890, review approved: task-2-review.md)

## Pre-flight scan
| scope | what was checked | finding |
|---|---|---|
| CLAUDE.md | missing-path (brace-glob shim, framework.lock.json, guarded-scope.md) | known false positives from F35; F36 touches none of those paths |

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | — |  | printed block matches the ruling verbatim and the test asserts it and both negatives; full check record EXIT=0 (task-1-review.md) |
| T2 | 1 | first | — |  | docs match the printed text and the plan wording; toy PreToolUse removed; the unplanned toy-example test re-pin is necessary and sound; full check record EXIT=0 (task-2-review.md) |
| T2 | 2 | fix | — |  | plan rev 1 names exactly the toy-example test re-pin and negative assertion, nothing else changed, validate-plan and backlog-check exit 0, check record accepted for ec54890 (task-2-review.md) |

## Summary
did: `install.mjs init` prints the session-digest and read-log settings lines in the `$CLAUDE_PROJECT_DIR` form the shipped settings use and says guard-write-scope.sh is wired per agent with its allowed directories; tests assert the printed lines and both negatives; CLAUDE.md, docs/quickstart.md and the toy settings match
found: `toy-example.test.mjs` required guard-write-scope.sh in the toy settings, so the plan's "run, unchanged" could not pass; plan rev 1 re-pinned it
differs: plan rev 1 added the toy-example test to task 2's files (hook list cut to session-digest.sh and read-log.sh, negative guard assertion); read-log matcher is Read only
open: none
safe: no guarded scope; one pinned value changed, planned in rev 1 (the toy-example hook list); full check EXIT=0

## History
- 2026-12-06 19:06 plan rev 1 plan revision: amended T2 to name the toy-example test re-pin after pinned_values_unplanned in task-2-review.md (task-2-review.md)

## Measures
- window: 2026-12-06T23:51:42.000Z .. 2026-12-07T00:08:15.000Z; transcripts: 7
- reviewer: 4 agents, 4.8 turns/agent, 2.47 actions/turn, 3.13 inner/script; scripts 0/1/2-3/4+: 0/1/10/4
- implementer: 2 agents, 8 turns/agent, 2.44 actions/turn, 2.79 inner/script; scripts 0/1/2-3/4+: 1/2/8/3
- planner: 1 agents, 4 turns/agent, 1.75 actions/turn, 2.33 inner/script; scripts 0/1/2-3/4+: 1/1/0/1
- orchestrator: 1 sessions, 21 turns, 8 wait-only (0.8M reads), returns 7 (5.3k tok), printed 3.9k tok, advisor 0 calls (ctx n/a-n/a), context 80.9k to 109.6k, unattributed growth 14.2k (thinking 4.0k), re-writes 0 (0.0k tok; gap 5m-1h 0)
- re-writes: compaction 0 (0.0k tok); model switch 0 (0.0k tok); gap>1h 0 (0.0k tok); gap 5m-1h 0 (0.0k tok); prefix changed 0 (0.0k tok)
- zero-logged scripts: 2 of 32 (helper 0, tool 0, none 2)
- attempts: 3 rows over 2 tasks (0 unreadable); kinds: first 2, fix 1, escalate 0, re-specify 0, split 0; faults: input 0, context 0, unit 0; first-pass clean: 1; prep: used 0, stale 0, discarded 0
- findings: not recorded
- concerns: 0 of 2 reports
- summaries: 0 errors (safe 0); 0.9k tok of 336.4k ledger tokens, final context not usage (0.3%); cost rows unreadable 0
- history: 0 task fix rounds, 0 branch fix waves, 0 reports lost
- reads: 33 reads (216.2k tok); by type: implementer 14 (118.7k tok), main 4 (2.1k tok), reviewer 13 (89.9k tok), planner 2 (5.5k tok); tool code 2 (0.6k tok); graph snippets 0 (0.0k tok); partial 8
- not measured here: read-ahead time to first commit and waste (prep fates are on the attempts line); lanes (the umbrella's lanes marks line); untraced rules (validate-plan trace-untraced) and rulings (the item's Decisions)
- text in force: 2f1bac1
- owner: not asked
