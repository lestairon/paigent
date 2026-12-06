---
id: F4
title: "Cross-repo references (M5)"
kind: step
status: in-progress
parent: F1
order: 3
spec: docs/research-plan.md
plan: docs/superpowers/plans/2026-12-06-cross-repo-refs.md
branch: step/F4-cross-repo-refs
---
## Evidence
- 2026-12-06 — from track M of the research plan (agent-world: docs/research-plan.md); per-repo prefixes already work: the checker accepts F ids unchanged (checked 2026-12-06)

## Decisions

## Scope
Done when: the checker accepts `repo:id` in dependencies and evidence, resolves it when the sibling repo is checked out, and reports it as unchecked otherwise. Depends on F2.
