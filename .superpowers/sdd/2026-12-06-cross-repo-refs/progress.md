# SDD ledger — plan: docs/superpowers/plans/2026-12-06-cross-repo-refs.md

Branch `step/F4-cross-repo-refs`, worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F4-cross-repo-refs` (created 2026-12-06T07:11:50Z; plan written 2026-12-06).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| plan | planner | opus | 76836 | 153 s |
| T1 | implementer | opus | 40291 | 37 s |
| T1 review | reviewer | opus | 36755 | 22 s |
| T2 | implementer | opus | 48812 | 93 s |
| T2 review | reviewer | opus | 43808 | 33 s |
| T3 | implementer | sonnet | 26881 | 21 s |
| T3 review | reviewer | sonnet | 34183 | 25 s |
| branch review | reviewer | opus | 33791 | 26 s |

Task 1: complete (commits 30ddbe57a294da146bce5effde426c1955a8f9e2..b49ab628d270b53bf65bc62e24b574a3138f1156, review approved: task-1-review.md)
Task 2: complete (commits b49ab628d270b53bf65bc62e24b574a3138f1156..062497c597e9aa5d078bed04e4bcfc09fd8c738e, review approved: task-2-review.md)
Task 3: complete (commits 062497c597e9aa5d078bed04e4bcfc09fd8c738e..58f893e8cb80c6318ca6294ef319ce00f83887f2, review approved: task-3-review.md)

## Pre-flight scan
| scope | what was checked | finding |
|---|---|---|
| .claude/rules/prompts.md | missing-path | agent-world rule (prompt caps); cannot touch F4, named and gone on (CLAUDE.md) |
| .claude/rules/pure-crates.md | missing-path | agent-world rule (pure Rust crates); cannot touch F4, named and gone on (CLAUDE.md) |
| .claude/framework.lock.json | missing-path | written only into install targets; this repo is the source and only install.mjs reads the path; F4 changes the backlog checker |

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | — |  | diff matches Task 1 interfaces exactly, tests cover every planned case, full check exits 0 (task-1-review.md) |
| T2 | 1 | first | — | used | diff matches Task 2 interfaces and Review Focus, every planned test present, full check exits 0 (1877 pass) (task-2-review.md) |
| T3 | 1 | first | — | used | doc bullet is accurate against the Task 1 and 2 code; full check EXIT=0 (1877 pass, 0 fail) (task-3-review.md) |

## Summary
did: items take `depends: [F2, agent-world:S90]` as a frontmatter inline list; a bare id is checked here (`unknown-dependency`, `self-dependency`) and a `repo:id` in `depends` or evidence resolves at `../<repo>` beside the main checkout (`lib/backlog-xref.mjs`, `siblingLookup` and `mainCheckoutOf` in `lib/backlog-load.mjs`): absent gives the warning `xref-unchecked` (exit 0), present without the id gives the error `xref-unknown`; CLAUDE.md documents it
found: Task 1's `repo:id` test needed a sibling fact once Task 2 landed (fixed in Task 2); one soft minor, a local-named `repo:id` is `unknown-dependency` in `depends` but `xref-unknown` in evidence (deferred)
differs: Task 2's tests were written with the code in one pass, so its red run was not seen separately; no other departure from the plan
open: F4-D1 (the local-name wording difference); no fix round, no catch-up
safe: no item file edited, no pinned value changed; 19 new tests; full check EXIT=0 (backlog-check, validate-plan, 1877 tests pass, 0 fail)

## Measures
- window: 2026-12-06T07:11:50.000Z .. 2026-12-06T07:21:27.745Z; transcripts: 8
- reviewer: 4 agents, 4.3 turns/agent, 2.71 actions/turn, 3.54 inner/script; scripts 0/1/2-3/4+: 1/0/7/5
- planner: 1 agents, 7 turns/agent, 3.43 actions/turn, 4 inner/script; scripts 0/1/2-3/4+: 1/1/1/3
- implementer: 3 agents, 6.7 turns/agent, 3.45 actions/turn, 4.06 inner/script; scripts 0/1/2-3/4+: 0/2/7/8
- orchestrator: 1 sessions, 27 turns, 1 wait-only (0.1M reads), returns 8 (5.7k tok), printed 9.0k tok, advisor 0 calls (ctx n/a-n/a), context 66.2k to 124.2k, unattributed growth 30.0k (thinking 6.5k), re-writes 0 (0.0k tok; gap 5m-1h 0)
- re-writes: compaction 0 (0.0k tok); model switch 0 (0.0k tok); gap>1h 0 (0.0k tok); gap 5m-1h 0 (0.0k tok); prefix changed 0 (0.0k tok)
- zero-logged scripts: 2 of 36 (helper 0, tool 0, none 2)
- attempts: 3 rows over 3 tasks (0 unreadable); kinds: first 3, fix 0, escalate 0, re-specify 0, split 0; faults: input 0, context 0, unit 0; first-pass clean: 3; prep: used 2, stale 0, discarded 0
- findings: not recorded
- concerns: 0 of 3 reports
- summaries: 0 errors (safe 0); 1.4k tok of 341.4k ledger tokens, final context not usage (0.4%); cost rows unreadable 0
- history: 0 task fix rounds, 0 branch fix waves, 0 reports lost
- reads: 71 reads (370.8k tok); by type: main 12 (14.3k tok), planner 15 (35.8k tok), implementer 25 (180.1k tok), reviewer 19 (140.5k tok); tool code 17 (24.0k tok); graph snippets 0 (0.0k tok); partial 2
- not measured here: read-ahead time to first commit and waste (prep fates are on the attempts line); lanes (the umbrella's lanes marks line); untraced rules (validate-plan trace-untraced) and rulings (the item's Decisions)
- text in force: 40ec9cf
- owner: not asked
