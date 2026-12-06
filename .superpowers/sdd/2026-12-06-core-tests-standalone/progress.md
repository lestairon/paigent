# SDD ledger — plan: docs/superpowers/plans/2026-12-06-core-tests-standalone.md

Branch `step/F2-core-tests-standalone`, worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F2-core-tests-standalone` (created 2026-12-06T06:17:49Z; plan written 2026-12-06).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| plan | planner | opus | 46170 | 71 s |
| T1 | implementer | sonnet | 42450 | 65 s |
| T1 review | reviewer | sonnet | 44814 | 70 s |
| T1 amend | planner | opus | 62029 | 57 s |
| T1 re-review 1 | reviewer | sonnet | 33228 | 25 s |
| T2 | implementer | opus | 39159 | 52 s |
| T2 review | reviewer | opus | 35689 | 32 s |
| T3 | implementer | opus | 42763 | 69 s |
| T3 review | reviewer | opus | 40079 | 32 s |
| T4 | implementer | opus | 34807 | 33 s |
| T4 review | reviewer | opus | 30773 | 21 s |
| branch review | reviewer | opus | 35059 | 58 s |
| branch fix 1 | implementer | sonnet | 45686 | 93 s |
| branch re-review 1 | reviewer | sonnet | 45645 | 48 s |

Task 1: complete (commits c6cb9e1..e6914e6, review approved: task-1-review.md)
Task 2: complete (commits 8a5d064..5a68142, review approved: task-2-review.md)
Task 3: complete (commits 5a68142..22c0cef, review approved: task-3-review.md)
Task 4: complete (commits 22c0cef..b9addf8, review approved: task-4-review.md)

## Pre-flight scan
| scope | what was checked | finding |
|---|---|---|
| rules/prompts.md | missing path cited by .claude/skills/step/SKILL.md and .claude/agents/planner.md | agent-world rule (prompt caps); cannot touch an F step; named, went on (CLAUDE.md) |
| rules/pure-crates.md | missing path cited by .claude/agents/planner.md | agent-world rule (pure Rust crates); cannot touch an F step; named, went on (CLAUDE.md) |

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | unit |  | approved over EXIT=1; the task's file passes 39 of 39 on a byte-identical fixture, no assertion touched, and no file newly fails; the suite is still red on T2 to T4 files and one out-of-plan file (task-1-review.md) |
| T1 | 2 | fix | — |  | Task 1's own full check under plan rev 2 exits 0 (1799 of 1799 pass), and the plan revision touched no built file (task-1-review.md) |
| T2 | 1 | first | — |  | fixtures are byte-identical to the tag, one drop has a reason comment, assertions are unchanged, and Task 2 full check passed 1822/0 (task-2-review.md) |
| T3 | 1 | first | — |  | fixtures byte-identical to the tag, path-only edits with source comments, Task 3 full check 1835/0 EXIT=0 (task-3-review.md) |
| T4 | 1 | first | — |  | golden hunks confined to the summary block and match pane output, S35 drop has a reason, full suite 1848/0 EXIT=0 (task-4-review.md) |
| T4 | 2 | fix | — |  | all four tests that walk a temp repo's .git now disable auto-maintenance, no assertion changed, tests only, three full checks EXIT=0 (1848/0) (task-4-review.md) |

## Summary
did: F2's core tests now pass without agent-world data: four test files read committed byte-identical fixtures from agent-world's framework-extraction-point (fff gate, two ledgers' progress/plan files, rule plans), the S35 item test is dropped with a reason, the three pane goldens are refreshed, and four backlog-view tests turn off git auto-maintenance in their temp repos; the unrestricted suite is EXIT=0 three times (1848 pass, 0 fail).
found: the baseline was 49 failures, not 50: backlog-view-unit (stale goldens, SUMMARY_ROW=true) was outside the first plan and rules-text did not fail; backlog-view-rules was flaky from git's detached auto-maintenance (maintenance.lock ENOENT), found by the branch review.
differs: plan rev 2 gave each task a full check that can reach EXIT=0 (suite minus files a later task owns) because the hard check made Task 1's approval over a red whole-suite check a changes_requested; Task 4 took the golden refresh; a branch fix wave added the git config.
open: none
safe: no assertion weakened; only .claude/tools/tests/ edited (plus plan, item, ledger); no pinned values changed but the three pane goldens' summary blocks, named in the plan.

## History
- 2026-12-06 01:24 plan rev 2 plan revision: hard check overturned T1's approval (suite red until T4); per-task full check added and backlog-view-unit goldens put in T4 (task-1-review.md)
- 2026-12-06 01:33 branch fix wave 1: corrected after branch review: git auto-maintenance race (maintenance.lock ENOENT) made backlog-view-rules flaky; gc.auto=0 and maintenance.auto=false in the git helper of four backlog-view tests (branch-review.md, task-4-report.md, task-4-review.md)

## Measures
- window: 2026-12-06T00:00:00.000Z .. 2026-12-06T06:35:03.717Z; transcripts: 14
- implementer: 5 agents, 9 turns/agent, 9.67 actions/turn, 10.88 inner/script; scripts 0/1/2-3/4+: 2/3/15/20
- reviewer: 7 agents, 6 turns/agent, 3.33 actions/turn, 4 inner/script; scripts 0/1/2-3/4+: 0/2/15/18
- planner: 2 agents, 7 turns/agent, 2.93 actions/turn, 3.42 inner/script; scripts 0/1/2-3/4+: 1/2/5/4
- orchestrator: 1 sessions, 46 turns, 13 wait-only (1.5M reads), returns 14 (12.5k tok), printed 11.1k tok, advisor 0 calls (ctx n/a-n/a), context 62.2k to 144.5k, unattributed growth 44.5k (thinking 11.7k), re-writes 0 (0.0k tok; gap 5m-1h 0)
- re-writes: compaction 0 (0.0k tok); model switch 0 (0.0k tok); gap>1h 0 (0.0k tok); gap 5m-1h 0 (0.0k tok); prefix changed 0 (0.0k tok)
- zero-logged scripts: 3 of 87 (helper 0, tool 0, none 3)
- attempts: 6 rows over 4 tasks (0 unreadable); kinds: first 4, fix 2, escalate 0, re-specify 0, split 0; faults: input 0, context 0, unit 1; first-pass clean: 2; prep: used 0, stale 0, discarded 0
- findings: 2 tagged (rule id 0, rule none 2; check hard 0, soft 2)
- concerns: 0 of 4 reports
- summaries: 0 errors (safe 0); 2.1k tok of 578.4k ledger tokens, final context not usage (0.4%); cost rows unreadable 0
- history: 0 task fix rounds, 1 branch fix waves, 0 reports lost
- reads: 100 reads (813.1k tok); by type: planner 17 (18.8k tok), implementer 50 (310.6k tok), reviewer 33 (483.6k tok); tool code 37 (77.2k tok); graph snippets 0 (0.0k tok); partial 12
- not measured here: read-ahead time to first commit and waste (prep fates are on the attempts line); lanes (the umbrella's lanes marks line); untraced rules (validate-plan trace-untraced) and rulings (the item's Decisions)
- text in force: 40ec9cf
- owner: not asked
