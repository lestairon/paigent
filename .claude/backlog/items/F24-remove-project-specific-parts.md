---
id: F24
title: "Remove project-specific parts"
kind: step
status: closed
parent: F21
order: 9
spec: docs/research-plan.md
depends: [F23]
plan: docs/superpowers/plans/2026-12-06-remove-project-specific-parts.md
branch: step/F24-remove-project-specific-parts
commit: 9df9278
---
## Evidence
- 2026-12-06 — from B2 in [docs/research-plan.md](docs/research-plan.md); imported by F7
- 2026-12-06 — measures: 13 agents, actions/turn reviewer 4.79, implementer 4.98, planner 5.75, 0 re-writes, attempts 5, orchestrator 9 wait-only of 43 turns; [progress.md](.superpowers/sdd/2026-12-06-remove-project-specific-parts/progress.md)
- 2026-12-06 — merged to main as 546e724 (no push); status closed
- 2026-12-07 — commit remapped 546e724 → 9df9278: 546e724 is not in this repository (history rewritten after it was recorded); 9df9278 is the merge with the same subject

## Decisions
- 2026-12-06 — owner — guarded scope confirmed (option A): the saboteur and the one-lane rule stay, triggered by .claude/rules/guarded-scope.md paths; R1 [owner] is reworded from economy to guarded scope, not removed
- 2026-12-06 — ruling — F24 planned whole, no split; why: gate removal and wording pass share SKILL.md, the agents and step-lanes-text.test.mjs; F25 needs all of it; cost if wrong: a later split costs a re-plan
- 2026-12-06 — ruling — "core" in B2 means the shipped set in .claude/framework.json; why: .claude/core/ is already clean; the agents, skill, spec-rules and hooks carry the agent-world text; cost if wrong: a narrower reading leaves project text in what F25 ships
- 2026-12-06 — ruling — run marker (run-marker.mjs) stays; why: generic "a long run is live" signal with no Rust or economy rule; cost if wrong: a later step removes it
- 2026-12-06 — ruling — check-record applies to every plan full check, not only cargo ones; why: removes the cargo condition; the record is keyed on the tree; cost if wrong: reviewers re-run fewer checks on small plans; a wrong record still fails verify
- 2026-12-06 — ruling — planner full-check paragraph drops cargo, pure-crates and the module check; lanes keep per-worktree build dirs and the memory measurement without cargo wording; why: cargo is agent-world specific; cost if wrong: lane wording needs a later touch-up

## Scope
Done when: No Rust or economy-ledger rules remain in the core. A secrets scan of the history is clean

## Deferred
- F24-D1 — the unit pane world-code fact always reads 0: safeOf takes worldPrefixes but no caller (backlog-view/routes.mjs) passes it; take the prefixes from guarded scope
  - from: `.superpowers/sdd/2026-12-06-remove-project-specific-parts/branch-review.md`
  - touches: `.claude/tools/lib/unit-pane.mjs`, `.claude/tools/backlog-view/routes.mjs`
  - state: 2026-12-06 — open
  - left by: 2026-12-06 — F35 — the unit-pane world-prefix wiring is backlog-view work; this step meets it only by sharing `.claude/tools/lib/`
  - left by: 2026-12-06 — F36 — unit-pane backlog-view work, unrelated to install output
  - left by: 2026-12-07 — F40 — unit-pane world prefixes, unrelated; routes.mjs changes only its ledger root
  - left by: 2026-12-07 — F43 — unit-pane world prefixes are backlog-view work; meets only by sharing `.claude/tools/lib/`
- F24-D2 — shipped-generic.test.mjs imports relative and never uses it
  - from: `.superpowers/sdd/2026-12-06-remove-project-specific-parts/task-4-review.md`
  - touches: `.claude/tools/tests/shipped-generic.test.mjs`
  - state: 2026-12-06 — open
  - left by: 2026-12-06 — F25 — an unused import in shipped-generic.test.mjs; this step only adds a new file in `.claude/tools/tests/`
  - left by: 2026-12-06 — F26 — an unused import in shipped-generic.test.mjs; this step only adds a new test file in `.claude/tools/tests/`
  - left by: 2026-12-06 — F35 — an unused import in shipped-generic.test.mjs, which this step does not edit; it meets only by sharing `.claude/tools/tests/`
  - left by: 2026-12-06 — F36 — shipped-generic.test.mjs is not edited here; meets only by sharing `.claude/tools/tests/`
  - left by: 2026-12-07 — F40 — shipped-generic.test.mjs is not edited; meets only by sharing `.claude/tools/tests/`
  - left by: 2026-12-07 — F41 — shipped-generic.test.mjs is not edited; meets only by sharing `.claude/tools/tests/`
  - left by: 2026-12-07 — F43 — shipped-generic.test.mjs is not edited; meets only by sharing `.claude/tools/tests/`
  - left by: 2026-12-08 — F44 — shipped-generic.test.mjs is not edited; meets only by sharing `.claude/tools/tests/`
