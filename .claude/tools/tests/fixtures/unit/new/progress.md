# SDD ledger — plan: docs/superpowers/plans/2026-11-26-settings-and-hooks.md

Task 1: complete (commits bcd393e..26fd96d, review approved after 1 fix round: task-1-review.md)
Task 2: complete (commits 26fd96d..35d54bc, review approved: task-2-review.md)

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | unit |  | changes_requested: reserved-word prefixes allow cargo silently (task-1-review.md) |
| T1 | 2 | fix | — |  | approved after fix: reserved words and builtin handled (task-1-review.md) |

## Summary
did: a project PreToolUse hook denies cargo in a live run's worktree
found: the code graph's .claude exclusion is compiled into the indexer
differs: none
open: the owner applies the proposals
safe: no cargo run; no pinned values changed; full check EXIT=0

## History
- 2026-11-26 00:44 T1 fix round: reserved-word prefixes let cargo through silently (task-1-review.md)
## Carried minors (deferred)
- task-1: `function name { …; }` in `.claude/tools/lib/cargo-gate.mjs` still gives allow (task-1-review.md)
- plan: task briefs omit the plan Context sections that a task's Interfaces line names (task-2-report.md)
