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
| branch fix 1 | implementer | opus | 31684 | 45 s |
| branch re-review 1 | reviewer | opus | 40118 | 41 s |
| branch fix 2 | implementer | sonnet | 34618 | 33 s |
| branch re-review 2 | reviewer | sonnet | 31078 | 22 s |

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
| T1 | 2 | fix | — |  | the glob command works under Node 24, the reverted command now fails the smoke test, full check EXIT=0 (task-1-review.md) |
| T2 | 1 | first | — | stale | doc and test meet Task 2, full check EXIT=0 from a verified record, no false claim the code can show (task-2-review.md) |
| T2 | 2 | fix | — |  | one-sentence doc fix only, doc now names the trust-folder prompt alone, no other approval claim remains, full check EXIT=0 (1387 pass, 0 fail) (task-2-review.md) |

## Summary
did: examples/toy (a one-item sample project with its hooks wired and a planned item T1), docs/quickstart.md (setup in one sh block, then `/step T1` in Claude Code) and toy-example.test.mjs, which runs the quickstart's own commands in a temp copy; a pointer line in CLAUDE.md
found: a live run of the quickstart took T1 from planned to merged on main; it found that `node --test tests/` fails on Node 24 and that the smoke test hid it by inheriting NODE_TEST_CONTEXT (both fixed), and that only the trust-folder prompt appears at open; installed preflight needs guarded-scope.md and the plans, specs and tools-tests dirs although CLAUDE.md calls guarded scope optional
differs: the toy carries .gitkeep dirs and a guarded-scope.md to satisfy preflight (preflight untouched); the doc has a second variable TOY
open: preflight vs optional guarded scope is recorded as F25-D1; the quickstart is checked by one outside-agent live run only, F27 repeats it with an outsider
safe: none

## History
- 2026-12-06 16:56 branch fix wave 1: corrected after branch review (live run): node --test tests/ fails on Node 24 and the smoke test inherited NODE_TEST_CONTEXT so it passed falsely (task-1-report.md)
- 2026-12-06 17:05 branch fix wave 2: corrected after branch review (live run): the doc claimed a hooks/permissions approval prompt; only the trust-folder prompt appears (task-2-report.md)

## Measures
- window: 2026-12-06T21:41:08.000Z .. 2026-12-06T22:06:23.353Z; transcripts: 11
- implementer: 4 agents, 9.5 turns/agent, 2.82 actions/turn, 3.15 inner/script; scripts 0/1/2-3/4+: 3/1/20/10
- reviewer: 5 agents, 4.2 turns/agent, 3.14 actions/turn, 4.4 inner/script; scripts 0/1/2-3/4+: 0/1/5/9
- planner: 2 agents, 4 turns/agent, 4.25 actions/turn, 5.67 inner/script; scripts 0/1/2-3/4+: 0/2/0/4
- orchestrator: 1 sessions, 42 turns, 8 wait-only (0.8M reads), returns 11 (9.8k tok), printed 10.9k tok, advisor 0 calls (ctx n/a-n/a), context 61.4k to 132.4k, unattributed growth 39.2k (thinking 9.9k), re-writes 0 (0.0k tok; gap 5m-1h 0)
- re-writes: compaction 0 (0.0k tok); model switch 0 (0.0k tok); gap>1h 0 (0.0k tok); gap 5m-1h 0 (0.0k tok); prefix changed 0 (0.0k tok)
- zero-logged scripts: 3 of 55 (helper 0, tool 0, none 3)
- attempts: 4 rows over 2 tasks (0 unreadable); kinds: first 2, fix 2, escalate 0, re-specify 0, split 0; faults: input 0, context 0, unit 0; first-pass clean: 0; prep: used 0, stale 1, discarded 0
- findings: not recorded
- concerns: 0 of 2 reports
- summaries: 0 errors (safe 0); 1.9k tok of 447.4k ledger tokens, final context not usage (0.4%); cost rows unreadable 0
- history: 0 task fix rounds, 0 branch fix waves, 0 reports lost
- reads: 53 reads (266.1k tok); by type: planner 19 (36.3k tok), implementer 18 (101.4k tok), reviewer 15 (127.1k tok), main 1 (1.3k tok); tool code 5 (4.8k tok); graph snippets 0 (0.0k tok); partial 10
- not measured here: read-ahead time to first commit and waste (prep fates are on the attempts line); lanes (the umbrella's lanes marks line); untraced rules (validate-plan trace-untraced) and rulings (the item's Decisions)
- text in force: 2f1bac1
- owner: not asked
