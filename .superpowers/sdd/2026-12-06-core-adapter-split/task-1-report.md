# Task 1 report

Commit 47644de. Baseline full check (no core glob): 1913 pass. After: 1913 pass, EXIT=0 (task-1-check-1.log, record task-1-check-1.json). backlog-check --summary output identical; validate-plan on the plan: exit 0, empty output, same as before.

Repointing was done mechanically for '../lib/<core>.mjs' (tests, backlog-view), './lib/<core>.mjs' (tools root) and './<core>.mjs' (tools/lib). Dynamic reads fixed by hand: ledger-blocks.test.mjs (both paths), planner-checks-text.test.mjs (all modules core).

Isolation test with planted import is not part of Task 1 (no core/tests yet).

## Summary
did: 32 core files git-mv'd to .claude/core/ (3 CLIs + 29 libs); old CLI paths are one-line import shims; 15 adapter files, tests, framework.json (core/ in, core/tests/ out) and session-digest test (copies .claude/core) repointed
found: scripts/study-refs.mjs and three docs/studies/2026-11-28-model-routing/scripts files import core libs by path; the plan's Context did not list them
differs: repointed those four non-.claude imports (study-refs-cli tests failed otherwise); ledger-blocks test's ledger-measures half only repointed, not moved (Task 2 splits it)
open: s50-check.test.mjs fails on a missing plan file, same on main before this step
safe: no pinned values changed; no moved file content changed; full check 1913/1913 pass same as baseline
