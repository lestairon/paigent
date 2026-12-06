# Branch review: F4 cross-repo references

Range 30ddbe5..58f893e, 3 tasks. Read the full diff of lib/ and backlog-check.mjs, plus the three reviewed summaries.

## Reviewed summaries
- Task 1 found/open: nothing / none. Resolved.
- Task 2 found: Task 1's repo:id test now needs a sibling. Resolved in .claude/tools/tests/backlog-xref.test.mjs (the injected sibling holds S90). open: none.
- Task 3 found/open: nothing / none.

## Findings
critical: none
important: none
minor:
- The `depends` and evidence paths give a 'self' repo different outcomes: a missing local id is `unknown-dependency` in depends but `xref-unknown` in evidence. This matches the documented rules but could confuse readers. — check: soft

pinned_values_unplanned: none (no goldens or caps touched)

full check: EXIT=0
amend: none
range: 30ddbe57a294da146bce5effde426c1955a8f9e2..58f893e8cb80c6318ca6294ef319ce00f83887f2
verdict: approved
fault: —
why: full check EXIT=0 (1877 pass), all three tasks deliver the plan, no open gaps

## Summary
did: backlog items accept an inline-list `depends` (local ids checked as unknown-dependency or self-dependency); a repo:id in depends or evidence resolves against a sibling at ../<repo> beside the main checkout (xref-unchecked warning when absent, xref-unknown error when the id is missing); mainCheckoutOf moved to lib/backlog-load.mjs with siblingLookup; CLAUDE.md documents it
found: Task 1's repo:id test needed an injected sibling once Task 2 landed (fixed in Task 2)
differs: none
open: none
safe: no item files edited; no pinned values changed; 1877 tests pass
