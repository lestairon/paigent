# Task 1 report

Commit bf0d6bc. Red run exit 1 (module absent), green 11/11. Full check task-1-check-1.log EXIT=0 (1405 pass). Worktree preflight output unchanged vs pre-change (all four agents still checked; saboteur clean).

## Summary
did: preflight now checks only shipped agents (lock files, else manifest include/exclude, else all) via shippedAgents in lib/preflight-agents.mjs, and reports each absent shipped agent as missing-agent
found: this repo's preflight already exits 1 on pre-existing missing-path findings (CLAUDE.md brace glob, lock, guarded-scope.md); output identical before and after
differs: none
open: none
safe: none
