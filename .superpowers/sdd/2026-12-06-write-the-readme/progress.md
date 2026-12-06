# SDD ledger — plan: docs/superpowers/plans/2026-12-06-write-the-readme.md

Branch `step/F26-write-the-readme`, worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F26-write-the-readme` (created 2026-12-06T22:11:08Z; plan written 2026-12-06).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| plan | planner | opus | 48089 | 66 s |
| plan fix | planner | opus | 30831 | 12 s |
| T1 | implementer | sonnet | 48179 | 78 s |
| T1 review | reviewer | sonnet | 50484 | 51 s |
| T2 | implementer | sonnet | 36884 | 26 s |
| T2 review | reviewer | sonnet | 32630 | 25 s |
| branch review | reviewer | opus | 34794 | 35 s |

Task 1: complete (commits 7324bab..e09862f, review approved: task-1-review.md)
Task 2: complete (commits e09862f..87d8410, review approved: task-2-review.md)

## Pre-flight scan
| scope | what was checked | finding |
|---|---|---|
| step configuration gate | CLAUDE.md, step/implementer/planner/reviewer missing-path ×7 | brace-listed shims all exist as files; framework.lock.json is written only into install targets; guarded-scope.md is optional and absent means nothing guarded; none touches F26 |

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | — |  | Check record verified (EXIT=0, 1760 pass); README and its test meet the task and the Review Focus, and the Claude Code claims match the repo. (task-1-review.md) |
| T2 | 1 | first | — |  | LICENSE is verbatim standard MIT with the owner's holder and year; full check reused at EXIT=0; no other files touched. (task-2-review.md) |

## Summary
did: README.md (thesis, the seven approved principles, what is specific to Claude Code, known limits, MIT licence, links to the quickstart and toy), LICENSE (standard MIT text, holder Fernando Nieto, 2026) and readme.test.mjs, which checks the five sections, seven principles, links, banned terms and that LICENSE matches the README's licence
found: the plan said the hooks are wired in settings.json; guard-write-scope.sh is wired in the planner and reviewer agent definitions, and the README says so; the licence match reads only LICENSE's first line
differs: the README names LICENSE as plain text, not a link, so the link check passes before LICENSE exists (it landed in task 2)
open: two soft minors from task 1 (a vague last sentence in the thesis; the plan's hook-wiring wording), neither a defect in the work; the README has not been read by an outsider (F27)
safe: none

## Measures
- window: 2026-12-06T22:11:08.000Z .. 2026-12-06T22:37:00.556Z; transcripts: 7
- planner: 2 agents, 5 turns/agent, 2.3 actions/turn, 2.88 inner/script; scripts 0/1/2-3/4+: 0/5/1/2
- reviewer: 3 agents, 6.3 turns/agent, 2.84 actions/turn, 3.38 inner/script; scripts 0/1/2-3/4+: 0/3/5/8
- implementer: 2 agents, 8 turns/agent, 3 actions/turn, 3.43 inner/script; scripts 0/1/2-3/4+: 1/0/7/6
- orchestrator: 1 sessions, 39 turns, 4 wait-only (0.4M reads), returns 7 (4.9k tok), printed 11.5k tok, advisor 0 calls (ctx n/a-n/a), context 65.9k to 118.2k, unattributed growth 27.4k (thinking 6.8k), re-writes 0 (0.0k tok; gap 5m-1h 0)
- re-writes: compaction 0 (0.0k tok); model switch 0 (0.0k tok); gap>1h 0 (0.0k tok); gap 5m-1h 0 (0.0k tok); prefix changed 0 (0.0k tok)
- zero-logged scripts: 1 of 38 (helper 0, tool 0, none 1)
- attempts: 2 rows over 2 tasks (0 unreadable); kinds: first 2, fix 0, escalate 0, re-specify 0, split 0; faults: input 0, context 0, unit 0; first-pass clean: 2; prep: used 0, stale 0, discarded 0
- findings: 2 tagged (rule id 0, rule none 2; check hard 0, soft 2)
- concerns: 0 of 2 reports
- summaries: 0 errors (safe 0); 1.0k tok of 281.9k ledger tokens, final context not usage (0.3%); cost rows unreadable 0
- history: 0 task fix rounds, 0 branch fix waves, 0 reports lost
- reads: 49 reads (166.4k tok); by type: planner 12 (17.5k tok), main 12 (11.9k tok), implementer 10 (47.3k tok), reviewer 15 (89.7k tok); tool code 4 (3.1k tok); graph snippets 0 (0.0k tok); partial 0
- not measured here: read-ahead time to first commit and waste (prep fates are on the attempts line); lanes (the umbrella's lanes marks line); untraced rules (validate-plan trace-untraced) and rulings (the item's Decisions)
- text in force: 2f1bac1
- owner: not asked
