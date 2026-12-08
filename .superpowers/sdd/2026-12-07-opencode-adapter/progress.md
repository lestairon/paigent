# SDD ledger — plan: docs/superpowers/plans/2026-12-07-opencode-adapter.md

Branch `step/F43-opencode-adapter`, worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F43-opencode-adapter` (created 2026-12-07T23:51:15Z; plan written 2026-12-07).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| plan | planner | opus | 185668 | 725 s |
| T1 | implementer | opus | 62162 | 181 s |
| T1 review | reviewer | opus | 59620 | 62 s |
| T2 | implementer | sonnet | 59435 | 79 s |
| T2 review | reviewer | sonnet | 41765 | 36 s |
| T3 | implementer | sonnet | 52197 | 71 s |
| T3 review | reviewer | sonnet | 47585 | 45 s |
| T4 fix 1 | implementer | opus | 51983 | 126 s |
| T4 review | reviewer | opus | 53246 | 83 s |
| T5 | implementer | opus | 88475 | 268 s |
| T5 review | reviewer | opus | 56519 | 130 s |
| T6 | implementer | opus | 85275 | 256 s |
| T6 review | reviewer | opus | 60123 | 68 s |
| branch review | reviewer | opus | 94331 | 213 s |

Task 1: complete (commits d93a6f8..951aa59, review approved: task-1-review.md)
Task 2: complete (commits 951aa59..6bf8987, review approved: task-2-review.md)
Task 3: complete (commits 6bf8987..0241e15, review approved: task-3-review.md)
Task 4: complete (commits 0241e15..ea07387, review approved: task-4-review.md)
Task 5: complete (commits ea07387..324ff15, review approved: task-5-review.md)
Task 6: complete (commits 324ff15..25f94fe, review approved: task-6-review.md)

## Pre-flight scan
| scope | what was checked | finding |
|---|---|---|
| step | codebase-memory index | graph: indexed |

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | — |  | four fragments carry every claude-code duty in plain tool use, manifest ships adapters/, verified check record EXIT=0 (task-1-review.md) |
| T2 | 1 | first | — |  | command matches the brief, its table claims check out against spawn-wait, preflight, backlog-check and close-measures, and the check record verifies EXIT=0; only minor wording gaps remain (task-2-review.md) |
| T3 | 1 | first | — |  | plugin and tests match the brief and the Owner decisions ruling, check record verifies EXIT=0; only minor comment and test polish remain (task-3-review.md) |
| T4 | 1 | first | — |  | generator and tests meet every brief case and the C2 write-scope focus; the check record verifies EXIT=0 (node 1913 pass, 0 fail); only minor edge cases remain (task-4-review.md) |
| T5 | 1 | first | — | used | every brief interface and all 11 test cases are built and the install Review Focus holds; the check record verifies EXIT=0 (node 1924 pass, 0 fail); only minor polish remains (task-5-review.md) |
| T6 | 1 | first | — | used | every brief docs item is built and matches the generator, plugin, command and measures code; check record verifies EXIT=0 (node 1925 pass, 0 fail); one minor quickstart polish (task-6-review.md) |

## Summary
did: install.mjs init|sync --harness opencode [--model <tier>=<provider/model>] generates 8 OpenCode agents (role x tier, path-limited write permissions), the /step command (root, gate and digest blocks plus a Claude Code to OpenCode translation table over the step skill) and the plugin (read log, backlog digest once per session); all are tracked in the lock and regenerated or removed on sync; the contract, README, quickstart (2b), CLAUDE.md and docs/opencode-trial.md name OpenCode
found: the plugin's hook names and ctx fields, the permission glob matching and whether a subagent call blocks are unverified OpenCode assumptions, each listed in the trial log; impl-T4-1 hit the usage limit after its commit and a full check, and its fresh successor found the commit met the brief
differs: install may now write outside .claude/ (only .opencode/{agents,commands,plugins}/, only with --harness); the Done-when live-run clause moved to F38 by the F43 ruling
open: the live OpenCode quickstart run and the filled trial log are F38's; minor polish deferred as records
safe: no guarded scope; no pinned values changed; isProtected unchanged; framework.json include gains adapters/

## History
- 2026-12-07 22:01 T4 report lost: impl-T4-1 hit the usage limit after commit ea07387 and a full check; no report or marker (impl-T4-1.done) (task-4-report.md)

## Measures
- window: 2026-12-07T23:38:00.000Z .. 2026-12-08T03:22:18.098Z; transcripts: 15
- planner: 1 agents, 19 turns/agent, 3.74 actions/turn, 3.94 inner/script; scripts 0/1/2-3/4+: 3/3/6/6
- reviewer: 7 agents, 8.1 turns/agent, 2.56 actions/turn, 2.98 inner/script; scripts 0/1/2-3/4+: 14/3/15/17
- implementer: 7 agents, 12.9 turns/agent, 3.26 actions/turn, 3.49 inner/script; scripts 0/1/2-3/4+: 4/14/30/36
- orchestrator: 1 sessions, 45 turns, 12 wait-only (1.2M reads), returns 15 (13.9k tok), printed 11.7k tok, advisor 0 calls (ctx n/a-n/a), context 62.0k to 132.8k, unattributed growth 35.7k (thinking 4.9k), re-writes 1 (100.5k tok; gap 5m-1h 0)
- re-writes: compaction 0 (0.0k tok); model switch 0 (0.0k tok); gap>1h 0 (0.0k tok); gap 5m-1h 0 (0.0k tok); prefix changed 0 (0.0k tok)
- zero-logged scripts: 21 of 151 (helper 1, tool 1, none 19)
- attempts: 6 rows over 6 tasks (0 unreadable); kinds: first 6, fix 0, escalate 0, re-specify 0, split 0; faults: input 0, context 0, unit 0; first-pass clean: 6; prep: used 2, stale 0, discarded 0
- findings: 5 tagged (rule id 0, rule none 5; check hard 0, soft 5)
- concerns: 1 of 6 reports
- summaries: 1 errors (safe 0); 3.4k tok of 998.4k ledger tokens, final context not usage (0.3%); cost rows unreadable 0
- history: 0 task fix rounds, 0 branch fix waves, 1 reports lost
- reads: 229 reads (847.6k tok); by type: planner 50 (154.7k tok), main 9 (56.1k tok), implementer 101 (384.6k tok), reviewer 69 (252.2k tok); tool code 46 (61.3k tok); graph snippets 0 (0.0k tok); partial 13
- not measured here: read-ahead time to first commit and waste (prep fates are on the attempts line); lanes (the umbrella's lanes marks line); untraced rules (validate-plan trace-untraced) and rulings (the item's Decisions)
- text in force: ab9d94e
- owner: not asked
