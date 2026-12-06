# Task 4 report

Commit 6160150 `F24: test that the shipped framework names no project-specific term`.

- Created .claude/tools/tests/shipped-generic.test.mjs (reads .claude/framework.json, walks include minus exclude, denylist regex from the brief).
- First run red with 5 hits: check-record.mjs:2 (cargo), preflight-rules.mjs:22, unit-pane.mjs:20 and :131, view-paths.mjs:13 (crates/).
- Fixes: check-record comment reworded to "Runs not the check itself"; preflight comment example now `src/{a,b}/**`; view-paths ALLOWED_TOP drops 'crates/' (test re-pinned to 6, its refusal-reason cases moved from crates/lab/target to bench/lab/target); unit-pane safeOf gains a worldPrefixes argument, [] by default (routes.mjs callers pass none, so worldFiles reads 0 here, as it already did in this repo); unit-pane.test.mjs and unit-pane-rows.test.mjs pass worldPrefixes ['crates/'] to keep their pinned counts and the golden.
- Red run shown: planting "// cargo" at the end of .claude/tools/lib/view-paths.mjs failed the test with '.claude/tools/lib/view-paths.mjs:87: cargo'; removed, green again.
- Full check (task-4-check-1.log): EXIT=0; core 367 tests, tools 1386 tests, 0 fail. Record task-4-check-1.json written.
- Concern: the plan's Context did not list the tools/lib hits in view-paths, unit-pane and preflight-rules.
- No prep note: task 5 does not depend on task 4.

## Summary
did: shipped-generic.test.mjs reads framework.json include minus exclude, scans every shipped file for the plan's denylist (no "ledger") and reports file:line; the five hits it found are fixed
found: beyond check-record.mjs:2 the test flagged code: view-paths ALLOWED_TOP held 'crates/', unit-pane safeOf counted crates/ paths as worldFiles, preflight-rules had a crates/ comment example
differs: ALLOWED_TOP drops 'crates/' (6 tops); safeOf takes worldPrefixes, [] by default, so worldFiles is 0 unless a caller passes prefixes; tests pass ['crates/'] where they pinned counts
open: none
safe: pinned value ALLOWED_TOP.length 7 -> 6 in view-paths.test.mjs; no guarded-scope or ledger code touched
