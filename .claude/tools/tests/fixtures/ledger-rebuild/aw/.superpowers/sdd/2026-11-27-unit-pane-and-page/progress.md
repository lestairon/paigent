# SDD ledger — plan: docs/superpowers/plans/2026-11-27-unit-pane-and-page.md

Branch `step/S44-unit-pane-and-page`, worktree `.worktrees/S44-unit-pane-and-page` (created 2026-11-27T01:10:41Z; plan written 2026-11-27).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| plan | planner | opus | 258815 | 998 s |
| plan rev 2 | planner | opus | 73739 | 195 s |
| T1 | implementer | sonnet | 71778 | 133 s |
| T1 review | reviewer | sonnet | 96565 | 165 s |
| T2 | implementer | opus | 75704 | 201 s |
| T2 review | reviewer | opus | 43915 | 71 s |
| T3 | implementer | opus | 112211 | 298 s |
| T3 review | reviewer | opus | 63183 | 82 s |
| T4 | implementer | sonnet | 114823 | 301 s |
| T4 review | reviewer | sonnet | 108607 | 255 s |
| T5 | implementer | opus | 70328 | 289 s |
| T5 review | reviewer | sonnet | 89376 | 249 s |
| T6 | implementer | opus | 67870 | 290 s |
| T6 review | reviewer | sonnet | 86485 | 199 s |
| T7 | implementer | opus | 84655 | 355 s |
| T7 review | reviewer | opus | 59784 | 188 s |
| T7 fix 1 | implementer | sonnet | 77960 | 253 s |
| T7 re-review | reviewer | sonnet | not reported | 411 s |
| T8 | implementer | opus | 78965 | 244 s |
| T8 review | reviewer | opus | 85990 | 277 s |
| T8 fix 1 | implementer | opus | 63263 | 150 s |
| T8 re-review | reviewer | opus | 68127 | 214 s |
| T8 re-review 3 | reviewer | sonnet | 29159 | 25 s |
| T9 | implementer | sonnet | 47925 | 88 s |
| T9 answerer | general-purpose | opus | 48867 | 48 s |
| T9 judge | reviewer | opus | 131731 | 520 s |
| T10 | implementer | sonnet | 42928 | 58 s |
| T10 review | reviewer | sonnet | 39890 | 38 s |
| branch review | reviewer | opus | 84015 | 254 s |
| branch re-review | reviewer | sonnet | 36009 | 112 s |

Task 1: complete (commits bb45ff1..0691181, review clean)
Task 2: complete (commits 0691181..1a78068, review clean; 1 minor carried)
Task 3: complete (commits 1a78068..da922a1, review clean; 2 minors carried)
Task 4: complete (commits da922a1..5331b50, review clean; 3 minors carried, 2 of them on the T5 note)
Task 5: complete (commits 5331b50..b72f88f, review clean; 4 minors carried)
Task 6: complete (commits b72f88f..cf17790, review clean; 3 minors carried, 1 of them on the T7 note)
Task 7: complete (commits cf17790..4eb4b8b, 1 fix round, review clean; 2 minors carried)
Task 8: complete (commits 4eb4b8b..65d3ea7, 1 fix round, review clean; the committed standalone blocks keep two minor wording faults that the reviewed blocks correct)
Task 9: complete (commits 65d3ea7..2ef2ee7, review clean; result FAIL against §10.1: M1 8 of 10, M2 1 counted line, M5 no loss)
Task 10: complete (commits 2ef2ee7..c59f193, review clean; 2 minors, informational)

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | — |  | approved, no findings; full check EXIT=0 on its second run, the first hit the S43-D3 no-writes flake (task-1-review.md) |
| T2 | 1 | first | — | used | approved, 1 minor (task-2-review.md) |
| T3 | 1 | first | — | used | approved, 2 minors (task-3-review.md) |
| T4 | 1 | first | — | used | approved, 3 minors; full check EXIT=0 on its second run, the first hit the S43-D3 flake (task-4-review.md) |
| T5 | 1 | first | — | stale | approved, 4 minors (task-5-review.md) |
| T6 | 1 | first | — | used | approved, 3 minors (task-6-review.md) |
| T7 | 1 | first | unit | stale | changes_requested: the summary's open: said none while the report names back disabled after a hand-edited hash (task-7-review.md) |
| T7 | 2 | fix | — | | re-review approved: all three findings addressed, no new breakage, full check EXIT=0 (task-7-review.md) |
| T8 | 1 | first | unit | | changes_requested: three of the four standalone blocks leave out facts their task's commits record, and T3's open: none misses a still-open minor (task-8-review.md) |
| T8 | 2 | fix | — | | all seven findings addressed; full check EXIT=1 twice on the S43-D3 maintenance.lock flake (a different test each time), so the gate stands until a re-review sees EXIT=0 (task-8-review.md) |
| T8 | 3 | fix | — | | re-review 3 approved on a clean full check, EXIT=0 on its first run (task-8-review.md) |
| T9 | 1 | first | — | | approved: procedure held (clone, reviewed blocks, answerer limited to its two files, commits named), full check EXIT=0; the marks are recorded in task-9-review.md and the result is FAIL (task-9-review.md) |
| T10 | 1 | first | — | | approved, no findings against the work (task-10-review.md) |

## Summary
did: the unit pane reads name, summary, ladder, changed, safe, history, deferred, links (spec §7.2's list swapped to match); the safe row reads every full-check shape the reviews write and shows an unreadable one as "not recorded"; a carried minor settled by its record or a later fix wave is listed muted and no longer overrides open:/safe:; the hidden-summary notice shows once, on the step pane, with --pane --show-summary for the re-run; the page has one spacing and label rhythm, an 80ch brief, a collapsed Changed list with totals first, a plain dated History, and a back control with visited views over the URL hash; SKILL.md Fix waves says a fix's summary stands alone and S19's after-fix blocks were rewritten that way and reviewed; S19 re-run 2 is recorded as FAIL in results-2.md (M1 8 of 10, M2 1 counted line, M5 no loss), so SUMMARY_ROW stays false
found: the FAIL's one counted line is S19/T4's "hard: not run": its review says "I ran the check" with no "full check" phrase, and Task 2's grammar reads no mention as "not run", left as is so the pane is not fitted to S19; the S43-D3 maintenance.lock flake failed the first full check of five reviews (T1, T4, the Task 8 re-review, the branch review, the branch re-review) and gated Task 8 and the branch review until a re-review saw EXIT=0
differs: Task 8 edits one SKILL.md sentence and takes S31-D18 (split v1 gave neither to P2; ruled), splitting an existing sentence at the insertion point; 10 tasks against the estimate of 9; Task 7's visited list keeps a view seen twice in turn
open: the owner's browser walk of Tasks 5 to 7 (back after a hand-edited hash, the boxed History open buttons, the empty links rule); the acceptance re-run still fails §10.1, so the summary row stays hidden until the no-mention grammar question is ruled; deferred minors recorded on the item
safe: tooling, skill text, spec §7.2's list order and study files only; no economy or saboteur scope; pinned values touched: the two planned row-order literals (unit-pane-rows.test.mjs:21, backlog-view-unit.test.mjs:138); app.js keeps one innerHTML and two setRendered calls; nothing under S19's ledger, item or plan changed

## History
- 2026-11-27 01:33 plan rev 2 plan revision: cut the lost-fact lists from Task 8, Review Focus 5 and Context before any task, so the §10.1 re-run is not scored on answers written in (docs/superpowers/plans/2026-11-27-unit-pane-and-page.md)
- 2026-11-27 02:34 T7 fix round: review asked for changes, a wrong open: line over a hand-edited-hash gap in onPopState (task-7-review.md)
- 2026-11-27 02:55 T7 re-review usage lost: the agent hit the account rate limit at its final return after writing its review, summary and marker; the review file is complete, so it is accepted, and its token cost is recorded as not reported (task-7-review.md)
- 2026-11-27 03:21 T8 fix round: review asked for changes, the committed standalone S19 blocks lose their tasks' own facts and T3's open: line is wrong (task-8-review.md)
- 2026-11-27 03:28 T8 re-review blocked by the hard check: its full check ended EXIT=1 twice on the S43-D3 maintenance.lock flake in no-writes tests; the orchestrator's plain run ended EXIT=0 (1422 of 1422); a third re-review runs the check again (task-8-review.md)
- 2026-11-27 03:50 branch review gated by the hard check: its full check ended EXIT=1 twice on the S43-D3 maintenance.lock flake (a different no-writes test each time) with nothing else failing; the findings are close-out records only; a narrow re-review runs the check again (branch-review.md)
- 2026-11-27 03:55 branch minor fixed at close-out: the stale app.js line cite on the task-5 carried minor is corrected in place (branch-review.md)

## Measures
- window: 2026-11-27T01:10:41.000Z .. 2026-11-27T03:51:23.683Z; transcripts: 30
- reviewer: 15 agents, 11.9 turns/agent, 3.15 actions/turn, 3.62 inner/script; scripts 0/1/2-3/4+: 22/29/53/52
- planner: 2 agents, 27.5 turns/agent, 2.38 actions/turn, 2.47 inner/script; scripts 0/1/2-3/4+: 30/7/8/8
- implementer: 12 agents, 14.5 turns/agent, 3.6 actions/turn, 3.86 inner/script; scripts 0/1/2-3/4+: 19/19/65/59
- general-purpose: 1 agents, 3 turns/agent, 1 actions/turn, 1.5 inner/script; scripts 0/1/2-3/4+: 0/1/1/0
- orchestrator: 1 sessions, 80 turns, 21 wait-only (4.5M reads), returns 30 (31.0k tok), printed 53.4k tok, advisor 1 calls (ctx 113.1k-113.1k), context 78.7k to 286.4k, unattributed growth 90.8k (thinking 26.8k), re-writes 2 (210.9k tok; gap 5m-1h 1)
- re-writes: compaction 0 (0.0k tok); model switch 0 (0.0k tok); gap>1h 0 (0.0k tok); gap 5m-1h 0 (0.0k tok); prefix changed 29 (66.2k tok)
- zero-logged scripts: 71 of 373 (helper 5, tool 3, none 63)
- attempts: 13 rows over 10 tasks (0 unreadable); kinds: first 10, fix 3, escalate 0, re-specify 0, split 0; faults: input 0, context 0, unit 2; first-pass clean: 8; prep: used 4, stale 2, discarded 0
- findings: not recorded
- concerns: 0 of 10 reports
- summaries: 3 errors (safe 0); 8.4k tok of 2312.7k ledger tokens, final context not usage (0.4%); cost rows unreadable 1
- history: 2 task fix rounds, 0 branch fix waves, 0 reports lost
- reads: 658 reads (3902.3k tok); by type: main 68 (280.0k tok), planner 101 (411.7k tok), implementer 230 (1247.6k tok), reviewer 257 (1954.9k tok), general-purpose 2 (8.0k tok); tool code 141 (470.1k tok); graph snippets 0 (0.0k tok); partial 25
- not measured here: read-ahead time to first commit and waste (prep fates are on the attempts line); lanes (the umbrella's lanes marks line); untraced rules (validate-plan trace-untraced) and rulings (the item's Decisions)
- text in force: bbf19fb
- owner: yes

## Carried minors (deferred)
- task-2: the `.claude/tools/lib/unit-pane.mjs` header comment at line 15 was not rewrapped, and line 14 names only one of the two ways to get `not recorded` (task-2-review.md)
- task-3: the new wiring in `.claude/tools/backlog-view/routes.mjs` (`fixesByTaskOf`, the task pane reading the step item's records) has no automated test; only the one-off S19 run checks it (task-3-review.md)
- task-3: the step pane runs `attributeCommits` a second time in `.claude/tools/backlog-view/routes.mjs` only to build `fixesByTask` (task-3-review.md)
- task-4: `.claude/tools/tests/unit-pane-notice.test.mjs`:40-43 accepts any `.length === 0) continue` before `el('section'` and pins the literal `box.appendChild(sec)`, so a rewrite of `renderUnit` must keep it (task-4-review.md)
- task-5: `.claude/tools/backlog-view/static/app.js`:595 appends `ul.links` even with no links, so panes with `links: []` end in a stray rule (task-5-review.md)
- task-5: `.claude/tools/backlog-view/static/style.css`:69 `padding-bottom` on `table.pairs` has no effect under `border-collapse: collapse` (task-5-review.md)
- task-5: `.claude/tools/backlog-view/static/style.css`:83 draws no divider between the header pairs and the brief, and `.body` uses `--s4` where other sections use `--s3` (task-5-review.md)
- task-5: `.claude/tools/backlog-view/static/style.css`:85 styles `h1` to `h4` only, while `renderMarkdown` also emits `h5` and `h6` (task-5-review.md)
- task-6: `.claude/tools/tests/backlog-view-static-page.test.mjs` pins neither `renderUnit(pane.unit, pane.kind)` nor the closed-by-default `details` (task-6-review.md)
- task-6: `.claude/tools/backlog-view/static/style.css`:63 `button.unit-open` keeps the global button border, so a linked History list shows one small box per line (task-6-review.md)
- task-7: `.claude/tools/backlog-view/static/app.js`:272 `lastAt = navAt()` in `openFromLocation` has no covering test (task-7-review.md)
- task-7: opening a view, editing the hash to name no view, then entering the shown view's hash again leaves back disabled although browser entries exist behind it (out of the fix diff; not worse than before; task-7-review.md)
- task-8: the standalone blocks committed in `docs/studies/2026-11-24-recursive-decomposition/retrial-s19/summaries.md` still carry two minor wording faults that the reviewed blocks in task-8-review.md ("Reviewed blocks (S44 Task 8, fix round 1)") correct: the T3 block names the exit marker without spelling the string, and the T2 `found:` suggests the re-review repeated the old form's false-pass check (task-8-review.md)
- task-9: S19/T4's safe row reads "hard: not run" because its review says "I ran the check: tests exit 0, …" and never "full check"; the plan's Task 2 grammar reads no mention as `not run`; this is the one counted M2 line and the cause of the FAIL (task-9-review.md)
- task-9: M5 is again not blind: the brief with siblings carries a visible `## Sibling summaries` heading (task-9-review.md)
