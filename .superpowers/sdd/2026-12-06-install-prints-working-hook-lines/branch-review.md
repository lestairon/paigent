# Branch review F36 (S36)

Reviewed summaries: task-1 found none, open none; task-2 found (toy-example.test.mjs required guard-write-scope.sh): resolved in plan rev 1 and the task-2 commit (toy-example.test.mjs re-pinned to session-digest.sh, read-log.sh plus a negative guard assertion); open none.

Review Focus: the printed command strings match the shipped settings form (escaped quotes, a literal $CLAUDE_PROJECT_DIR); guard-write-scope.sh appears only in the per-agent note and the test asserts that negative; the CLAUDE.md and quickstart wording matches the output; sync output is unchanged.

Findings: none.
pinned_values_unplanned: none (the toy-example hook list is named in plan rev 1)

full check: EXIT=0
amend: none
range: d770860..306a408
verdict: approved
fault: —
why: full check EXIT=0 (1406 pass); the hook output, tests and docs match the Review Focus; all found/open lines resolved

## Summary
did: install.mjs init prints the session-digest and read-log settings lines in the $CLAUDE_PROJECT_DIR form and says guard-write-scope.sh is wired per agent; the tests assert each line and the negatives; CLAUDE.md, quickstart and toy settings match
found: toy-example.test.mjs pinned guard-write-scope.sh in the toy settings; plan rev 1 re-pinned it
differs: none
open: none
safe: no guarded scope; one pinned value changed (toy-example hook list), planned in rev 1
