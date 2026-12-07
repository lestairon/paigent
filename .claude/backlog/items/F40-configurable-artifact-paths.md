---
id: F40
title: "Configurable artifact paths, today's names as default"
kind: step
status: planned
parent: F37
order: 83
spec: docs/studies/2026-12-07-harness-portability/study.md
depends: [F39]
---
## Evidence
- 2026-12-07 — proposed by the harness-portability study; [study.md](docs/studies/2026-12-07-harness-portability/study.md)

## Decisions
- 2026-12-07 — owner — owner: "Yes" — keep docs/superpowers/ and .superpowers/sdd/ as the default (study question 3)

## Scope
Done when: one project file sets the plans, specs and ledger directories, defaulting to `docs/superpowers/plans`, `docs/superpowers/specs` and `.superpowers/sdd`; every reader (core, tools, hooks, preflight, install's printed lines) uses it; this repo gets no new check or preflight findings; a toy run with other paths passes. No existing file moves (F5).
