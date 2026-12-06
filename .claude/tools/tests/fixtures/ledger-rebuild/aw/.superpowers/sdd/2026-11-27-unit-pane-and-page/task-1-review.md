# Task 1 review: Rows in the owner's order of reading

Range: bb45ff1..0691181 (one commit, 4 files, 7 insertions, 7 deletions)

verdict: approved
full check: EXIT=0
pinned_values_unplanned: none
fault: —
amend: none

## Full check

Run by this reviewer from the worktree, as one chain: the tool tests, `backlog-check --check`, `validate-plan` on this plan.

- First run: exit 1 from the tests, 1370 pass and 1 fail. The failure was "a spec edit is a new version with the new rule; no writes" (`backlog-view-rules.test.mjs:137`); the only differing entry in its listing was `.git/objects/maintenance.lock`. That is the S43-D3 flake the plan's Global Constraints allow to be re-run once.
- Second run: exit 0, 1371 tests, 1371 pass, 0 fail, 0 skipped; `backlog-check` ended "50 items, no contradictions" (warnings only); `validate-plan` passed.

## Spec compliance

- `paneRows` adds `changed` before `safe` (`unit-pane.mjs:474-475`), giving name, summary, ladder, changed, safe, history, deferred, links. The "in order:" comment above it names that order.
- `paneText` and the page's `renderUnit` (`static/app.js`) both walk the rows in array order, and `style.css` has no `order:` or reverse rule on them, so the text dump and the page follow.
- Spec §7.2: Changed is item 4 and Safe? item 5; the word diff shows only the numbers and the item order. No other spec text changed.
- Only the two order literals the plan names changed in existing tests (`unit-pane-rows.test.mjs:21`, `backlog-view-unit.test.mjs:138`, inside the plan's :137-138).
- Commit subject matches Step 5. `git diff --check` is clean. The diff package's changed lines match `git diff` for the range.

## Note check (task-2-prep.md)

Every line checked at 0691181 (names, line numbers, descriptions): all correct.

## Observations (not findings)

- `docs/studies/2026-11-26-session-ideas/study.md` I7 still describes the old order. It is a dated study record, and the task does not ask for an edit there.

## Findings

- critical: none
- important: none
- minor: none

## Summary
did: The unit pane's rows (paneRows, and paneText with them) now read name, summary, ladder, changed, safe, history, deferred, links; spec §7.2's list has Changed as item 4 and Safe? as item 5, item text unchanged; the comment above paneRows names that order.
found: Only the two order literals the plan names pinned the order: with them re-pinned and the two adds swapped, all 1371 tool tests pass.
differs: none
open: none
safe: tooling and spec list order only, no economy or saboteur scope; pinned values re-pinned: the two row-order literals (unit-pane-rows.test.mjs:21, backlog-view-unit.test.mjs:138).
