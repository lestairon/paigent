# Task 3 report

Commit cf198fb. New test .claude/tools/tests/artifact-paths-tools.test.mjs (8 tests, non-default roots work/plans, work/ledgers). Full check task-3-check-1.log EXIT=0 (core 383 pass, tools 1440 pass), record task-3-check-1.json. No existing expected value changed.

## Summary
did: check-record, task-commits (excludes), view-paths (allowedTop), context-pack, deferred-backfill, close-measures, workspace.ts and the backlog-view snapshot/routes now take the ledger (and plans) root from .claude/paths.json of the root they have; the snapshot carries paths per root
found: close-measures is the only mapCommits caller with a root; routes' readOrFail took roots, now takes the snapshot so it can apply the root's tops
differs: resolveServable/refusal gained an optional top parameter (default ALLOWED_TOP) to apply allowedTop per root; snapshot and close-measures fall back to defaults on a config error, context-pack/deferred-backfill/workspace exit 2 on it
open: none
safe: none
