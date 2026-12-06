# SDD ledger — plan: docs/superpowers/plans/2026-12-06-preflight-checks-shipped-agents-only.md

Branch `step/F35-preflight-checks-shipped-agents-only`, worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F35-preflight-checks-shipped-agents-only` (created 2026-12-06T23:33:59Z; plan written 2026-12-06).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| plan | planner | opus | 65451 | 87 s |
| plan fix | planner | opus | 32142 | 19 s |
| T1 | implementer | opus | 39660 | 59 s |
| T1 review | reviewer | opus | 37776 | 21 s |
| T2 | implementer | sonnet | 37747 | 37 s |
| T2 review | reviewer | sonnet | 34461 | 22 s |
| branch review | reviewer | opus | 42247 | 35 s |

Task 1: complete (commits 3112e25c0799ebd011f731086f89f99ed17c5b34..bf0d6bc66bb5f8dcb7dc44d8733bcc26a7808c96, review approved: task-1-review.md)
Task 2: complete (commits bf0d6bc66bb5f8dcb7dc44d8733bcc26a7808c96..50b893aeccea49f2d86e7294e420689771ef3404, review approved: task-2-review.md)

## Pre-flight scan
| scope | what was checked | finding |
|---|---|---|
| CLAUDE.md, framework.lock.json, guarded-scope.md | configuration gate: 7 missing-path findings on this repo | false positives (brace-glob shim path, lock absent in the source repo, optional guarded-scope.md = F25-D1); nothing the step runs reads those paths, so the step went on |

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | — |  | implementation and tests match task 1 and Review Focus; reused check record verified, 1772 pass 0 fail (task-1-review.md) |
| T2 | 1 | first | — |  | the test installs from HEAD, runs the installed preflight, and covers both the passing and the missing-shipped-agent cases; the record verified with 1406 pass, 0 fail (task-2-review.md) |

## Summary
did: preflight now checks only the agents the framework ships (the install lock's files, else the manifest's include/exclude, else every agent) via shippedAgents in lib/preflight-agents.mjs, and reports each absent shipped agent as missing-agent; an install test shows an installed preflight ignores a project's own agent and still fails on a missing shipped one
found: this repo's own preflight and the /step configuration gate already exit 1 on missing-path false positives (CLAUDE.md brace-glob shim path, the lock file absent in the source repo, the optional guarded-scope.md = F25-D1) that have nothing to do with agent selection
differs: none
open: those false positives and F25-D1 go to the owner for a possible new item; the install test leaves its temp dir behind (minor, deferred)
safe: none

## Measures
- window: 2026-12-06T00:00:00.000Z .. 2026-12-06T23:41:14.378Z; transcripts: 7
- reviewer: 3 agents, 4.3 turns/agent, 2.15 actions/turn, 2.8 inner/script; scripts 0/1/2-3/4+: 1/0/6/3
- implementer: 2 agents, 6.5 turns/agent, 3.15 actions/turn, 3.73 inner/script; scripts 0/1/2-3/4+: 0/0/9/2
- planner: 2 agents, 5 turns/agent, 2.7 actions/turn, 3.38 inner/script; scripts 0/1/2-3/4+: 0/1/3/4
- orchestrator: 1 sessions, 25 turns, 2 wait-only (0.2M reads), returns 7 (5.2k tok), printed 5.6k tok, advisor 0 calls (ctx n/a-n/a), context 68.5k to 104.0k, unattributed growth 18.5k (thinking 3.9k), re-writes 0 (0.0k tok; gap 5m-1h 0)
- re-writes: compaction 0 (0.0k tok); model switch 0 (0.0k tok); gap>1h 0 (0.0k tok); gap 5m-1h 0 (0.0k tok); prefix changed 0 (0.0k tok)
- zero-logged scripts: 1 of 29 (helper 0, tool 0, none 1)
- attempts: 2 rows over 2 tasks (0 unreadable); kinds: first 2, fix 0, escalate 0, re-specify 0, split 0; faults: input 0, context 0, unit 0; first-pass clean: 2; prep: used 0, stale 0, discarded 0
- findings: not recorded
- concerns: 0 of 2 reports
- summaries: 0 errors (safe 0); 0.6k tok of 289.5k ledger tokens, final context not usage (0.2%); cost rows unreadable 0
- history: 0 task fix rounds, 0 branch fix waves, 0 reports lost
- reads: 39 reads (137.4k tok); by type: main 4 (7.5k tok), planner 16 (26.3k tok), implementer 10 (47.7k tok), reviewer 9 (56.0k tok); tool code 11 (16.8k tok); graph snippets 0 (0.0k tok); partial 1
- not measured here: read-ahead time to first commit and waste (prep fates are on the attempts line); lanes (the umbrella's lanes marks line); untraced rules (validate-plan trace-untraced) and rulings (the item's Decisions)
- text in force: 2f1bac1
- owner: not asked
