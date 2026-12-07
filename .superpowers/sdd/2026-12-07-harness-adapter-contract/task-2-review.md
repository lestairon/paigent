# Task 2 review — agents' Working-in-scripts blocks become claude-code fragments

Commit: ab9d94e (range f7caf63..ab9d94e). Reviewed from the review package; no hunk was cut off, so no changed file was re-read beyond spot checks of marker line numbers (planner.md:36-45, reviewer.md:34-44 and :47, implementer.md:21-31, saboteur.md:19-29) to verify the task-3 note, and the Task 1 lib `.claude/tools/lib/harness-fragment.mjs` to confirm what `f.from`/`f.to` mean in the new test.

## Spec

- Step 1 (test): `.claude/tools/tests/harness-neutral-text.test.mjs` builds every assertion the brief lists: four roles present (:24-26); per agent no split errors, exactly one `claude-code` fragment starting `**Working in scripts.**` and including `REPL tool`, marker lines whole with blank line before begin and after end (:28-44); shared text free of HARNESS_SYNTAX with a file:line:pattern failure message (:46-51, listHits :22); no shared line starts `**Working in scripts.**` (:53-58); step templates clean (:60-66); anchors (:68-74); new wording present and old gone (:76-84). Root from `new URL('../../../', import.meta.url)` as asked.
- Step 3 (fence): all four blocks fenced with the exact layout blank / begin / blank / block / blank / end / blank. The diff shows every line inside the blocks as context only, so the move is byte for byte (Global Constraint).
- Step 4: exactly the three wording edits, verbatim to the brief (planner.md:33, reviewer.md:31, reviewer.md:47). No other agent line outside the fences changed.
- Step 5: graph-optional-text.test.mjs:50 and :53 re-pinned exactly as the plan names, and the `!includes('tools.')` loop added after :53.
- Bold anchors are all kept; each marker has blank lines on both sides, so `'\n\n'`-ending slices end where they did.
- Nothing added the brief does not ask for. No SKILL.md, hook, core file or item record touched.

## Quality

- The `'\n**The check.**'` anchor (test :81) is needed and correct: reviewer.md names **The check.** first inside the fragment's Batch reads bullet, so an unanchored indexOf would slice the wrong paragraph.
- Test assertions check real file content through the Task 1 lib; `raw[f.from - 1]`/`raw[f.to - 1]` match the lib's 1-based `from`/`to` marker lines, and `raw[f.from - 2]`/`raw[f.to]` are the surrounding lines.

## The check

`check-record.mjs verify` exited 0 for tip ab9d94e with the plan's full check line: record task-2-check-1.json, node pass 1876 fail 0; log tail ends `ℹ pass 1493 / ℹ fail 0 / EXIT=0`. Matches the report (core 383 + tools 1493 = 1876, 0 fail).

## Pinned values

Changed: graph-optional-text.test.mjs expectations `'tools.Grep','tools.Glob'` -> `'Grep','Glob'` and `'tools.mcp__fff__grep'` -> `'\`multi_grep\`'`; both named by the plan (Task 2 Step 5). pinned_values_unplanned: none.

## Summary check

All five lines match the diff and the plan. found: is accurate (reviewer.md:39 Batch reads names **The check.**) and is not a gap in the deliverable.

## Note check (task-3-prep.md)

Every line checked: fragments at planner.md:37-44, reviewer.md:35-43, implementer.md:22-30, saboteur.md:20-28, markers at those begin/end lines with blank lines on both sides, the test file and its 7 tests, reviewer.md:47 The check wording. All correct. No finding.

## Findings

critical: none
important: none
minor: none

full check: EXIT=0 (record task-2-check-1.json)
amend: none
range: f7caf63..ab9d94e
verdict: approved
fault: —
why: the four blocks are fenced byte for byte with the exact layout, the three neutral edits and the F41 re-pin match the plan, the new test builds every assertion, and the verified record shows EXIT=0

## Summary
did: fenced each agent's **Working in scripts.** block (planner, reviewer, implementer, saboteur) between <!-- harness:claude-code begin/end --> markers with blank lines around, made three shared-text wordings harness-neutral, re-pinned F41's Graph first test, and added harness-neutral-text.test.mjs (7 tests)
found: reviewer.md names **The check.** first inside its Batch reads bullet, so the test locates the paragraph by '\n**The check.**'
differs: none
open: none
safe: graph-optional-text.test.mjs expectations 'tools.Grep','tools.Glob' -> 'Grep','Glob' and 'tools.mcp__fff__grep' -> '`multi_grep`'; no guarded scope
