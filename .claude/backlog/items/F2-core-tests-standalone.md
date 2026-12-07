---
id: F2
title: "The core tests pass without agent-world data (M2)"
kind: step
status: closed
parent: F1
order: 1
spec: docs/research-plan.md
plan: docs/superpowers/plans/2026-12-06-core-tests-standalone.md
branch: step/F2-core-tests-standalone
commit: f6198a0
---
## Evidence
- 2026-12-06 — from track M of the research plan (agent-world: docs/research-plan.md); at extraction 1780 of 1830 tests passed. The 50 failures read agent-world data: fff-gate-proposal (39, a ledger proposal), ledger-rebuild-real (5), ledger-measures, rules-compat, rule-scope, rules-text, step-close-measures-text
- 2026-12-06 — 2026-12-06 — measures: 14 agents, actions/turn implementer 9.67, reviewer 3.33, planner 2.93, 0 re-writes, attempts 6, orchestrator 13 wait-only of 46 turns; commits c6cb9e1..f34ebb0 (plan, T1 e6914e6, T2 5a68142, T3 22c0cef, T4 b9addf8, branch fix f34ebb0); unrestricted suite EXIT=0 x3, 1848 pass; [progress.md](.superpowers/sdd/2026-12-06-core-tests-standalone/progress.md)
- 2026-12-06 — merged to main as 9138aa3 (no push); status closed
- 2026-12-07 — commit remapped 9138aa3 → f6198a0: 9138aa3 is not in this repository (history rewritten after it was recorded); f6198a0 is the merge with the same subject

## Decisions
- 2026-12-06 — ruling — plan rev 2: each task gets a full check that can exit 0 (whole suite minus files a later task owns, list empty at T4); T4 refreshes the pane goldens for backlog-view-unit; why: the hard check makes any full_check but EXIT=0 a changes_requested, and the whole-suite check cannot go green before T4; backlog-view-unit also fails in agent-world because SUMMARY_ROW=true while the goldens predate it; cost if wrong: low: test-only edits; if the golden refresh hides a real pane regression a later step finds it, and T4 stops on any changed line outside the summary block

## Scope
Done when: `node --test '.claude/tools/tests/*.test.mjs'` passes here, with each test that read agent-world data given a fixture or dropped with a reason.
