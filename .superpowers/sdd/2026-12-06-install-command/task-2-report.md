# Task 2 report

Commit 4d1bf64 "F3: install.mjs init and sync".
- CLI: `install.mjs init <target> [--source] [--ref] [--force]`, `sync <target> [--ref]`; exit 0/1/2 per brief. init with lock -> "use sync" exit 1; sync without lock exit 1. Lock {source, ref, commit, files} with files from frameworkFiles(source, commit). Conflicts exit 1 before any write.
- Tests: .claude/tools/tests/install-cli.test.mjs, 4 tests, cover every Step 1 case, seeded project files checked by sha256 after each command.
- Full check: task-2-check-1.log, EXIT=0 (1858 pass).

## Summary
did: added .claude/tools/install.mjs (init/sync CLI: parse args, plan via lib, write then delete, lock last with files=frameworkFiles; prints hook lines on init) and 4 CLI tests on temp v1/v2 repos
found: sync has no --source, so it reads source from the lock; usage errors (unknown flag, --force on sync) exit 2
differs: Step 2 (see tests fail) was not observed separately; tests and CLI were written together, then run green
open: none
safe: none
