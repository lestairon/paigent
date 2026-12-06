# SDD ledger — plan: docs/superpowers/plans/2026-12-06-deferred-findings.md

Branch `step/F6-deferred-findings`, worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F6-deferred-findings` (created 2026-12-06T08:13:41Z; plan written 2026-12-06).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| plan | planner | opus | 53874 | 77 s |
| T1 | implementer | opus | 41910 | 43 s |
| T1 review | reviewer | opus | 36851 | 26 s |
| T2 | implementer | opus | 38165 | 50 s |
| T2 review | reviewer | opus | 35938 | 28 s |
| T3 | implementer | opus | 34047 | 37 s |
| T3 review | reviewer | opus | 37197 | 24 s |
| branch review | reviewer | opus | 36015 | 34 s |

Task 1: complete (commits f3b3aff54de567894d97153ec524999666aa0b47..f9f8b1c62cd1659a093f46ad3b4c6aa4cd54dfa6, review approved: task-1-review.md)
Task 2: complete (commits f9f8b1c..ddb9053, review approved: task-2-review.md)
Task 3: complete (commits ddb9053..bd0f731, review approved: task-3-review.md)

## Pre-flight scan
| scope | what was checked | finding |
|---|---|---|
| .claude/rules/prompts.md | missing-path | agent-world rule (prompt caps); cannot touch F6, named and gone on (CLAUDE.md) |
| .claude/rules/pure-crates.md | missing-path | agent-world rule (pure Rust crates); cannot touch F6, named and gone on (CLAUDE.md) |
| .claude/framework.lock.json | missing-path | written only into install targets; this repo is the source. F6 changes install.mjs behaviour on a target lock but reads no lock of its own repo |

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | — |  | owned set restricted to files the old commit shipped as ruled; tests cover delete, overwrite and init paths; full check passes (task-1-review.md) |
| T2 | 1 | first | — | used | symlink refusal built as briefed with lib and CLI tests for every mode and the full check passes (task-2-review.md) |
| T3 | 1 | first | — |  | self-repo repo:id gives one xref-unknown finding in depends and evidence as ruled; full check (backlog-check, validate-plan, 1881 tests) exits 0 (task-3-review.md) |

## Summary
did: F6 fixes the three open deferred records: F3-D1 (sync deletes or overwrites a lock entry only when the old commit shipped it, `oldFiles` from `frameworkFiles(source, oldLock.commit)`), F3-D2 (`symlinkIn` lstat walk; `planInstall` reports symlinks over every write, delete and the lock; the CLI exits 1 before any write, `--force` included, a symlinked target root still works) and F4-D1 (`checkSelfRef`: a `repo:id` naming this repo gives `xref-unknown` in `depends` and in evidence alike, its own id in `depends` stays `self-dependency`); CLAUDE.md documents the self-repo rule
found: two existing tests had to change with their fixes (install-lib 'sync overwrites locked files' now passes oldFiles; backlog-xref 'self' case rewritten to four cases); Task 3's commit also swept the step's ledger files into git, harmless since close-out commits the ledger
differs: Tasks 2 and 3 wrote tests together with the code, so no red run was recorded separately; Task 2's symlink walk also stops at ENOTDIR (reviewer: lets no symlink through); a missing self-repo id in `depends` changed from `unknown-dependency` to `xref-unknown`, as the F4-D1 ruling says
open: none; no fix round, no minors
safe: no pinned value changed; item files change only in the deferred records' states; test count 1877 on main to 1881 (T1 +2, T2 +2, T3 +0 net: its rewrite replaced one test), full check EXIT=0 with 0 fail

## Measures
- window: 2026-12-06T08:13:41.000Z .. 2026-12-06T08:20:53.622Z; transcripts: 8
- implementer: 3 agents, 6 turns/agent, 3.83 actions/turn, 4.6 inner/script; scripts 0/1/2-3/4+: 1/0/7/7
- reviewer: 4 agents, 3.5 turns/agent, 2.86 actions/turn, 4 inner/script; scripts 0/1/2-3/4+: 0/0/5/5
- planner: 1 agents, 6 turns/agent, 2.67 actions/turn, 3.2 inner/script; scripts 0/1/2-3/4+: 0/0/4/1
- orchestrator: 1 sessions, 21 turns, 1 wait-only (0.2M reads), returns 8 (6.1k tok), printed 3.8k tok, advisor 0 calls (ctx n/a-n/a), context 133.6k to 167.5k, unattributed growth 17.7k (thinking 3.3k), re-writes 0 (0.0k tok; gap 5m-1h 0)
- re-writes: compaction 0 (0.0k tok); model switch 0 (0.0k tok); gap>1h 0 (0.0k tok); gap 5m-1h 0 (0.0k tok); prefix changed 0 (0.0k tok)
- zero-logged scripts: 1 of 30 (helper 0, tool 0, none 1)
- attempts: 3 rows over 3 tasks (0 unreadable); kinds: first 3, fix 0, escalate 0, re-specify 0, split 0; faults: input 0, context 0, unit 0; first-pass clean: 3; prep: used 1, stale 0, discarded 0
- findings: not recorded
- concerns: 0 of 3 reports
- summaries: 0 errors (safe 0); 1.8k tok of 314.0k ledger tokens, final context not usage (0.6%); cost rows unreadable 0
- history: 0 task fix rounds, 0 branch fix waves, 0 reports lost
- reads: 67 reads (237.3k tok); by type: main 14 (15.9k tok), planner 12 (23.2k tok), implementer 27 (142.1k tok), reviewer 14 (56.1k tok); tool code 21 (29.8k tok); graph snippets 0 (0.0k tok); partial 1
- not measured here: read-ahead time to first commit and waste (prep fates are on the attempts line); lanes (the umbrella's lanes marks line); untraced rules (validate-plan trace-untraced) and rulings (the item's Decisions)
- text in force: 40ec9cf
- owner: not asked
