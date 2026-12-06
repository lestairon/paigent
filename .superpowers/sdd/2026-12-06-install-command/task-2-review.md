# Task 2 review: install.mjs init and sync CLI

The CLI matches the Interfaces line: usage, defaults (source = repo root, ref HEAD on init / lock commit on sync), exits 0/1/2, lock {source, ref, commit, files} with files from frameworkFiles, written last and directly; writes before deletes; hook lines printed on init. Tests cover every Step 1 case: v1 install and lock sha, v2 update/add/delete, no-ref sync no-op, init conflict writes nothing, seeded project files hash-stable, no-.claude target, identical-files init still locks the full list and a later sync deletes.

## Findings
- minor: Step 2 (RED) skipped, disclosed under differs; the tests are behavioural and would fail without the CLI. — check: soft

Note check (task-3-prep.md): all three lines match the commit (USAGE at install.mjs:8, lock shape, init output).

full check: EXIT=0
amend: none
range: d076c0b..4d1bf64
verdict: approved
fault: —
why: the CLI and tests meet Task 2 and the full check (backlog-check, validate-plan, 1858 tests) passes

## Summary
did: added .claude/tools/install.mjs (init/sync CLI: parse args, plan via lib, write then delete, lock last with files=frameworkFiles; prints hook lines on init) and 4 CLI tests on temp v1/v2 repos
found: sync has no --source, so it reads source from the lock; usage errors (unknown flag, --force on sync) exit 2
differs: Step 2 (see tests fail) was not observed separately; tests and CLI were written together, then run green
open: none
safe: none
