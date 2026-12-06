# Task 2 report

Files: .claude/tools/lib/backlog-xref.mjs (new), lib/backlog-rules.mjs, lib/backlog-load.mjs, backlog-check.mjs, tests/backlog-xref.test.mjs (new), tests/backlog-rules.test.mjs (one test given a sibling fact).
Full check: task-2-check-2.log EXIT=0 (check-1 failed on the Task 1 test above). backlog-check --check on this repo: "backlog: 5 items, no contradictions".

## Summary
did: lib/backlog-xref.mjs (refsIn, splitRef); checkItems reports xref-unchecked (warning) for a repo:id in depends or evidence whose sibling is absent or no sibling fact, xref-unknown when the sibling lacks the id, and checks a 'self' repo as a local id; mainCheckoutOf moved to lib/backlog-load.mjs with new siblingLookup, wired into --check/write and --summary
found: Task 1's test "a repo:id depends entry gives no local finding" passed facts with no sibling, which now yields xref-unchecked; it now injects a sibling holding S90
differs: tests were written with the implementation in one pass, so the red run of Step 2 was not observed separately
open: none
safe: no item files edited; no pinned values changed; 13 new tests; 1877 pass, 0 fail
