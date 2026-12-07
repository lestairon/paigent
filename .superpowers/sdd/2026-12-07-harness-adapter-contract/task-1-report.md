# Task 1 report: Prompt fragment and harness-syntax library

Commit: f7caf63 feat(F42): harness-fragment lib splits a role prompt and finds harness tool syntax

- Step 1-2: wrote .claude/tools/tests/harness-fragment.test.mjs; it failed with ERR_MODULE_NOT_FOUND.
- Step 3: wrote .claude/tools/lib/harness-fragment.mjs (pure, no IO, no casts, header comment naming C8).
- Step 4: focused test 14/14 pass; full check (task-1-check-1.log) EXIT=0, core 383 pass, tools 1486 pass, 0 fail; check record task-1-check-1.json written.

Choices the brief left open:
- Lines come from text.split('\n') with the final empty element dropped when the text ends in a newline (the sample's 13 lines).
- An unclosed frontmatter marks every line frontmatter and records 'frontmatter is not closed'.
- 'end without begin' leaves the line shared; a 'begin inside fragment' line is a fragment line and the open fragment continues; a mismatched end records the error and still closes the fragment.
- Fragment text is the raw lines strictly between the markers, joined by '\n'.

## Summary
did: built .claude/tools/lib/harness-fragment.mjs (fragmentMarkers, splitPrompt, sharedLines, HARNESS_SYNTAX in plan order, harnessSyntaxHits) and 14 node:test cases covering the brief's samples, errors and hit rules
found: a trailing newline does not produce an extra empty line; an end without begin stays shared, a mismatched end still closes the fragment
differs: none
open: none
safe: none
