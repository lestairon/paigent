---
id: F43
title: "OpenCode adapter"
kind: step
status: in-progress
parent: F37
order: 86
spec: docs/studies/2026-12-07-harness-portability/study.md
depends: [F40, F41, F42]
plan: docs/superpowers/plans/2026-12-07-opencode-adapter.md
branch: step/F43-opencode-adapter
---
## Evidence
- 2026-12-07 — proposed by the harness-portability study; [study.md](docs/studies/2026-12-07-harness-portability/study.md)

## Decisions
- 2026-12-07 — owner — 2026-12-07 — owner — "Just run F43": queue-order stop (F28, F8, F29 still planned) overridden
- 2026-12-07 — ruling — Done-when clause "a fresh session completes the quickstart on OpenCode with the friction logged" moves to F38 (same wording, depends on F43); F43 merges on the mechanical clauses and ships docs/opencode-trial.md as the log template; why: no agent here can run a paid live OpenCode session, and nothing shows OpenCode is installed; F38 already judges a fresh-session quickstart on a non-Claude harness; cost if wrong: an adapter defect is found at F38 instead of before this merge and fixed in a follow-up step

## Scope
Done when: install emits OpenCode agents (one per model tier, with path-limited write permissions), a /step command and a session-digest and read-log plugin; a fresh session completes the quickstart on OpenCode with the friction logged; README "Try it" names OpenCode.
