# Task 3 review

Commit 58f893e adds one CLAUDE.md bullet after the Backlog line. The wording matches the code: backlog-rules.mjs emits unknown-dependency and self-dependency for bare ids, and warns xref-unchecked when the sibling is absent. It errors xref-unknown when the sibling is present without the id. backlog-load.mjs siblingLookup resolves at dirname(main checkout)/<repo>. CLAUDE.md is the only file changed. No pinned values touched. No findings.

full check: EXIT=0
amend: none
range: 062497c597e9aa5d078bed04e4bcfc09fd8c738e..58f893e8cb80c6318ca6294ef319ce00f83887f2
verdict: approved
fault: —
why: doc bullet is accurate against the Task 1 and 2 code; full check EXIT=0 (1877 pass, 0 fail)

## Summary
did: CLAUDE.md now tells an agent to list dependencies as `depends: [F2, agent-world:S90]`, cite `repo:ID` in evidence, expect siblings at `../<repo>` beside the main checkout, and read `xref-unchecked` (warning, sibling absent) and `xref-unknown` (error, sibling lacks the id) correctly
found: nothing beyond the brief; no cargo in the full check, so no check record was written
differs: none
open: none
safe: no item files edited; no pinned values changed; full check EXIT=0 (1877 pass, 0 fail)
