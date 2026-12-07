---
id: F41
title: "Graph-optional /step"
kind: step
status: in-progress
parent: F37
order: 84
spec: docs/studies/2026-12-07-harness-portability/study.md
plan: docs/superpowers/plans/2026-12-07-graph-optional-step.md
branch: step/F41-graph-optional-step
---
## Evidence
- 2026-12-07 — proposed by the harness-portability study; [study.md](docs/studies/2026-12-07-harness-portability/study.md)

## Decisions
- 2026-12-07 — owner — owner: "let's leave it as optional, but encouraging it" — codebase-memory optional, recommended (study question 6)
- 2026-12-07 — owner — "Just run F41" (2026-12-07) — owner overrides premise 1.2 (unclosed steps above F41, no parallel:) and orders /step F41 to run

## Scope
Done when: with no codebase-memory index, /step warns and recommends indexing, then proceeds; the planner and reviewer fall back to text search; the ledger records that the graph was absent; the README lists codebase-memory as recommended, not required.
