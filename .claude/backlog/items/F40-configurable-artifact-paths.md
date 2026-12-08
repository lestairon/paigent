---
id: F40
title: "Configurable artifact paths, today's names as default"
kind: step
status: closed
parent: F37
order: 83
spec: docs/studies/2026-12-07-harness-portability/study.md
depends: [F39]
plan: docs/superpowers/plans/2026-12-07-configurable-artifact-paths.md
branch: step/F40-configurable-artifact-paths
commit: c7a581a
---
## Evidence
- 2026-12-07 — proposed by the harness-portability study; [study.md](docs/studies/2026-12-07-harness-portability/study.md)
- 2026-12-07 — measures: 18 agents, actions/turn implementer 4.35, reviewer 2.2, 0 re-writes, attempts 8, orchestrator 14 wait-only of 43 turns; commits 90703cf..d2b8c8c on step/F40-configurable-artifact-paths; owner overrode premise 1.2 to run it; [progress.md](.superpowers/sdd/2026-12-07-configurable-artifact-paths/progress.md)
- 2026-12-07 — merged to main as c7a581a (no push); status closed

## Decisions
- 2026-12-07 — owner — owner: "Yes" — keep docs/superpowers/ and .superpowers/sdd/ as the default (study question 3)
- 2026-12-07 — owner — "Just do what I said" (2026-12-07) — owner overrides premise 1.2 (unclosed steps above F40, no parallel:) and orders /step F40 to run

## Scope
Done when: one project file sets the plans, specs and ledger directories, defaulting to `docs/superpowers/plans`, `docs/superpowers/specs` and `.superpowers/sdd`; every reader (core, tools, hooks, preflight, install's printed lines) uses it; this repo gets no new check or preflight findings; a toy run with other paths passes. No existing file moves (F5).

## Deferred
- F40-D1 — close-measures.mjs has the artifactPathsOr constant between import blocks and duplicates snapshot.mjs pathsOf
  - from: `.superpowers/sdd/2026-12-07-configurable-artifact-paths/branch-review.md`
  - touches: `.claude/tools/close-measures.mjs`, `.claude/tools/backlog-view/snapshot.mjs`
  - state: 2026-12-07 — open
  - left by: 2026-12-07 — F43 — close-measures/snapshot duplication, unrelated; meets only by sharing `.claude/tools/`
- F40-D2 — backlog-view snapshot build() has a local resolveServable that shadows the imported function (imported as resolveAny)
  - from: `.superpowers/sdd/2026-12-07-configurable-artifact-paths/branch-review.md`
  - touches: `.claude/tools/backlog-view/snapshot.mjs`
  - state: 2026-12-07 — open
- F40-D3 — guard-write-scope.sh deny messages show the raw @plans/@ledger tokens, not the directories they resolved to
  - from: `.superpowers/sdd/2026-12-07-configurable-artifact-paths/branch-review.md`
  - touches: `.claude/hooks/guard-write-scope.sh`
  - state: 2026-12-07 — open
- F40-D4 — guard-write-scope.sh keeps its own copy of the default paths for the fallback, which can drift from artifact-paths.mjs
  - from: `.superpowers/sdd/2026-12-07-configurable-artifact-paths/branch-review.md`
  - touches: `.claude/hooks/guard-write-scope.sh`, `.claude/core/lib/artifact-paths.mjs`
  - state: 2026-12-07 — open
