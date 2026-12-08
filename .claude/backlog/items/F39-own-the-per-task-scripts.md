---
id: F39
title: "Own the per-task scripts"
kind: step
status: closed
parent: F37
order: 82
spec: docs/studies/2026-12-07-harness-portability/study.md
plan: docs/superpowers/plans/2026-12-07-own-the-per-task-scripts.md
branch: step/F39-own-the-per-task-scripts
commit: 8e066c6
---
## Evidence
- 2026-12-07 — proposed by the harness-portability study; [study.md](docs/studies/2026-12-07-harness-portability/study.md)
- 2026-12-07 — 2026-12-07 — commits 2bbe172..dcc4a9e; measures: 14 agents, actions/turn planner 2, implementer 2.79, reviewer 2.67, 0 re-writes, attempts 6, orchestrator 12 wait-only of 42 turns; [progress.md](.superpowers/sdd/2026-12-07-own-the-per-task-scripts/progress.md)
- 2026-12-07 — merged to main as 8e066c6 (no push); status closed

## Decisions
- 2026-12-07 — owner — owner: "Yes, with TS, I will slowly port the app to TS" — reimplement the scripts rather than vendor them, in TypeScript (study question 2)
- 2026-12-07 — owner — 2026-12-07 — owner — "Just do F39": run F39 out of queue order; F28 and the F8 children above it are not closed and F39 has no parallel: line (premise 1.2 overridden by the owner)
- 2026-12-07 — ruling — plan full check drops preflight.mjs: it exits 1 on main itself (false missing-path on optional guarded-scope.md, install-only framework.lock.json, a brace pattern); a separate defect reported to the owner; why: no task can reach EXIT=0 with it, and the owner said to run F39; cost if wrong: a regression preflight would catch in F39 files goes unseen; the other checks still run

## Scope
Done when: /step runs an item to merge with the superpowers plugin absent. The workspace, task-brief and review-package scripts are reimplemented in TypeScript that Node runs directly (type stripping, no npm, no build step), with tests; the workspace writes `plan-path` and never overwrites a project's `.gitignore`; the prompt templates are the project's own; allowed-tools has no plugin-cache entries; the planner's "REQUIRED SUB-SKILL" line is gone; README and quickstart no longer list the plugin.

The existing `docs/superpowers/` and `.superpowers/sdd/` paths stay as they are (F40).

## Deferred
- F39-D1 — Step 2 red runs were skipped in T1, T2, T3 and T5 (tests written with the code)
  - from: `.superpowers/sdd/2026-12-07-own-the-per-task-scripts/branch-review.md`
  - touches: `.claude/tools/sdd/workspace.ts`, `.claude/tools/sdd/task-brief.ts`, `.claude/tools/sdd/review-package.ts`
  - state: 2026-12-07 — open
  - left by: 2026-12-07 — F40 — a history finding about red runs in F39; nothing to build
- F39-D2 — preflight.mjs exits 1 on main: false missing-path on optional guarded-scope.md, install-only framework.lock.json and a brace pattern in CLAUDE.md
  - from: `.superpowers/sdd/2026-12-07-own-the-per-task-scripts/task-1-report.md`
  - touches: `.claude/tools/preflight.mjs`
  - state: 2026-12-07 — open
  - left by: 2026-12-07 — F40 — preflight's false findings on main are a separate defect; Task 5 adds none
  - left by: 2026-12-07 — F41 — preflight's false findings on main are a separate defect
  - left by: 2026-12-07 — F43 — preflight's false findings on main are a separate defect; this step edits install.mjs beside it and adds none
  - left by: 2026-12-08 — F44 — preflight's false findings on main are cited by F45 (Task 1) and fixed there, not here
