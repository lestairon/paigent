# SDD ledger — plan: docs/superpowers/plans/2026-12-06-toy-example-quickstart.md

Branch `step/F25-toy-example-repo-and-a`, worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F25-toy-example-repo-and-a` (created 2026-12-06T21:41:08Z; plan written 2026-12-06).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| plan | planner | opus | 56671 | 90 s |
| plan fix | planner | opus | 30124 | 14 s |
| T1 | implementer | opus | 50383 | 79 s |
| T1 review | reviewer | opus | 38592 | 28 s |
| T2 | implementer | sonnet | 57854 | 106 s |
| T2 review | reviewer | sonnet | 43764 | 33 s |
| branch review | reviewer | opus | 32547 | 27 s |

Task 1: complete (commits 75e0538..76b420a, review approved: task-1-review.md)
Task 2: complete (commits 76b420a..7d6b91e, review approved: task-2-review.md)

## Pre-flight scan
| scope | what was checked | finding |
|---|---|---|
| step configuration gate | CLAUDE.md, step/implementer/planner/reviewer missing-path ×7 | brace-listed shims all exist as files; framework.lock.json is written only into install targets; guarded-scope.md is optional and absent means nothing guarded; none touches F25 |

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | — |  | toy and smoke test meet Task 1; the reused check record passes (1387+ pass, 0 fail); the preflight concern is outside this step and does not block (task-1-review.md) |
| T2 | 1 | first | — | stale | doc and test meet Task 2, full check EXIT=0 from a verified record, no false claim the code can show (task-2-review.md) |

## History
- 2026-12-06 16:56 branch branch fix wave 1: corrected after live run: node --test tests/ fails on Node 24 and the smoke test inherited NODE_TEST_CONTEXT so it passed falsely (task-1-report.md)
