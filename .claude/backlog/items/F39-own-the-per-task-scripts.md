---
id: F39
title: "Own the per-task scripts"
kind: step
status: planned
parent: F37
order: 82
spec: docs/studies/2026-12-07-harness-portability/study.md
---
## Evidence
- 2026-12-07 — proposed by the harness-portability study; [study.md](docs/studies/2026-12-07-harness-portability/study.md)

## Decisions
- 2026-12-07 — owner — owner: "Yes, with TS, I will slowly port the app to TS" — reimplement the scripts rather than vendor them, in TypeScript (study question 2)

## Scope
Done when: /step runs an item to merge with the superpowers plugin absent. The workspace, task-brief and review-package scripts are reimplemented in TypeScript that Node runs directly (type stripping, no npm, no build step), with tests; the workspace writes `plan-path` and never overwrites a project's `.gitignore`; the prompt templates are the project's own; allowed-tools has no plugin-cache entries; the planner's "REQUIRED SUB-SKILL" line is gone; README and quickstart no longer list the plugin.

The existing `docs/superpowers/` and `.superpowers/sdd/` paths stay as they are (F40).
