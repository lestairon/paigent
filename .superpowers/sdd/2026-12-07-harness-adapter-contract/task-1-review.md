# Task 1 review: Prompt fragment and harness-syntax library

Range reviewed: 6ddefde..f7caf63 (one commit, two new files: .claude/tools/lib/harness-fragment.mjs, .claude/tools/tests/harness-fragment.test.mjs).

## Spec
- Every interface in the brief is built with the signature and shapes it gives: fragmentMarkers (lib:9), splitPrompt (lib:19), sharedLines (lib:60), HARNESS_SYNTAX in plan order with the plan's regexes copied exactly (lib:64-76), harnessSyntaxHits (lib:78), at most one hit per pattern per line, in line order then pattern order.
- The marker regex is the brief's, and it is matched on the trimEnd'd whole line (lib:7, lib:38). Frontmatter is line 1 exactly `---` through the next exact `---` line (lib:26-33). The error messages match the brief word for word.
- The header comment names C8 (lib:1-5). The lib does no IO, uses no casts and has no imports.
- The tests cover each sample the brief lists: the 13-line sample with frontmatter/fragment/shared lines and the fragment's text, no frontmatter, unclosed frontmatter, the four marker errors, a marker inside a sentence, sharedLines, pattern order, all 13 positive and all 8 negative samples, a pattern twice on a line giving one hit, two patterns on a line giving two hits, and n and text on each hit.
- Nothing is added beyond what the brief asks. The choices the report lists (a trailing newline adds no line, an end without begin stays shared, a mismatched end still closes the fragment) fall in areas the brief leaves open and are reasonable.

## Findings
- The positive-sample test (test:77-85) only checks that the named pattern is among the hits (`some`). A sample that also hits a pattern it should not would still pass. The brief asks only for "hits with the named pattern", so this is polish — check: soft

## Note check (task-2-prep.md)
Every line matches the commit: the exports are at lines 9, 19, 60, 64 and 78, and the descriptions match the code. No findings.

## Summary check
All five lines match the diff. No findings.

full check: EXIT=0 (record task-1-check-1.json)
Verified with check-record.mjs verify (reuse true, no failed files). Node counts: 1869 pass, 0 fail (core 383 + tools 1486, as the report says). The log tail ends `EXIT=0`.
pinned_values_unplanned: none
amend: none
range: 6ddefde..f7caf63
verdict: approved
fault: —
why: the lib and tests build every interface, regex, error message and sample the brief names, and the verified full check record shows EXIT=0

## Summary
did: built .claude/tools/lib/harness-fragment.mjs (fragmentMarkers, splitPrompt, sharedLines, HARNESS_SYNTAX in plan order, harnessSyntaxHits) and 14 node:test cases covering the brief's samples, errors and hit rules
found: a trailing newline does not produce an extra empty line; an end without begin stays shared, a mismatched end still closes the fragment
differs: none
open: none
safe: none
