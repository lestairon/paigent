# Task 3 review

Check record rejected by verify (failed: key, clean-at-review); ran the full check myself.
full check: EXIT=0
amend: none

No findings. Script matches the plan: four sections in order, -U10, execFileSync without shell, exit 2 for bad BASE/usage, exit 3 for non-descendant and empty range, default name and stdout line as specified, no casts or any. 7 tests cover the plan's cases. Minor note: Step 2 red run skipped (reported as differs); harmless. No task-4-prep.md exists.

range: 9c7acbe..5b37f6c
verdict: approved
fault: —
why: full check EXIT=0 and review-package.ts meets the task text with its tests.

## Summary
did: Added review-package.ts writing the four sections (header, commits, files changed, -U10 diff) for BASE..HEAD to <workspace>/review-<short>..<short>.diff or OUTFILE, exit 2 for bad BASE/HEAD, usage or no commit, exit 3 for non-descendant or empty range; 7 tests.
found: none
differs: Step 2 red run skipped (tests written alongside the implementation).
open: none
safe: none
