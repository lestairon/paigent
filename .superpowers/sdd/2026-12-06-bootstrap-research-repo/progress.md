# SDD ledger — plan: docs/superpowers/plans/2026-12-06-bootstrap-research-repo.md

Branch `step/F22-bootstrap-the-research-repo-m6`, worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F22-bootstrap-the-research-repo-m6` (created 2026-12-06T09:34:42Z; plan written 2026-12-06).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| T1 | implementer | opus | 36532 | 37 s |
| T1 review | reviewer | opus | 36864 | 27 s |
| T2 | implementer | opus | 39975 | 58 s |
| T2 review | reviewer | opus | 39013 | 28 s |
| branch review | reviewer | opus | 45637 | 49 s |

Task 1: complete (commits c223103..c223103, review approved: task-1-review.md)
Task 2: complete (commits c223103..98d4454, review approved: task-2-review.md)

## Pre-flight scan
| scope | what was checked | finding |
|---|---|---|
| .claude/rules/prompts.md | missing-path | agent-world rule (prompt caps); cannot touch F22, named and gone on (CLAUDE.md) |
| .claude/rules/pure-crates.md | missing-path | agent-world rule (pure Rust crates); cannot touch F22, named and gone on (CLAUDE.md) |
| .claude/framework.lock.json | missing-path | written only into install targets; this repo is the source; F22 creates the research repo as a target outside this checkout |

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | — |  | init from main with correct lock, tree matches manifest, --check exits 0, repo clean; write-mode run is the plan's own mechanism (task-1-review.md) |
| T2 | 1 | first | — | used | all 30 items match the key-to-id map and backlog-check --check exits 0 (run by reviewer) (task-2-review.md) |

## Summary
did: created the local git repo /home/lestairon/projects/research (commits c223103 and 98d4454), installed the framework from agent-pipeline main (51883c7, 90 files, lock source /home/lestairon/projects/agent-pipeline) and imported tracks C and E as R1 to R30, with docs/research-plan-keys.md as the key-to-id map; --check there exits 0 (30 items)
found: an empty backlog index needs one write-mode run of backlog-check.mjs before --check passes; single-quoted YAML titles keep their quote characters, so post titles are stored as the text inside the spec's outer quotes
differs: cross-repo depends are written repo:id (A6=F14, A1=F9, B3=F25), not repo:key, and Track E's umbrella (R15, order 10) sits above Track C's (R1, order 20); both are plan rulings, and no settings.json was written
open: none
safe: no --force, no remote, no push, no settings.json in the research repo, no id from the research repo in agent-pipeline, no pinned values touched

## Measures
- window: 2026-12-06T09:34:42.000Z .. 2026-12-06T09:48:52.000Z; transcripts: 7
- reviewer: 3 agents, 4.7 turns/agent, 7.71 actions/turn, 9.82 inner/script; scripts 0/1/2-3/4+: 0/1/3/7
- planner: 2 agents, 7.5 turns/agent, 2.53 actions/turn, 2.92 inner/script; scripts 0/1/2-3/4+: 2/2/5/4
- implementer: 2 agents, 6 turns/agent, 11.08 actions/turn, 13.3 inner/script; scripts 0/1/2-3/4+: 0/0/2/8
- orchestrator: 1 sessions, 20 turns, 4 wait-only (0.3M reads), returns 7 (5.3k tok), printed 5.3k tok, advisor 0 calls (ctx n/a-n/a), context 67.4k to 93.8k, unattributed growth 11.0k (thinking 3.0k), re-writes 1 (56.5k tok; gap 5m-1h 1)
- re-writes: compaction 0 (0.0k tok); model switch 0 (0.0k tok); gap>1h 0 (0.0k tok); gap 5m-1h 0 (0.0k tok); prefix changed 0 (0.0k tok)
- zero-logged scripts: 2 of 34 (helper 0, tool 0, none 2)
- attempts: 2 rows over 2 tasks (0 unreadable); kinds: first 2, fix 0, escalate 0, re-specify 0, split 0; faults: input 0, context 0, unit 0; first-pass clean: 2; prep: used 1, stale 0, discarded 0
- findings: not recorded
- concerns: 0 of 2 reports
- summaries: 0 errors (safe 0); 1.0k tok of 198.0k ledger tokens, final context not usage (0.5%); cost rows unreadable 0
- history: 0 task fix rounds, 0 branch fix waves, 0 reports lost
- reads: 99 reads (76.6k tok); by type: planner 15 (26.5k tok), implementer 41 (20.9k tok), reviewer 43 (29.1k tok); tool code 2 (1.9k tok); graph snippets 0 (0.0k tok); partial 3
- not measured here: read-ahead time to first commit and waste (prep fates are on the attempts line); lanes (the umbrella's lanes marks line); untraced rules (validate-plan trace-untraced) and rulings (the item's Decisions)
- text in force: 40ec9cf
- owner: not asked
