---
id: F23
title: "Split the core from the Claude Code adapter"
kind: step
status: planned
parent: F21
order: 8
spec: docs/research-plan.md
depends: [agent-world:S92]
---
## Evidence
- 2026-12-06 — from B1 in [docs/research-plan.md](docs/research-plan.md); imported by F7

## Decisions

## Scope
Done when: The core (unit schema, backlog checker and writer, validators) and the adapter (hooks, agent definitions, the /step skill) sit in separate folders, and the core's tests pass alone
