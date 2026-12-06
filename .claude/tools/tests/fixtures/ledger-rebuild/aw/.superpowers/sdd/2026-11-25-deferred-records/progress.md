# Progress: S25 — plan docs/superpowers/plans/2026-11-25-deferred-records.md

Branch `step/S25-deferred-records`, worktree `.worktrees/S25-deferred-records`, base `bc2014b` (plan commit).
Written 2026-11-25 by the orchestrator when the step was paused, so a fresh `/step S25` session can resume from files.

Task 1: complete (6d645c9, review approved: task-1-review.md)
Task 2: complete (9aef3f1, review approved: task-2-review.md)
Task 3: complete (811eb52, review approved: task-3-review.md)
Task 4: complete (6debd4f, review approved: task-4-review.md)
Task 5: complete (1492c79, review approved after 2 fix commits: task-5-review.md)
Task 6: complete (400a65c, review approved: task-6-review.md)
Task 7: complete (b03eadb, review approved: task-7-review.md)
Task 8: complete (0551f3f, review approved: task-8-review.md)

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| Plan S25 | planner | opus | 228959 | — |
| T3 | implementer | sonnet | 31736 | 32s |
| T3 review | reviewer | sonnet | 24776 | 13s |
| T4 | implementer | opus | 70343 | 183s |
| T4 review | reviewer | opus | 62695 | 95s |
| T5 | implementer | sonnet | 85080 | 207s |
| T5 review | reviewer | sonnet | 99373 | 208s |
| T5 fix | implementer | sonnet | 65011 | 111s |
| T5 fix | implementer | sonnet | 52537 | 80s |
| T5 re-review | reviewer | sonnet | 73003 | 304s |
| T6 | implementer | sonnet | 64070 | 150s |
| T6 review | reviewer | sonnet | 71732 | 172s |
| T7 | implementer | sonnet | 135039 | 541s |
| T7 review | reviewer | sonnet | 123636 | 297s |
| T8 | implementer | sonnet | 80599 | 133s |
| T8 review | reviewer | sonnet | 113697 | 214s |
| Branch review | reviewer | opus | 94808 | 509s |
| Branch fix wave 1 | implementer | sonnet | 106899 | 259s |
| Branch fix wave 1 re-review | reviewer | sonnet | 77146 | 214s |

Tasks 1–2 rows and their review rows were not captured (the driver's in-memory counts were lost); `step-measures.mjs` reads them from transcripts.

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | — |  | approved, 3 minors (task-1-review.md) |
| T2 | 1 | first | — |  | approved, 2 minors (task-2-review.md) |
| T3 | 1 | first | — |  | approved, 1 minor (task-3-review.md) |
| T4 | 1 | first | — |  | approved, 3 minors (task-4-review.md) |
| T5 | 1 | first | input |  | changes requested: close-out text could record one finding twice (task-5-review.md) |
| T5 | 2 | fix | input |  | merged by meaning, as the first fix ruling asked; narrowed before its review (task-5-report.md) |
| T5 | 3 | fix | — |  | approved, 3 minors (task-5-review.md) |
| T6 | 1 | first | — |  | approved, 3 minors (task-6-review.md) |
| T7 | 1 | first | — |  | approved, 4 minors (task-7-review.md) |
| T8 | 1 | first | — |  | approved, 2 minors (task-8-review.md) |
| T7 | 2 | fix | input |  | branch fix wave 1: the back-fill takes numbered deferred items (branch-review.md) |
| T8 | 2 | fix | input |  | branch fix wave 1: S13 gains its seven numbered records (branch-review.md) |

## Summary
did: Deferred findings are records on the item that found them: backlog-check checks them, validate-plan makes a plan say taken or left for every open record it meets, /step close-out writes records and applies taken and left, the planner writes those lines, and a one-off back-fill wrote 100 records on 15 closed items.
found: Real ledgers repeat branch-review minors word for word; 79 of the 100 back-filled records touch unknown, so no plan is asked about them; S13's seven numbered deferred minors needed a wider rule; the T1 to T3 reviews found only minor gaps.
differs: By rulings on the item, close-out also merges a review minor with carried bullets of identical text, and the back-fill also takes numbered items.
open: This step's findings are S25-D1 to S25-D27; validate-plan on this step's own plan would now ask for lines on records it meets.
safe: No economy, ledger, Spark or state-hash code; no existing test or pinned value changed; backlog-parse, plan-rules and split-rules untouched.

## History
- 2026-11-25 S25 plan committed (bc2014b): 8 tasks
- 2026-11-25 S25 tasks 1–3 built and approved; task 4 built (6debd4f), unreviewed
- 2026-11-25 S25 paused by the owner during the repeated-work study (docs/studies/2026-11-25-repeated-work/study.md); to resume in a fresh session
- 2026-11-25 11:29 T4 catch-up: resumed in a fresh orchestrator session at the task 4 review (progress.md)
- 2026-11-25 11:31 T5 catch-up: T1–T3 reviews have no summary block, so implementers read the review files; ruling on the item (progress.md)
- 2026-11-25 11:39 T5 fix round: review requested changes, one record per finding across branch-review minors and carried bullets (task-5-review.md)
- 2026-11-25 T5 owner stop: the re-review was held until the owner answered the model question (progress.md)
- 2026-11-25 11:50 T5 fix round: the merge ruling narrowed to identical text before the re-review, as every known repeat is word for word and spec §12 defers grouping by meaning (progress.md)
- 2026-11-25 12:39 branch fix wave 1: corrected after branch review: the back-fill takes numbered deferred items and S13 gains its seven records (task-7-brief.md, task-7-report.md, task-7-review.md, task-8-report.md, task-8-review.md, branch-review.md)

## Measures
- window: 2026-11-25T00:00:00.000Z .. 2026-11-25T17:48:53.000Z; transcripts: 24
- implementer: 11 agents, 11.2 turns/agent, 6.24 actions/turn, 6.79 inner/script; scripts 0/1/2-3/4+: 8/15/23/67
- reviewer: 11 agents, 9.1 turns/agent, 4.9 actions/turn, 5.51 inner/script; scripts 0/1/2-3/4+: 5/10/34/40
- planner: 1 agents, 41 turns/agent, 2.51 actions/turn, 2.58 inner/script; scripts 0/1/2-3/4+: 20/7/4/9
- general-purpose: 1 agents, 33 turns/agent, 32.88 actions/turn, 33.91 inner/script; scripts 0/1/2-3/4+: 10/5/5/12
- re-writes: compaction 0 (0.0k tok); model switch 0 (0.0k tok); gap>1h 0 (0.0k tok); gap 5m-1h 0 (0.0k tok); prefix changed 31 (76.1k tok)
- zero-logged scripts: 43 of 274 (helper 3, tool 0, none 40)
- attempts: 12 rows over 8 tasks (0 unreadable); kinds: first 8, fix 4, escalate 0, re-specify 0, split 0; faults: input 4, context 0, unit 0; first-pass clean: 5; prep: used 0, stale 0, discarded 0
- findings: not recorded
- concerns: 3 of 9 reports
- not recorded yet: summary errors and summary cost (P4), read-ahead time and waste (P8), lanes (P6), untraced rules and rulings (P9)
- text in force: 12d8cf9
- owner: yes
- note: the general-purpose row and one of the transcripts are not S25 spawns (the repeated-work study's agent, which read S25's worktree)

## Close-out notes (from the planner and the S24 carry-over)
- Close-out applies S24-D2 taken (Task 5 fixes section 6's "A later `## Summary` replaces it" sentence), S24-D3 left and S24-D4 left; Task 8 confirms these ids.
- Do not re-run `validate-plan` on this plan after Task 8.
- Give the branch review the `full_check`, `fault` and `summary` fields (S24 branch finding: the branch-review prompt lacks them, so the hard-check gate would otherwise overturn it).
- Task 1's review package file is named `review-bc2014b..158beb3.diff` but the reviewed range is bc2014b..6d645c9; the git range is authoritative.

## Carried minors (deferred)
- task-1: red run not test-first (module written before tests; red run failed on import)
- task-1: "  - from:x" (no space after colon) is reported as "unknown key: from", a misleading message
- task-1: "## Deferred" header matched after trimEnd, looser than the grammar's "exactly"
- task-2: a duplicate id within one item names the same file twice in the deferred-id message
- task-2: deferredFindings' catch-all emits an unspecified id 'deferred' finding; loadRecords in main sits outside any try
- task-3: groupRecords sorts keys with raw < comparison (code-unit order); deterministic but undocumented
- task-4: planFiles ignores absolute paths (backtickPaths drops them), so a plan that writes absolute paths in Files meets no record by path
- task-4: planFiles reads step-line paths when no `**` line follows `**Files:**` (as the brief specifies)
- task-4: no never-throws test for planFiles, planSections or checkPlanDeferred; checkPlanDeferred would throw on a null record entry
- task-5: section 6 allows `§` touches on an item with no `spec:`, which backlog-check rejects
- task-5: section 6 does not require repo-relative `touches:` paths, so a bare filename parses but never matches
- task-5: section 6 gives no fallback for a finding with no path or section
- task-5: the text test accepts `taken` and `left` as substrings of almost any prose
- task-5: section 6's merge sentence does not say a list marker or a trailing `— check:` tag is ignored, so a repeat of a minor written without a `MINOR:` line may get a second record
- task-6: planner.md's "change nothing else in the plan" on a revision forbids adding the record lines validate-plan may then require
- task-6: planner.md does not say the plan's `**Spec:**` sections are checked against the plan item's `spec:`
- task-6: two weak pins in the planner text test (`## Deferred` is satisfied by `## Deferred records`; path matching pinned only by the word `directory`)
- task-7: test gaps (no id gap fixture, no two-items-one-ledger or unholdable-path case, no S1/S10 prefix case in the CLI test)
- task-7: the back-fill CLI accepts a following flag as the value of `--report` or `--root`
- task-7: the back-fill CLI writes items before the report, so an unwritable report path exits 1 with items already changed
- task-7: `planBackfill` ignores an item's deferred-format problems, so a later `--write` could duplicate a record or reuse its id
- task-8: backfill-report.md cites S25's own ledger at lines that have since moved
- branch-fix-1: the back-fill's `isMinorLine` strips only `- `, so a numbered "Ruling" line naming a deferred minor would be selected by rule (b)
- branch-fix-1: S13's seven new records touch `unknown`, so a plan changing `crates/report` or `draw_stock` is not asked about them
