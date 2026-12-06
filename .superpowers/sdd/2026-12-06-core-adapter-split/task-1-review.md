# Task 1 review: move the core to .claude/core/ behind shims

Checked: the full check run here (1913 pass, 0 fail); the three core CLIs are byte-identical to their old versions (git diff empty); the 29 libs are pure renames (0-line diffs); the shims are one import plus a comment; framework.json includes core/ and excludes core/tests/. No code import of a moved lib still uses the old path. The remaining `.claude/tools/lib/<core>` strings are test data and fixtures, not imports.

Concerns raised by the implementer:
- Four imports outside .claude/ were repointed (scripts/study-refs.mjs and three study scripts). These are needed: they import moved libs by path and would break otherwise. The plan's Context left them out. That is a small gap in the plan, not a fault in the work.
- s50-check.test.mjs is under docs/studies/, outside the full check's glob. So "fails on main too" and "1913/1913 EXIT=0" can both be true. Not verified on main here.

Findings
- minor: plan Context missed four importers outside .claude/ (scripts/study-refs.mjs, docs/studies/2026-11-28-model-routing/scripts/{build,cases,s50-check}.mjs); the implementer repointed them correctly — check: soft

Note check: every line of task-2-prep.md matches 47644de (ledger-blocks.test.mjs:126 loop confirmed).

full check: EXIT=0
amend: none
range: 5d62119..47644de
verdict: approved
fault: —
why: pure git-mv move with byte-identical CLIs and working shims; full check 1913/1913 EXIT=0

## Summary
did: 32 core files git-mv'd to .claude/core/ (3 CLIs + 29 libs); old CLI paths are one-line import shims; 15 adapter files, tests, framework.json (core/ in, core/tests/ out) and session-digest test (copies .claude/core) repointed
found: scripts/study-refs.mjs and three docs/studies/2026-11-28-model-routing/scripts files import core libs by path; the plan's Context did not list them
differs: repointed those four non-.claude imports (study-refs-cli tests failed otherwise); ledger-blocks test's ledger-measures half only repointed, not moved (Task 2 splits it)
open: s50-check.test.mjs (docs/studies, outside the full check glob) fails on a missing plan file, reported same on main
safe: no pinned values changed; no moved file content changed; full check 1913/1913 pass same as baseline
