# Task 1 review

Checked the diff against Task 1, the Global Constraints and the Review Focus. framework.json matches the Global Constraints. safePath rejects absolute paths, '..', '.', empty segments, backslashes and NUL. isProtected treats every path outside .claude/ as protected, and also the backlog, settings, framework.json and the lock. Paths from git and from the old lock are filtered through both checks before any write or delete is planned. Tests cover each Step 1 case on temp repos with the required git -c flags. Note lines checked: names and lines match (planInstall at line 47).

critical: none
important: none
minor:
- Treating the lock as protected and not writing identical files both depart from the plan. Both are safe. Task 2 must still record identical files in the lock's files list (planInstall omits them from writes) — check: soft

pinned_values_unplanned: none
full check: EXIT=0
amend: T2: lock files must come from frameworkFiles, not plan.writes (identical files are omitted from writes)
range: 8d8d6f010f66f52184a91489de9e84ab835524f9..02e1b9563ceaac01319c6b6618d131e612ed3f82
verdict: approved
fault: —
why: the lib meets Task 1 and the Review Focus path-safety rules, and the full check passes

## Summary
did: committed manifest .claude/framework.json (include/exclude per Global Constraints) and lib/install.mjs with resolveCommit, frameworkFiles, readAt, planInstall, isProtected, safePath; 6 tests on temp git repos
found: spawn prompt named the brief path as the report path; report written to task-1-report.md instead so the brief is kept
differs: lock file .claude/framework.lock.json is also treated as protected in plans; identical existing files are not planned as writes
open: none
safe: none
