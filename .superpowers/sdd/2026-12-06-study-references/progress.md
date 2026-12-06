# SDD ledger — plan: docs/superpowers/plans/2026-12-06-study-references.md

Branch `step/F34-study-references`, worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F34-study-references` (created 2026-12-06T09:59:04Z; plan written 2026-12-06).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| plan | planner | opus | 122824 | 488 s |
| T1 | implementer | opus | 50396 | 199 s |
| T1 review | reviewer | opus | 54552 | 314 s |
| T1 fix 1 | implementer | opus | 45176 | 107 s |
| T1 re-review 1 | reviewer | sonnet | 45479 | 65 s |
| T2 | implementer | opus | 62264 | 150 s |
| T2 review | reviewer | opus | 48435 | 54 s |
| T3 | implementer | sonnet | 42459 | 81 s |
| T3 review | reviewer | sonnet | 64507 | 179 s |
| T3 fix 1 | implementer | opus | 48338 | 70 s |
| T3 re-review 1 | reviewer | sonnet | 72084 | 175 s |
| T4 | implementer | sonnet | 46701 | 55 s |
| T4 review | reviewer | sonnet | 95151 | 248 s |
| T4 fix 1 | implementer | sonnet | 62067 | 401 s |
| T4 re-review 1 | reviewer | sonnet | 54346 | 297 s |
| branch review | reviewer | opus | 60289 | 205 s |
| branch amend | planner | opus | 35726 | 18 s |
| branch amend 2 | planner | opus | 30135 | 9 s |
| branch re-review 1 | reviewer | sonnet | 54174 | 47 s |

Task 1: complete (commits 1d5bd9a..143009e, review approved: task-1-review.md)
Task 2: complete (commits 143009e..b08c551, review approved: task-2-review.md)
Task 3: complete (commits b08c55154eb63f38ae990e23f5bc7171188a7cab..d975af222fc149296f142506b7f826a1810b0c2c, review approved: task-3-review.md)
Task 4: complete (commits d975af222fc149296f142506b7f826a1810b0c2c..7ee6280339cf8bf5da96b24f4515a8f965d934c1, review approved: task-4-review.md)

## Pre-flight scan
| scope | what was checked | finding |
|---|---|---|
| .claude/rules/prompts.md | missing-path | agent-world rule (prompt caps); cannot touch F34, named and gone on (CLAUDE.md) |
| .claude/rules/pure-crates.md | missing-path | agent-world rule (pure Rust crates); cannot touch F34, named and gone on (CLAUDE.md) |
| .claude/framework.lock.json | missing-path | written only into install targets; this repo is the source; F34 adds scripts outside .claude/ and rewrites docs/studies |

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | unit |  | full check passes but inline-code pairing crosses table rows, masking real references (study.md:575 S25-D18) as code (task-1-review.md) |
| T1 | 2 | fix | — |  | full check EXIT=0 (1903 pass); cross-row code-span pairing fixed, class counts and idempotence reproduced, lib pure; only a dead variable remains (task-1-review.md) |
| T2 | 1 | first | — | stale | full check EXIT=0 (1911 pass); dry-run writes nothing, every scan level is tested, --leave keeps the committed default, three leave entries match the S1/S10 ruling (task-2-review.md) |
| T3 | 1 | first | input |  | mechanics all pass (0 differences, 2358 insertions, scan exit 0, dry-run 0), but the plan's path rule leaves three item citations bare (S18-style, S15-sized, S25-sized) that the scan hides as path (task-3-review.md) |
| T3 | 2 | escalate | — |  | the four bare citations are now prefixed, the old path class splits 4 moved and 7 true file or branch names, 0 differences and 2362 insertions over the range, scan exit 0, full check EXIT=0 with 1913 pass (task-3-review.md) |
| T4 | 1 | first | input | stale | scan and all figures verified, but ruling (c) counted 31 owner-prompt quotes where the scan has 32 (logic-layer-plans/study.md:181 is study-authored with a bare S18) and the legend overclaims that no bare reference is left (task-4-review.md) |
| T4 | 2 | fix | — |  | one-line S18 prefix is exact, 60-file rewrite shows 0 differences and 2363 insertions, scan is byte-identical to the evidence file, legend now claims only what the scan shows, full check EXIT=0 with 1913 tests (task-4-review.md) |

## Summary
did: studies now cite agent-world items as agent-world:S<n>: scripts/lib/study-refs.mjs (pure classifier and rewrite) and scripts/study-refs.mjs (dry-run, --apply, --scan; scan checks the 74 ids it prefixed against agent-world) rewrote 2363 references in 60 docs/studies .md files, insert-only (0 differences with the prefix stripped); the saved scan (exit 0, no token classed reference, 6849 tokens, 74 ids checked) is the evidence for F5's studies clause; 30 tests added
found: the first classifier hid real citations in three ways, each caught by a review and fixed: inline-code spans paired across table rows, a "-<lowercase>" path rule (S18-style, S15-sized, S25-sized), a study-authored blockquote (logic-layer-plans/study.md:181); the committed plan stated the dropped rule and was amended (f38d819); bare ids stay by ruling in fences, inline code, non-md files, owner quotes (31), listed entries (3), metrics (45), file names (7), link targets (1)
differs: the plan's -<lowercase> path rule was dropped for an extension-or-slash rule, link text is a reference, one study-authored quote was prefixed by orchestrator ruling, a --leave <file> option was added, three leave entries instead of two
open: --leave or --root with no value is silently ignored (deferred record); dead variable pre in study-refs.test.mjs:134 (deferred record); F5 is not marked met, the owner decides
safe: no agent-world writes, no hand edits to studies, no pinned values changed, only docs/studies .md files touched outside scripts and tests; branch re-review approved

## History
- 2026-12-06 05:58 plan rev 2 plan revision: branch review found the committed plan stating the dropped -<lowercase> path rule, 32 vs 31 quotes and insertion/line counts; amended and committed alone as f38d819 (branch-review.md)

## Measures
- window: 2026-12-06T09:59:04.000Z .. 2026-12-06T11:00:19.859Z; transcripts: 19
- planner: 3 agents, 8.3 turns/agent, 8.56 actions/turn, 9.73 inner/script; scripts 0/1/2-3/4+: 3/7/5/7
- reviewer: 9 agents, 11.7 turns/agent, 12.38 actions/turn, 13.68 inner/script; scripts 0/1/2-3/4+: 8/15/30/42
- implementer: 7 agents, 10 turns/agent, 12.54 actions/turn, 13.94 inner/script; scripts 0/1/2-3/4+: 1/4/26/32
- orchestrator: 1 sessions, 53 turns, 3 wait-only (0.7M reads), returns 19 (21.6k tok), printed 18.3k tok, advisor 1 calls (ctx 286.6k-286.6k), context 281.2k to 98.6k, unattributed growth n/a (thinking 9.9k), re-writes 1 (53.5k tok; gap 5m-1h 0)
- re-writes: compaction 0 (0.0k tok); model switch 0 (0.0k tok); gap>1h 0 (0.0k tok); gap 5m-1h 0 (0.0k tok); prefix changed 0 (0.0k tok)
- zero-logged scripts: 12 of 180 (helper 1, tool 0, none 11)
- attempts: 7 rows over 4 tasks (0 unreadable); kinds: first 4, fix 2, escalate 1, re-specify 0, split 0; faults: input 2, context 0, unit 1; first-pass clean: 1; prep: used 0, stale 2, discarded 0
- findings: not recorded
- concerns: 0 of 4 reports
- summaries: 2 errors (safe 0); 4.5k tok of 1095.1k ledger tokens, final context not usage (0.4%); cost rows unreadable 0
- history: 0 task fix rounds, 0 branch fix waves, 0 reports lost
- reads: 1181 reads (10465.1k tok); by type: main 63 (254.7k tok), planner 175 (935.9k tok), implementer 487 (4304.8k tok), reviewer 456 (4969.7k tok); tool code 18 (39.8k tok); graph snippets 0 (0.0k tok); partial 60
- not measured here: read-ahead time to first commit and waste (prep fates are on the attempts line); lanes (the umbrella's lanes marks line); untraced rules (validate-plan trace-untraced) and rulings (the item's Decisions)
- text in force: 40ec9cf
- owner: not asked
