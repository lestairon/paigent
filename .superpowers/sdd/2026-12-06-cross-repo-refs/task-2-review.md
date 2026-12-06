# Task 2 review

Commit 062497c against Task 2 and the Review Focus.

- Interfaces match: refsIn/splitRef in lib/backlog-xref.mjs (link targets stripped, unique, in order); mainCheckoutOf moved verbatim to lib/backlog-load.mjs and imported by backlog-check.mjs (one copy); siblingLookup returns items | null | 'self', cached per repo; both --check/write and --summary pass sibling.
- Review Focus: worktree-root test proves the sibling resolves beside the main checkout; absent sibling warns and exits 0, present without id exits 1; --check on this repo prints "backlog: 5 items, no contradictions" (colon-space evidence and URLs not tokens).
- Step 1 tests all present (refsIn cases, rules for depends and evidence, CLI cases, worktree, --summary).
- Task 1 test edit (sibling holding S90) is the right adjustment for the new rule.
- Note check: task-3-prep.md's three lines match the code (messages, levels, siblingLookup path and 'self').

Findings: none.

pinned_values_unplanned: none
full check: EXIT=0
amend: none
range: b49ab628d270b53bf65bc62e24b574a3138f1156..062497c597e9aa5d078bed04e4bcfc09fd8c738e
verdict: approved
fault: —
why: diff matches Task 2 interfaces and Review Focus, every planned test present, full check exits 0 (1877 pass)

## Summary
did: lib/backlog-xref.mjs (refsIn, splitRef); checkItems reports xref-unchecked (warning) for a repo:id in depends or evidence whose sibling is absent or no sibling fact, xref-unknown when the sibling lacks the id, and checks a 'self' repo as a local id; mainCheckoutOf moved to lib/backlog-load.mjs with new siblingLookup, wired into --check/write and --summary
found: Task 1's test "a repo:id depends entry gives no local finding" passed facts with no sibling, which now yields xref-unchecked; it now injects a sibling holding S90
differs: tests were written with the implementation in one pass, so the red run of Step 2 was not observed separately
open: none
safe: no item files edited; no pinned values changed; 13 new tests; 1877 pass, 0 fail
