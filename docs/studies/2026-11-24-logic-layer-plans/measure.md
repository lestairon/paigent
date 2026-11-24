# Plan composition and MIA traceability (measured 2026-11-24)

Method: fence-aware node parse (m3.mjs, mia2.mjs in /tmp/claude-1000/-home-lestairon-projects-agent-world/e86b3b11-8b93-49d0-9b04-b949c3e85871/scratchpad/logic-layer-study). A fence opens on a run of 3 or more backticks or tildes and closes only on a run of the same character, at least as long, with nothing after it. "#" lines inside fences are ignored. No fence longer than 3 occurs in these four files. "#" lines skipped inside fences: 30 / 14 / 0 / 1 (the fix mattered most for split-during-planning).
Reconciliation: the given totals are UTF-16 character counts (they match exactly: 103356, 86256, 154341, 98195). Figures below are UTF-8 bytes, so they are slightly larger (103912, 86600, 154476, 98260). Task counts 9/6/8/8 match. No unfenced level-2 heading follows the last task, so "from Task 1 on" equals "task bodies".

## (1) Composition, bytes

| plan | total | header | ### Context | task bodies | code fenced in tasks | unfenced in tasks |
|---|---|---|---|---|---|---|
| split-during-planning (9 tasks) | 103912 | 15053 | 8860 | 79999 (77%) | 28831 (36% of tasks) | 51168 |
| backlog-view (6) | 86600 | 11194 | 21762 | 53644 (62%) | 7674 (14%) | 45970 |
| readings-cleanup (8) | 154476 | 15456 | 32747 | 106273 (69%) | 62435 (59%) | 43838 |
| wake-fixes (8) | 98260 | 14581 | 29864 | 53815 (55%) | 19869 (37%) | 33946 |

Header plus Context is 23%, 38%, 31%, 45% of each plan.

## Intent vs exact (task bodies)
Rule: fenced code is exact. In unfenced text, exact means characters inside inline backticks, plus whole blockquote lines, table rows, 4-space-indented lines, and lines starting Run/Expected/File(s)/Create/Modify/Test. Scaffold means only the "- [ ] **Step N:**" label prefix. All remaining characters are why/intent prose. This is an approximation.

| plan | exact (fenced + unfenced) | exact % | intent prose | % | scaffold |
|---|---|---|---|---|---|
| split-during-planning | 28831+22577 = 51408 | 64% | 24486 | 31% | 4105 |
| backlog-view | 7674+22805 = 30479 | 57% | 21587 | 40% | 1578 |
| readings-cleanup | 62435+20679 = 83114 | 78% | 21420 | 20% | 1739 |
| wake-fixes | 19869+13868 = 33737 | 63% | 18624 | 35% | 1454 |

Boundary check: between Task 1 and the start of Context there is nothing but the Context block. Every non-Task heading found after Context starts is level 4 ("####", sub-sections inside Context or a task). There is no level-3 heading other than "### Task N" and "### Context", so (b) and (c) are clean. Context carries 9-12 level-4 sub-sections per plan (e.g. ledger shapes, module map).

### Per task (exact column is unfenced exact only; add fenced for total exact)
| plan/task | bytes | fenced | unfenced exact | intent | scaffold |
|---|---|---|---|---|---|
| **2026-11-24-split-during-planning.md (Task | bytes | fenced | unfenced exact | intent | scaffold)** | | | | | |
| Task 1: | 9885 | 1808 | 3596 | 3933 | 548 |
| Task 2: | 14312 | 2414 | 4939 | 6552 | 407 |
| Task 3: | 5056 | 1408 | 1748 | 1611 | 289 |
| Task 4: | 4622 | 966 | 1762 | 1519 | 375 |
| Task 5: | 11960 | 2353 | 4262 | 4995 | 350 |
| Task 6: | 9869 | 3482 | 3407 | 2579 | 401 |
| Task 7: | 3648 | 982 | 1350 | 899 | 417 |
| Task 8: | 9524 | 7588 | 486 | 811 | 639 |
| Task 9: | 11123 | 7830 | 1027 | 1587 | 679 |

| **2026-11-23-backlog-view.md (Task | bytes | fenced | unfenced exact | intent | scaffold)** | | | | | |
| Task 1: | 8695 | 1486 | 3560 | 3266 | 383 |
| Task 2: | 6740 | 297 | 3096 | 3096 | 251 |
| Task 3: | 8072 | 2037 | 2795 | 2998 | 242 |
| Task 4: | 9170 | 345 | 4420 | 4153 | 252 |
| Task 5: | 5552 | 596 | 2007 | 2806 | 143 |
| Task 6: | 15415 | 2913 | 6927 | 5268 | 307 |

| **2026-11-22-readings-cleanup.md (Task | bytes | fenced | unfenced exact | intent | scaffold)** | | | | | |
| Task 1: | 15365 | 4708 | 6273 | 4026 | 358 |
| Task 2: | 10421 | 3420 | 3638 | 3170 | 193 |
| Task 3: | 20317 | 15109 | 2550 | 2402 | 256 |
| Task 4: | 24133 | 16825 | 2971 | 4177 | 160 |
| Task 5: | 10506 | 7427 | 1473 | 1362 | 244 |
| Task 6: | 12919 | 9484 | 1396 | 1841 | 198 |
| Task 7: | 5749 | 2697 | 1068 | 1863 | 121 |
| Task 8: | 6863 | 2765 | 1310 | 2579 | 209 |

| **2026-11-21-wake-fixes.md (Task | bytes | fenced | unfenced exact | intent | scaffold)** | | | | | |
| Task 1: | 3766 | 2159 | 930 | 544 | 133 |
| Task 2: | 7520 | 3148 | 2093 | 2028 | 251 |
| Task 3: | 2427 | 501 | 602 | 1197 | 127 |
| Task 4: | 18223 | 12632 | 2490 | 2837 | 264 |
| Task 5: | 2939 | 0 | 921 | 1897 | 121 |
| Task 6: | 5642 | 1429 | 1366 | 2657 | 190 |
| Task 7: | 5155 | 0 | 2111 | 2844 | 200 |
| Task 8: | 8143 | 0 | 3355 | 4620 | 168 |

## (2) MIA acceptance criteria and traceability
Parse covered 178 plans in /home/lestairon/projects/MIA/.claude/plans.
- Plans with "## Acceptance Criteria": 170. AC bullets in total: 1610.
- Bullets carrying an id (widened test, any 1-4 capital letters plus digits, e.g. AC-1, A5): 50 bullets in 15 plans; the strict AC-n test gives 16 in 2 plans (pl-2-phase0-categorization-extraction.md, pl-2-prod-safety-hardening.md). Bullets without any id: about 97%. Acceptance sections written as numbered lists: 79 items in 10 plans; there "AC 3" is a de facto id by position.
- Specific references (AC n, criterion n) inside `### Modifications`: 11 plans. Inside Test Cases to Add or Test Contract: 5 plans. Either: 14 of 178. The references are positional, not ids.
- Outside AC, spec and tests, "AC n" appears mostly under Scorecard (21 plans), Review: <slug> sections, evidence headings, Open Questions and Phase Gates. Reviewers refer to criteria by position or number.

> - [ ] **AC-1** The verbatim BatchError.message for BOTH categorizeBatch and ... (pl-2-phase0-categorization-extraction.md)

> - add: an effort: &lt;value&gt; line directly after model: (values per AC 1)
 (agent-effort-pins-sonnet-first-trial.md, a Modification)

> AC 30 cannot be met under AC 31 (a review note, positional)

planner.md has no criteria-to-tests link; Test Cases are keyed by function name. Traceability it does define: `test_file:` lines ("one test_file: line per test file (the Stop gate parses these)"); the `(expect: green)` marker; the `verify:` frontmatter predicate; `aliases:` to backlog IDs; `Phase N → item box <id>.<n>`; the `gate0:` line.

## Summary
1. Task bodies are 55-77% of each plan; 14-59% of those bytes are fenced code.
2. Exact material (code plus inline code, tables, quotes) is 57-78% of task bodies, why/intent prose 20-40%.
3. Header plus Context is 23-45% of plan bytes.
4. MIA criteria rarely carry ids (50 of 1610 bullets in 15 plans, 16 in 2 plans under strict AC-n); numbered lists give 79 positional items.
5. Only 14 of 178 MIA plans cite a criterion in Modifications or tests, by position; planner.md has no criteria-to-tests link.
