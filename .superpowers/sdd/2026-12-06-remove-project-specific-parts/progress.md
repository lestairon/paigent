# SDD ledger — plan: docs/superpowers/plans/2026-12-06-remove-project-specific-parts.md

Branch `step/F24-remove-project-specific-parts`, worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F24-remove-project-specific-parts` (created 2026-12-06T14:12:56Z; plan written 2026-12-06).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| plan | planner | opus | 92239 | 273 s |
| T1 | implementer | opus | 39926 | 41 s |
| T1 review | reviewer | opus | 43772 | 26 s |
| T2 | implementer | opus | 74381 | 146 s |
| T2 review | reviewer | opus | 47933 | 35 s |
| T3 | implementer | sonnet | 50897 | 41 s |
| T3 review | reviewer | sonnet | 33817 | 24 s |
| T4 | implementer | opus | 54416 | 149 s |
| T4 review | reviewer | opus | 45721 | 40 s |
| T5 | implementer | sonnet | 27517 | 16 s |
| T5 fix 1 | implementer | sonnet | 50605 | 106 s |
| T5 review | reviewer | sonnet | 50701 | 50 s |
| branch review | reviewer | opus | 41148 | 46 s |

Task 1: complete (commits 30aebba..35662f0, review approved: task-1-review.md)
Task 2: complete (commits 35662f0..2f1bac1, review approved: task-2-review.md)
Task 3: complete (commits 2f1bac1..bcf449d, review approved: task-3-review.md)
Task 4: complete (commits bcf449d..6160150, review approved: task-4-review.md)
Task 5: complete (commits 6160150..8b29aa4, review approved: task-5-review.md)

## Pre-flight scan
| scope | what was checked | finding |
|---|---|---|
| .claude/rules/prompts.md | missing-path | agent-world rule (prompt caps); the clauses citing it are removed by T2; named and gone on (CLAUDE.md) |
| .claude/rules/pure-crates.md | missing-path | agent-world rule (pure Rust crates); the clauses citing it are removed by T2; named and gone on (CLAUDE.md) |
| .claude/framework.lock.json | missing-path | absent by design: install writes it into target projects |
| CLAUDE.md brace path | missing-path | false positive: the three .claude/tools shims exist |
| .claude/skills/step/SKILL.md:575,604 | missing-path | F23 moved deferred-match and deferred-rules to .claude/core/lib; example text only, cannot block; T2 corrects the citations |

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | — |  | deletions and settings.json match the task; full check passed 1389/1389 (task-1-review.md) |
| T2 | 1 | first | — |  | wording pass matches the Owner decisions line for line; grep clean; full check 1384/1384 EXIT=0 run by reviewer (task-2-review.md) |
| T3 | 1 | first | — | used | spec-rules example reworded to guarded scope with ids, stage, [owner] and exact Says quote kept; full check EXIT=0 (1384 tests pass) (task-3-review.md) |
| T4 | 1 | first | — |  | test and fixes match Task 4; full check EXIT=0 (1386 pass); only minor findings (task-4-review.md) |
| T5 | 1 | first | — |  | 40 findings verified as sha256 tree digests, report complete, scan artifacts uncommitted, CLAUDE.md fixed, check record verified EXIT=0 (task-5-review.md) |

## Summary
did: removed the paid-run and cargo gates with their tests and settings wiring; rewrote the agent, step-skill and spec-rules text generically, with guarded scope (optional .claude/rules/guarded-scope.md) in place of economy and saboteur scope; added shipped-generic.test.mjs over the shipped set; scanned the whole history with gitleaks (clean); updated CLAUDE.md
found: the new test also caught crates/ in view-paths, unit-pane and preflight-rules; the 40 gitleaks hits are sha256 check-record digests, not credentials
differs: planner-size-text.test.mjs edited though not in the plan's Files; safeOf takes a worldPrefixes list that no caller passes; the gitleaks report is not committed (author emails)
open: the unit pane's world-code fact always reads 0 until a caller passes prefixes (e.g. from guarded scope); unused 'relative' import in shipped-generic.test.mjs
safe: guarded scope replaces economy and saboteur scope one for one (R1 stays [owner]); no golden hash or cap changed; ALLOWED_TOP.length 7 to 6 is a test count

## History
- 2026-12-06 15:46 T5 owner stop: gitleaks and trufflehog not installed; plan forbids a hand-written scan; waiting on owner to install or approve a docker run (task-5-report.md)
- 2026-12-06 16:34 T5 owner answer: owner approved a docker run of gitleaks for the history scan (task-5-report.md)

## Measures
- window: 2026-12-06T14:12:56.000Z .. 2026-12-06T21:38:49.000Z; transcripts: 13
- reviewer: 6 agents, 4.7 turns/agent, 4.79 actions/turn, 6.09 inner/script; scripts 0/1/2-3/4+: 0/2/7/13
- implementer: 6 agents, 10.8 turns/agent, 4.98 actions/turn, 5.49 inner/script; scripts 0/1/2-3/4+: 0/14/23/22
- planner: 1 agents, 8 turns/agent, 5.75 actions/turn, 6.57 inner/script; scripts 0/1/2-3/4+: 0/2/0/5
- orchestrator: 1 sessions, 41 turns, 8 wait-only (0.8M reads), returns 13 (11.6k tok), printed 5.2k tok, advisor 0 calls (ctx n/a-n/a), context 67.0k to 127.3k, unattributed growth 32.8k (thinking 5.8k), re-writes 1 (76.6k tok; gap 5m-1h 0)
- re-writes: compaction 0 (0.0k tok); model switch 0 (0.0k tok); gap>1h 0 (0.0k tok); gap 5m-1h 0 (0.0k tok); prefix changed 0 (0.0k tok)
- zero-logged scripts: 0 of 88 (helper 0, tool 0, none 0)
- attempts: 5 rows over 5 tasks (0 unreadable); kinds: first 5, fix 0, escalate 0, re-specify 0, split 0; faults: input 0, context 0, unit 0; first-pass clean: 5; prep: used 1, stale 0, discarded 0
- findings: not recorded
- concerns: 0 of 5 reports
- summaries: 0 errors (safe 0); 2.2k tok of 611.9k ledger tokens, final context not usage (0.4%); cost rows unreadable 0
- history: 0 task fix rounds, 0 branch fix waves, 0 reports lost
- reads: 111 reads (761.1k tok); by type: planner 14 (42.5k tok), main 8 (10.7k tok), implementer 61 (501.7k tok), reviewer 28 (206.2k tok); tool code 20 (51.5k tok); graph snippets 0 (0.0k tok); partial 8
- not measured here: read-ahead time to first commit and waste (prep fates are on the attempts line); lanes (the umbrella's lanes marks line); untraced rules (validate-plan trace-untraced) and rulings (the item's Decisions)
- text in force: 40ec9cf
- owner: not asked
