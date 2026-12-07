# Task 2 review

Scope matches the brief: split-rules.mjs:348 adds the optional ledger parameter (default unchanged, existing assertions unchanged); backlog-check.mjs historyLookup resolves artifactPaths(dir).ledger per worktree with a default fallback on throw. Tests set a non-default root and assert it is used (split-rules.test.mjs:328; backlog-check-history-paths.test.mjs covers configured, default hidden, config error fallback). Core imports only core lib. The one non-test caller, backlog-view/snapshot.mjs:173, still passes no ledger; Task 3 lists snapshot.mjs, so that is planned.

critical: none
important: none
minor: none
pinned_values_unplanned: none

full check: EXIT=0 (record task-2-check-1.json)
amend: none
range: de18585..153bf80
verdict: approved
fault: —
why: approved; diff matches Task 2 Interfaces, tests use a non-default ledger, check record verified EXIT=0 (1815 pass)

## Summary
did: previousCopyPath takes an optional ledger (default DEFAULT_PATHS.ledger); backlog-check --summary reads each worktree's history under that worktree's configured ledger, default on a config error
found: none beyond the brief
differs: none
open: none
safe: none
