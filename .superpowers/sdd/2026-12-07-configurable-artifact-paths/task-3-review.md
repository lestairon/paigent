# Task 3 review: tool readers use the configured paths

Read the review package (153bf80..cf198fb, one commit cf198fb) in full. Every file the brief names is changed. inScope/keyOf/verifyRecord take the ledger. excludes/EXCL and allowedTop/ALLOWED_TOP are built as the Interfaces say. context-pack, deferred-backfill (lib and CLI), workspace.ts, snapshot and routes resolve the ledger per root, and previousCopyPath gets the ledger. The snapshot carries `paths` per root and fingerprints `.claude/paths.json`. The new test file covers every Step 1 case against the non-default roots work/plans and work/ledgers. No existing expected value changed.

## Findings
critical: none
important: none
minor:
- close-measures.mjs:31-34 declares the const `artifactPathsOr` between two import blocks. ESM hoists the imports so it works, but it reads badly, and it repeats snapshot.mjs `pathsOf` (one fallback helper duplicated) — check: soft
- snapshot.mjs build(): a local `resolveServable` wrapper shadows the imported name, which is aliased to `resolveAny`. It is correct, but a reader can mistake which function is called — check: soft

pinned_values_unplanned: none

full check: EXIT=0 (record task-3-check-1.json)
amend: none
range: 153bf80..cf198fb
verdict: approved
fault: —
why: approved; every brief reader uses the configured ledger/plans with tests on non-default roots, check record verified EXIT=0 (1823 pass)

## Summary
did: check-record, task-commits (excludes), view-paths (allowedTop), context-pack, deferred-backfill, close-measures, workspace.ts and the backlog-view snapshot/routes now take the ledger (and plans) root from .claude/paths.json of the root they have; the snapshot carries paths per root
found: close-measures is the only mapCommits caller with a root; routes' readOrFail took roots, now takes the snapshot so it can apply the root's tops
differs: resolveServable/refusal gained an optional top parameter (default ALLOWED_TOP) to apply allowedTop per root; snapshot and close-measures fall back to defaults on a config error, context-pack/deferred-backfill/workspace exit 2 on it
open: none
safe: none
