# SDD ledger — plan: docs/superpowers/plans/2026-12-06-install-command.md

Branch `step/F3-install-command`, worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F3-install-command` (created 2026-12-06T06:40:32Z; plan written 2026-12-06).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| plan | planner | opus | 48693 | 63 s |
| T1 | implementer | opus | 35521 | 56 s |
| T1 review | reviewer | opus | 36764 | 32 s |
| T1 amend | planner | opus | 29746 | 11 s |
| T2 | implementer | opus | 37261 | 59 s |
| T2 review | reviewer | opus | 36303 | 23 s |
| T3 | implementer | sonnet | 28618 | 19 s |
| T3 review | reviewer | sonnet | 33713 | 24 s |
| branch review | reviewer | opus | 37383 | 30 s |

Task 1: complete (commits 8d8d6f010f66f52184a91489de9e84ab835524f9..02e1b9563ceaac01319c6b6618d131e612ed3f82, review approved: task-1-review.md)
Task 2: complete (commits d076c0b..4d1bf64, review approved: task-2-review.md)
Task 3: complete (commits 4d1bf64901df82d57339768fe8727d9c7be27983..ca09b2a80cc7b96d378e9b337e4e8016595e931a, review approved: task-3-review.md)

## Pre-flight scan
| scope | what was checked | finding |
|---|---|---|
| .claude/skills/step/SKILL.md | .claude/rules/prompts.md | missing path: an agent-world rule (prompt caps); cannot touch an F step; track B removes the clause |
| .claude/agents/planner.md | .claude/rules/pure-crates.md, .claude/rules/prompts.md | missing paths: agent-world rules (pure Rust crates, prompt caps); cannot touch an F step; track B removes the clauses |

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | — |  | the lib meets Task 1 and the Review Focus path-safety rules, and the full check passes (task-1-review.md) |
| T2 | 1 | first | — | used | the CLI and tests meet Task 2 and the full check (backlog-check, validate-plan, 1858 tests) passes (task-2-review.md) |
| T3 | 1 | first | — | used | the one bullet matches the CLI flags, lock and protections in install.mjs; full check EXIT=0 (task-3-review.md) |

## Summary
did: F3 adds a manifest (.claude/framework.json), lib/install.mjs (resolve a ref to a commit, list manifest files at it, plan writes and deletes inside safe paths) and the install.mjs init|sync command, which installs the pinned framework into a target repo's .claude/, writes .claude/framework.lock.json (source, ref, commit, files) and leaves the backlog, settings.json and project hooks and rules alone; a CLAUDE.md bullet documents it.
found: the lock file and identical files needed handling the plan did not state (the lock is protected in plans; identical files are not planned as writes, so the lock's file list comes from frameworkFiles); init refuses on conflicting files unless --force.
differs: T2's amend after T1 (plan rev 2); T2 wrote tests and CLI together without a separate failing run.
open: none
safe: none

## History
- 2026-12-06 01:53 plan rev 2 plan revision: amended T2 after T1's summary (task-1-review.md)

## Measures
- window: 2026-12-06T06:40:32.000Z .. 2026-12-06T06:57:45.975Z; transcripts: 9
- reviewer: 4 agents, 3.8 turns/agent, 3 actions/turn, 4.09 inner/script; scripts 0/1/2-3/4+: 1/0/3/7
- planner: 2 agents, 4 turns/agent, 3 actions/turn, 4 inner/script; scripts 0/1/2-3/4+: 0/1/2/3
- implementer: 3 agents, 5.3 turns/agent, 2.94 actions/turn, 3.62 inner/script; scripts 0/1/2-3/4+: 0/0/6/7
- orchestrator: 1 sessions, 29 turns, 9 wait-only (0.9M reads), returns 9 (5.7k tok), printed 13.2k tok, advisor 0 calls (ctx n/a-n/a), context 62.7k to 119.1k, unattributed growth 25.4k (thinking 4.4k), re-writes 0 (0.0k tok; gap 5m-1h 0)
- re-writes: compaction 0 (0.0k tok); model switch 0 (0.0k tok); gap>1h 0 (0.0k tok); gap 5m-1h 0 (0.0k tok); prefix changed 0 (0.0k tok)
- zero-logged scripts: 1 of 30 (helper 0, tool 0, none 1)
- attempts: 3 rows over 3 tasks (0 unreadable); kinds: first 3, fix 0, escalate 0, re-specify 0, split 0; faults: input 0, context 0, unit 0; first-pass clean: 3; prep: used 2, stale 0, discarded 0
- findings: not recorded
- concerns: 0 of 3 reports
- summaries: 0 errors (safe 0); 0.8k tok of 324.0k ledger tokens, final context not usage (0.3%); cost rows unreadable 0
- history: 0 task fix rounds, 0 branch fix waves, 0 reports lost
- reads: 56 reads (169.1k tok); by type: main 13 (13.6k tok), planner 10 (12.3k tok), implementer 16 (89.3k tok), reviewer 17 (53.9k tok); tool code 7 (6.0k tok); graph snippets 0 (0.0k tok); partial 4
- not measured here: read-ahead time to first commit and waste (prep fates are on the attempts line); lanes (the umbrella's lanes marks line); untraced rules (validate-plan trace-untraced) and rulings (the item's Decisions)
- text in force: 40ec9cf
- owner: not asked
