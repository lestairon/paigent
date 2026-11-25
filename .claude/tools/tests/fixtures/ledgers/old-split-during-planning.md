# SDD ledger — plan: docs/superpowers/plans/2026-11-24-split-during-planning.md

BASE: 8ba330a (a90d76d + plan commit)
Spec: docs/superpowers/specs/2026-11-24-split-during-planning-design.md

## Preflight
| Check | Result |
|---|---|
| validate-plan | exit 0 |
| backlog-check | 22 items, no contradictions |
| Plan vs spec 6.4 "changed badge from git history" | plan uses saved copies split-v<N>.md under .superpowers/sdd/ |
| Owner decisions | 9 OPEN, all ruled (recommendations taken), on the item |

Ruling: the "changed" badge compares against a saved copy (.superpowers/sdd/<base>/split-v<N>.md), not git history — the planner brief asked for this choice; it keeps git.mjs at its two argv shapes and shows changes before a revision is committed — cost if wrong: Task 5/6 read git log instead, and git.mjs gains a third argv shape.

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| plan | planner | opus | 228890 | 3923s |
| T1 | implementer | opus | 44309 | 83s |
| T1 review | reviewer | opus | 53536 | 94s |
| T2 | implementer | opus | 58975 | 161s |
| T2 review | reviewer | opus | 56509 | 62s |
| T3 | implementer | sonnet | 38485 | 39s |
| T3 review | reviewer | sonnet | 30493 | 12s |
| T4 | implementer | sonnet | 30973 | 28s |
| T4 review | reviewer | sonnet | 30958 | 11s |
| T5 | implementer | opus | 56063 | 119s |
| T5 review | reviewer | opus | 50358 | 59s |
| T6 | implementer | opus | 57266 | 88s |
| T6 review | reviewer | opus | 44951 | 51s |
| T7 | implementer | sonnet | 26075 | 21s |
| T7 review | reviewer | sonnet | 30796 | 16s |
| T8 | implementer | sonnet | 30014 | 21s |
| T8 review | reviewer | opus | 46794 | 63s |
| T9 | implementer | opus | 33711 | 33s |
| T9 review | reviewer | opus | 43599 | 71s |
| branch review | reviewer | opus | 101316 | 322s |
| fix wave 1 | implementer | sonnet | 33060 | 40s |
| fix wave 1 review | reviewer | sonnet | 31434 | 18s |

## Tasks
Task 1: complete (commits 8ba330a..fab1b14, review clean; 3 minors deferred: cycle members counted as umbrellas in two-in-progress and the digest — only while parent-cycle already fails; untested chain-into-cycle and umbrella-commit with a child lacking commit)
Task 2: complete (commits fab1b14..4dbe677, review clean; 3 minors deferred: dependencyCycles recursion throws on ~20000 chained parts (breaks never-throw), duplicate part numbers compare last only, weak /3/ /2/ assertions)
Task 3: complete (commits 4dbe677..73e906e, review clean; 2 minors deferred: --split spec path guard does not resolve symlinks; header usage comment lacks --split)
Task 4: complete (commits 73e906e..44078c7, review clean)
Task 5: complete (commits 44078c7..dea1e9b, review clean; 3 minors deferred: "changed since vNaN"/"v0" badge when version missing or 1 (Task 6 must keep changed empty without a version), loose node-count assertion, no 3-level chain test)
Task 6: complete (commits dea1e9b..e8a776a, review clean; 3 minors deferred: snapshot.mjs:4 comment width, no-writes test excludes the proposal file, no test for a missing proposal path or a v2 proposal without split-v1.md)
Task 7: complete (commits e8a776a..5d250f3, review clean; minors deferred: no RED count recorded, --dump look skipped, test is source-string only)
Task 8: complete (commits 5d250f3..cd4b3e7, review clean; reviewer validated three planner-shaped proposals with validate-plan --split, exit 0; 1 minor deferred: planner.md:50 does not say the Spec path is repo-relative)
Task 9: complete (commits cd4b3e7..fa6dc5a, review clean; 5 minors deferred: section 7 close-out commit does not name the parent file; duplicate child orders allowed; revisions always to a fresh planner (ruled at plan time); one long line; closing note omits umbrella-commit)
Branch review: approved (branch-review.md), no critical/important. Fix wave 1 (fa6dc5a..9b03090): section 7 names the parent file and closes ancestors; dropped parts' outlines struck — scoped review clean (1 minor: one long line).
Deferred minors (carried): split: not checked to be a file; stale "changed" badge on dropped parts; refused split: path still stat-ed; usage string omits --split; cycle-check recursion at ~20000 parts; duplicate child orders; --split spec guard ignores symlinks; planner text omits "repo-relative" for Spec; one long line in SKILL.md.
