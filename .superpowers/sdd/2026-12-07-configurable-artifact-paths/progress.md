# SDD ledger — plan: docs/superpowers/plans/2026-12-07-configurable-artifact-paths.md

Branch `step/F40-configurable-artifact-paths`, worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F40-configurable-artifact-paths` (created 2026-12-07T12:01:03Z; plan written 2026-12-07).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| T1 | implementer | opus | 34784 | 45 s |
| T1 review | reviewer | opus | 35224 | 23 s |
| T2 | implementer | opus | 49972 | 66 s |
| T2 review | reviewer | opus | 42471 | 25 s |
| T3 | implementer | opus | 97948 | 185 s |
| T3 review | reviewer | opus | 63992 | 32 s |
| T4 | implementer | opus | 44701 | 68 s |
| T4 review | reviewer | opus | 37722 | 25 s |
| T5 | implementer | opus | 49331 | 54 s |
| T5 review | reviewer | opus | 37722 | 22 s |
| T6 | implementer | opus | 51973 | 89 s |
| T6 review | reviewer | opus | 46855 | 24 s |
| T7 | implementer | opus | 48959 | 49 s |
| T6 fix 1 | implementer | opus | 42574 | 57 s |
| T6 re-review 1 | reviewer | sonnet | 46788 | 53 s |
| T7 try 2 | implementer | opus | 35159 | 35 s |
| T7 review | reviewer | opus | 34459 | 24 s |
| branch review | reviewer | opus | 38464 | 51 s |

Task 1: complete (commits 76e3dce..de18585, review approved: task-1-review.md)
Task 2: complete (commits de18585..153bf80, review approved: task-2-review.md)
Task 3: complete (commits 153bf80..cf198fb, review approved: task-3-review.md)
Task 4: complete (commits cf198fb..fffd6fe, review approved: task-4-review.md)
Task 5: complete (commits fffd6fe..d16ca6b, review approved: task-5-review.md)
Task 6: complete (commits d16ca6b..aa07291, review approved: task-6-review.md)
Task 7: complete (commits 78c6190..d2b8c8c, review approved: task-7-review.md)

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | — |  | approved; reader matches Interfaces, all listed rejections tested, check record verified EXIT=0 (1812 pass) (task-1-review.md) |
| T2 | 1 | first | — |  | approved; diff matches Task 2 Interfaces, tests use a non-default ledger, check record verified EXIT=0 (1815 pass) (task-2-review.md) |
| T3 | 1 | first | — |  | approved; every brief reader uses the configured ledger/plans with tests on non-default roots, check record verified EXIT=0 (1823 pass) (task-3-review.md) |
| T4 | 1 | first | — |  | every brief and Review Focus case is built and tested; the record verified EXIT=0; only polish findings (task-4-review.md) |
| T5 | 1 | first | — |  | diff builds Task 5 as specified with tests; check record verified EXIT=0, 1842 pass 0 fail (task-5-review.md) |
| T6 | 1 | first | — |  | approved; text and guards match Task 6, new test asserts it, check record verified EXIT=0 (1845 pass) (task-6-review.md) |
| T6 | 2 | fix | — |  | backticks removed everywhere preflight scans, preflight back to the 7 baseline findings, toy test passes, full check EXIT=0 on a clean clone of the tip (task-6-review.md) |
| T7 | 1 | first | — |  | approved; test builds every Step 1 assertion, check record verified EXIT=0 (1846 pass, 0 fail) (task-7-review.md) |

## Summary
did: .claude/paths.json (plans, specs, ledger; defaults today's directories) is read by one core reader, artifact-paths.mjs, and used by the core history lookup, the tool readers (check-record, task-commits, view-paths, context-pack, deferred-backfill, close-measures, workspace.ts, backlog-view), the write-scope hook (@plans/@specs/@ledger tokens), preflight and install's printed lines; agent and /step text name the directories by role; a second toy test runs with work/ paths
found: preflight reads any backticked .claude/ path as a required file, which Task 6 broke and its fix round (78c6190) repaired; the hook's CommonJS node -e loads the ESM reader by dynamic import
differs: resolveServable/refusal gained an optional top parameter; snapshot and close-measures fall back to defaults on a bad paths.json while context-pack, deferred-backfill and workspace.ts exit 2; an unknown hook token allows nothing
open: four branch minors deferred (close-measures import placement and duplicate helper, snapshot resolveServable shadowing, raw tokens in hook deny messages, the hook's own copy of the default paths); spec-rules.md keeps its default glob (known limit in README)
safe: one pinned value re-pinned as planned (install-cli.test.mjs printed hook line); no guarded-scope paths; preflight still shows only the 7 baseline findings

## History
- 2026-12-07 17:10 T6 fix round: Task 7 found backticked .claude/paths.json (T6) fails preflight missing-path in toy test and adds 5 findings here (task-7-report.md)

## Measures
- window: 2026-12-07T12:01:03.000Z .. 2026-12-07T22:14:57.000Z; transcripts: 18
- implementer: 9 agents, 8.9 turns/agent, 4.35 actions/turn, 4.9 inner/script; scripts 0/1/2-3/4+: 2/9/32/28
- reviewer: 9 agents, 5 turns/agent, 2.2 actions/turn, 2.75 inner/script; scripts 0/1/2-3/4+: 4/3/21/8
- orchestrator: 1 sessions, 43 turns, 14 wait-only (1.5M reads), returns 18 (15.2k tok), printed 9.0k tok, advisor 0 calls (ctx n/a-n/a), context 73.0k to 136.2k, unattributed growth 32.3k (thinking 4.9k), re-writes 1 (99.6k tok; gap 5m-1h 0)
- re-writes: compaction 0 (0.0k tok); model switch 0 (0.0k tok); gap>1h 0 (0.0k tok); gap 5m-1h 0 (0.0k tok); prefix changed 0 (0.0k tok)
- zero-logged scripts: 6 of 107 (helper 0, tool 0, none 6)
- attempts: 8 rows over 7 tasks (0 unreadable); kinds: first 7, fix 1, escalate 0, re-specify 0, split 0; faults: input 0, context 0, unit 0; first-pass clean: 6; prep: used 0, stale 0, discarded 0
- findings: not recorded
- concerns: 0 of 7 reports
- summaries: 0 errors (safe 0); 3.3k tok of 839.1k ledger tokens, final context not usage (0.4%); cost rows unreadable 0
- history: 1 task fix rounds, 0 branch fix waves, 0 reports lost
- reads: 157 reads (749.7k tok); by type: main 22 (19.0k tok), implementer 102 (628.5k tok), reviewer 33 (102.2k tok); tool code 42 (104.1k tok); graph snippets 0 (0.0k tok); partial 5
- not measured here: read-ahead time to first commit and waste (prep fates are on the attempts line); lanes (the umbrella's lanes marks line); untraced rules (validate-plan trace-untraced) and rulings (the item's Decisions)
- text in force: 980f632
- owner: not asked
- text in force: 980f632
- owner: not asked
