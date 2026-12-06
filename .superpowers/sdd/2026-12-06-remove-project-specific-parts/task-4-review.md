# Task 4 review

Commit range bcf449d..6160150. Task text: denylist test over the shipped set; fix each hit; check-record.mjs:2 reworded.

- Test matches Step 1: reads framework.json, walks include minus exclude, exact plan regex, no "ledger", reports file:line.
- Fixes are the hits the test found; preflight-rules and view-paths edits are comment/data only.

## Findings
critical: none
important: none
minor:
- unit-pane safeOf now takes worldPrefixes defaulting to [], but backlog-view/routes.mjs:542 and :587 call safeOf({ review, changed }) without it, so the unit pane's world-code fact is always 0 ("none") in the running view: a silent false "none" rather than "not recorded". Acceptable for the generic framework, but the summary's differs/open lines did not say it; corrected below — check: soft
- shipped-generic.test.mjs imports `relative` from node:path and never uses it — check: soft
- summary differs/open: omitted that no production caller passes worldPrefixes (open: none is too strong) — check: soft

pinned_values_unplanned: none (ALLOWED_TOP.length 7 -> 6 is a test count, not a golden hash or cap constant; the plan has no Pinned values list, and the change follows the planned "fix each hit")

full check: EXIT=0
(ran myself: 1386 pass, 0 fail)
amend: none
range: bcf449d..6160150
verdict: approved
fault: —
why: test and fixes match Task 4; full check EXIT=0 (1386 pass); only minor findings

## Summary
did: shipped-generic.test.mjs reads framework.json include minus exclude, scans every shipped file for the plan's denylist (no "ledger") and reports file:line; the five hits it found are fixed (check-record.mjs:2 reworded as planned)
found: beyond check-record.mjs:2 the test flagged code: view-paths ALLOWED_TOP held 'crates/', unit-pane safeOf counted crates/ paths as worldFiles, preflight-rules had a crates/ comment example
differs: ALLOWED_TOP drops 'crates/' (6 tops); safeOf takes worldPrefixes, [] by default, and no production caller (backlog-view/routes.mjs:542,587) passes it, so the view's world-code fact always reads 0 ("none"); tests pass ['crates/'] where they pinned counts
open: the world-code fact in the unit pane is now always 0 in the view until a caller supplies prefixes (e.g. from guarded scope)
safe: ALLOWED_TOP.length 7 -> 6 in view-paths.test.mjs (a test count of served tops, not a golden hash or cap; follows from the planned "fix each hit"); no guarded-scope or ledger code touched
