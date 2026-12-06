---
id: F2
title: "The core tests pass without agent-world data (M2)"
kind: step
status: in-progress
parent: F1
order: 1
spec: docs/research-plan.md
plan: docs/superpowers/plans/2026-12-06-core-tests-standalone.md
branch: step/F2-core-tests-standalone
---
## Evidence
- 2026-12-06 — from track M of the research plan (agent-world: docs/research-plan.md); at extraction 1780 of 1830 tests passed. The 50 failures read agent-world data: fff-gate-proposal (39, a ledger proposal), ledger-rebuild-real (5), ledger-measures, rules-compat, rule-scope, rules-text, step-close-measures-text

## Decisions

## Scope
Done when: `node --test '.claude/tools/tests/*.test.mjs'` passes here, with each test that read agent-world data given a fixture or dropped with a reason.
