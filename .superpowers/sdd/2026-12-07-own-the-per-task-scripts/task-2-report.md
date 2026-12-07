# Task 2 report

Added .claude/tools/sdd/task-brief.ts (exports taskText; CLI with -C, usage/number validation exit 2, missing task exit 3 with no file, default out via workspaceFor) and 7 tests in .claude/tools/tests/sdd-task-brief.test.mjs. Red run (Step 2) skipped: the script was written before the first run. One test expectation I wrote was wrong (final task has no trailing blank line in my fixture) and was corrected. Full check (revision 2) EXIT=0, 1420 tests, log task-2-check-1.log, record written.

## Summary
did: Added .claude/tools/sdd/task-brief.ts cutting a task with planTasks (heading through the line before the next level 1-3 heading, fences respected), -C, default out <workspace>/task-N-brief.md, exit 2/3 as upstream; 7 tests.
found: planTasks end is the next boundary's 1-based line, so the slice is lines[line-1, end-1); a trailing newline in the file yields an extra empty element that is dropped.
differs: red run of Step 2 skipped.
open: none
safe: none
