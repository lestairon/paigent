---
id: F23
title: "Split the core from the Claude Code adapter"
kind: step
status: in-progress
parent: F21
order: 8
spec: docs/research-plan.md
depends: [agent-world:S92]
plan: docs/superpowers/plans/2026-12-06-core-adapter-split.md
branch: step/F23-core-adapter-split
---
## Evidence
- 2026-12-06 — from B1 in [docs/research-plan.md](docs/research-plan.md); imported by F7

## Decisions
- 2026-12-06 — owner — 2026-12-06 — owner — proceed with F23 although its dependency agent-world:S92 is still planned; the dependency becomes a note in the plan, not a gate

## Scope
Done when: The core (unit schema, backlog checker and writer, validators) and the adapter (hooks, agent definitions, the /step skill) sit in separate folders, and the core's tests pass alone
