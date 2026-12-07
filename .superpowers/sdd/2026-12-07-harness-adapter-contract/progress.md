# SDD ledger — plan: docs/superpowers/plans/2026-12-07-harness-adapter-contract.md

Branch `step/F42-harness-adapter-contract`, worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F42-harness-adapter-contract` (created 2026-12-07T23:11:38Z; plan written 2026-12-07).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| T1 | implementer | opus | 47935 | 118 s |
| T1 review | reviewer | opus | 41041 | 36 s |
| T2 | implementer | opus | 69248 | 182 s |
| T2 review | reviewer | opus | 54757 | 51 s |
| T3 | implementer | opus | 66926 | 97 s |
| T3 review | reviewer | opus | 55012 | 70 s |
| branch review | reviewer | opus | 56885 | 71 s |

Task 1: complete (commits 6ddefde..f7caf63, review approved: task-1-review.md)
Task 2: complete (commits f7caf63..ab9d94e, review approved: task-2-review.md)
Task 3: complete (commits ab9d94e..3c8bb88, review approved: task-3-review.md)

## Pre-flight scan
| scope | what was checked | finding |
|---|---|---|
| step | codebase-memory index | graph: indexed |

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | — |  | the lib and tests build every interface, regex, error message and sample the brief names, and the verified full check record shows EXIT=0 (task-1-review.md) |
| T2 | 1 | first | — | used | the four blocks are fenced byte for byte with the exact layout, the three neutral edits and the F41 re-pin match the plan, the new test builds every assertion, and the verified record shows EXIT=0 (task-2-review.md) |
| T3 | 1 | first | — | used | every brief item is built and tested, hook and tool claims match the code, full check record verified EXIT=0; one minor exit-code inaccuracy inherited from the brief (task-3-review.md) |

## Summary
did: added the harness fragment lib, fenced each agent's Claude Code script block as a marked fragment with harness-neutral shared text and a test, wrote docs/harness-contract.md (C1-C8) and renamed the README section to Harnesses naming the transcript measures
found: the measures exit 2, not 1, when the transcript folder is missing, so the contract doc's wording at line 109 is wrong; reviewer.md names **The check.** inside its fragment, so its test finds the paragraph by its line start
differs: none
open: contract doc line 109 exit-code wording and the loose positive-sample asserts in harness-fragment.test.mjs (both deferred)
safe: planned re-pins only (graph-optional-text expectations, readme HEADINGS); no guarded scope; ran with F15 unclosed on the owner's order

## History

## Measures
- window: 2026-12-07T23:00:00.000Z .. 2026-12-07T23:24:02.000Z; transcripts: 8
- reviewer: 4 agents, 6.5 turns/agent, 3.23 actions/turn, 3.82 inner/script; scripts 0/1/2-3/4+: 4/3/5/10
- implementer: 3 agents, 12.3 turns/agent, 3.24 actions/turn, 3.53 inner/script; scripts 0/1/2-3/4+: 1/4/19/10
- planner: 1 agents, 21 turns/agent, 4.19 actions/turn, 4.4 inner/script; scripts 0/1/2-3/4+: 6/0/3/11
- orchestrator: 1 sessions, 27 turns, 7 wait-only (0.6M reads), returns 8 (7.9k tok), printed 4.6k tok, advisor 0 calls (ctx n/a-n/a), context 60.6k to 100.6k, unattributed growth 19.4k (thinking 2.2k), re-writes 0 (0.0k tok; gap 5m-1h 0)
- re-writes: compaction 0 (0.0k tok); model switch 0 (0.0k tok); gap>1h 0 (0.0k tok); gap 5m-1h 0 (0.0k tok); prefix changed 0 (0.0k tok)
- zero-logged scripts: 11 of 76 (helper 0, tool 1, none 10)
- attempts: 3 rows over 3 tasks (0 unreadable); kinds: first 3, fix 0, escalate 0, re-specify 0, split 0; faults: input 0, context 0, unit 0; first-pass clean: 3; prep: used 2, stale 0, discarded 0
- findings: not recorded
- concerns: 0 of 3 reports
- summaries: 0 errors (safe 0); 1.6k tok of 391.8k ledger tokens, final context not usage (0.4%); cost rows unreadable 0
- history: 0 task fix rounds, 0 branch fix waves, 0 reports lost
- reads: 160 reads (607.7k tok); by type: main 8 (16.7k tok), planner 51 (142.5k tok), implementer 52 (290.3k tok), reviewer 49 (158.1k tok); tool code 34 (53.5k tok); graph snippets 0 (0.0k tok); partial 5
- not measured here: read-ahead time to first commit and waste (prep fates are on the attempts line); lanes (the umbrella's lanes marks line); untraced rules (validate-plan trace-untraced) and rulings (the item's Decisions)
- text in force: d89a9b0
- owner: not asked
