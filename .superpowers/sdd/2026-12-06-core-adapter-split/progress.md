# SDD ledger — plan: docs/superpowers/plans/2026-12-06-core-adapter-split.md

Branch `step/F23-core-adapter-split`, worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F23-core-adapter-split` (plan written 2026-12-06).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| plan | planner | opus | 105474 | 248 s |
| T1 | implementer | opus | 66174 | 243 s |
| T1 review | reviewer | opus | 40598 | 37 s |
| T2 | implementer | opus | 46703 | 143 s |
| T2 review | reviewer | opus | 37810 | 37 s |
| branch review | reviewer | opus | 40927 | 42 s |

Task 1: complete (commits 5d62119..47644de, review approved: task-1-review.md)
Task 2: complete (commits 47644de..c3808e4, review approved: task-2-review.md)

## Pre-flight scan
| scope | what was checked | finding |
|---|---|---|
| .claude/rules/prompts.md | missing-path | agent-world rule (prompt caps); cannot touch F23, named and gone on (CLAUDE.md) |
| .claude/rules/pure-crates.md | missing-path | agent-world rule (pure Rust crates); cannot touch F23, named and gone on (CLAUDE.md) |
| .claude/framework.lock.json | missing-path | absent by design: install writes it into target projects |

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | — |  | pure git-mv move with byte-identical CLIs and working shims; full check 1913/1913 EXIT=0 (task-1-review.md) |
| T2 | 1 | first | — | used | core tests pass alone and in full check EXIT=0; both departures are forced by adapter dependencies the Context missed (task-2-review.md) |

## Summary
did: core (3 CLIs + 29 libs) moved to .claude/core/ behind one-line CLI shims at the old .claude/tools/ paths; 28 core tests moved to .claude/core/tests/ with a core-isolation test; core tests pass alone (367/367 from a temp copy of .claude/core/); framework.json ships core/ and excludes core/tests/; CLAUDE.md names both test globs and the layout
found: the plan's Context missed four importers outside .claude/ (scripts/study-refs.mjs, three model-routing study scripts), an adapter-test import in review-passes.test.mjs and the ledger-e2e fixture consumer, all fixed in-branch; deferred-backfill still expands a bare lib/<name>.mjs to .claude/tools/lib/, where core libs no longer live
differs: four non-.claude importers repointed; the PASS_KEYS-vs-reviewer.md case moved to reviewer-pass-lines-text.test.mjs; fixtures/ledgers copied, not moved; the S92 dependency is a plan note, not a gate (owner ruling)
open: s50-check.test.mjs (docs/studies, outside the full check) fails on a missing plan file, same on main; shims and old caller paths stay until F24 or after S92; ledger fixtures now exist in both trees; deferred-backfill lib path expansion (F23-D1)
safe: no pinned values changed; no economy or saboteur scope; full check EXIT=0 (367 core + 1544 tools)

## Measures
- window: 2026-12-06T00:00:00.000Z .. 2026-12-06T12:15:34.110Z; transcripts: 6
- reviewer: 3 agents, 4.7 turns/agent, 3.93 actions/turn, 5 inner/script; scripts 0/1/2-3/4+: 0/1/3/7
- implementer: 2 agents, 19 turns/agent, 13.74 actions/turn, 14.5 inner/script; scripts 0/1/2-3/4+: 5/9/8/14
- planner: 1 agents, 11 turns/agent, 6.82 actions/turn, 7.5 inner/script; scripts 0/1/2-3/4+: 0/1/2/7
- orchestrator: 1 sessions, 1 turns, 0 wait-only (0.0M reads), returns 0 (0.0k tok), printed 0.0k tok, advisor 0 calls (ctx n/a-n/a), context 113.7k to 113.7k, unattributed growth -0.6k (thinking 1.6k), re-writes 0 (0.0k tok; gap 5m-1h 0)
- re-writes: compaction 0 (0.0k tok); model switch 0 (0.0k tok); gap>1h 0 (0.0k tok); gap 5m-1h 0 (0.0k tok); prefix changed 0 (0.0k tok)
- zero-logged scripts: 5 of 57 (helper 0, tool 0, none 5)
- attempts: 2 rows over 2 tasks (0 unreadable); kinds: first 2, fix 0, escalate 0, re-specify 0, split 0; faults: input 0, context 0, unit 0; first-pass clean: 2; prep: used 1, stale 0, discarded 0
- findings: not recorded
- concerns: 0 of 2 reports
- summaries: 0 errors (safe 0); 1.6k tok of 337.7k ledger tokens, final context not usage (0.5%); cost rows unreadable 0
- history: 0 task fix rounds, 0 branch fix waves, 0 reports lost
- reads: 349 reads (968.3k tok); by type: main 10 (9.1k tok), planner 51 (92.1k tok), implementer 278 (771.7k tok), reviewer 10 (95.4k tok); tool code 274 (527.7k tok); graph snippets 0 (0.0k tok); partial 1
- not measured here: read-ahead time to first commit and waste (prep fates are on the attempts line); lanes (the umbrella's lanes marks line); untraced rules (validate-plan trace-untraced) and rulings (the item's Decisions)
- text in force: 40ec9cf
- owner: not asked
