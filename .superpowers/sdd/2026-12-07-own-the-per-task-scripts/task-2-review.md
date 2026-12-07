# Task 2 review

Check record did not verify (key, clean-at-review), so the full check was run by the reviewer.
full check: EXIT=0
amend: none

- Step 2 red run skipped; tests assert exact output so they are not vacuous — rule: none — check: soft (minor)
- No casts or any in task-brief.ts; Node type stripping compatible; 1420 tests pass.

range: b0cbc46..9c7acbe
verdict: approved
fault: —
why: full check EXIT=0 (1420 tests), implementation and tests match the task text; only the skipped red run is noted.

## Summary
did: Added .claude/tools/sdd/task-brief.ts cutting a task with planTasks (fences respected, ends at next level 1-3 heading), -C, default out <workspace>/task-N-brief.md, exit 2/3 as upstream; 7 tests.
found: planTasks end is the next boundary's 1-based line, so the slice is lines[line-1, end-1); a trailing newline's empty element is dropped.
differs: Step 2 red run skipped (process only; tests pass and assert exact cuts).
open: none
safe: none
