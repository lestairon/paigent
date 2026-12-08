---
id: F23
title: "Split the core from the Claude Code adapter"
kind: step
status: closed
parent: F21
order: 8
spec: docs/research-plan.md
depends: [agent-world:S92]
plan: docs/superpowers/plans/2026-12-06-core-adapter-split.md
branch: step/F23-core-adapter-split
commit: 93540ff
---
## Evidence
- 2026-12-06 — from B1 in [docs/research-plan.md](docs/research-plan.md); imported by F7
- 2026-12-06 — commits 7d33e8e..c3808e4 (5d62119 plan, 47644de T1, c3808e4 T2); measures: 6 agents, actions/turn reviewer 3.93, implementer 13.74, planner 6.82, 0 re-writes, attempts 2, orchestrator 0 wait-only of 1 turns; [progress.md](.superpowers/sdd/2026-12-06-core-adapter-split/progress.md)
- 2026-12-06 — merged to main as 16567dd (no push); status closed
- 2026-12-07 — commit remapped 16567dd → 93540ff: 16567dd is not in this repository (history rewritten after it was recorded); 93540ff is the merge with the same subject

## Decisions
- 2026-12-06 — owner — proceed with F23 although its dependency agent-world:S92 is still planned; the dependency becomes a note in the plan, not a gate

## Scope
Done when: The core (unit schema, backlog checker and writer, validators) and the adapter (hooks, agent definitions, the /step skill) sit in separate folders, and the core's tests pass alone

## Deferred
- F23-D1 — deferred-backfill still expands a bare lib/<name>.mjs to .claude/tools/lib/<name>.mjs, a path where the core libs no longer live; its test expects the old path
  - from: `.superpowers/sdd/2026-12-06-core-adapter-split/branch-review.md`
  - touches: `.claude/tools/lib/deferred-backfill.mjs`, `.claude/tools/tests/deferred-backfill.test.mjs`
  - state: 2026-12-06 — open
  - left by: 2026-12-06 — F24 — the deferred-backfill path expansion is core-path cleanup, not project-specific text; it meets only by sharing `.claude/tools/lib/`
  - left by: 2026-12-06 — F25 — the deferred-backfill core-path expansion is core cleanup; this step only adds a new test file in `.claude/tools/tests/`
  - left by: 2026-12-06 — F26 — deferred-backfill core-path cleanup; this step only adds readme.test.mjs in `.claude/tools/tests/` and meets it by directory alone
  - left by: 2026-12-06 — F35 — deferred-backfill core-path cleanup; this step edits preflight files and meets it only by sharing `.claude/tools/lib/` and `.claude/tools/tests/`
  - left by: 2026-12-06 — F36 — deferred-backfill core-path cleanup; meets only by sharing `.claude/tools/tests/`
  - left by: 2026-12-07 — F40 — deferred-backfill's lib path expansion is separate; this step changes only its ledger root
  - left by: 2026-12-07 — F41 — deferred-backfill path expansion, unrelated; meets only by sharing `.claude/tools/tests/`
  - left by: 2026-12-07 — F43 — deferred-backfill core-path expansion; this step adds `lib/opencode-adapter.mjs` and meets it only by sharing `.claude/tools/lib/` and `.claude/tools/tests/`
  - left by: 2026-12-08 — F44 — deferred-backfill core-path cleanup; this step edits one assertion in graph-optional-text.test.mjs and meets it only by sharing `.claude/tools/tests/`
