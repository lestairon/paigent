# Task 1 report

Commit 02e1b95. Red run exit 1 (module missing), green 6/6. Full check task-1-check-1.log EXIT=0 (1854 pass).

planInstall: contents is an object path->Buffer; oldLock {files}; sync overwrites old-lock files, conflicts on unlisted existing differing files unless force; deletes = old-lock files (safe, unprotected) absent from new list and present in target.

## Summary
did: committed manifest .claude/framework.json (include/exclude per Global Constraints) and lib/install.mjs with resolveCommit, frameworkFiles, readAt, planInstall, isProtected, safePath; 6 tests on temp git repos
found: spawn prompt named the brief path as the report path; report written to task-1-report.md instead so the brief is kept
differs: lock file .claude/framework.lock.json is also treated as protected in plans; identical existing files are not planned as writes
open: none
safe: none
