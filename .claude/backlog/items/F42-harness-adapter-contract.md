---
id: F42
title: "Harness adapter contract"
kind: step
status: closed
parent: F37
order: 85
spec: docs/studies/2026-12-07-harness-portability/study.md
depends: [F15, F39]
plan: docs/superpowers/plans/2026-12-07-harness-adapter-contract.md
branch: step/F42-harness-adapter-contract
commit: 9784cc3
---
## Evidence
- 2026-12-07 — proposed by the harness-portability study; [study.md](docs/studies/2026-12-07-harness-portability/study.md)
- 2026-12-07 — 2026-12-07 — built, range 1053699..3c8bb88; measures: 8 agents, actions/turn reviewer 3.23, implementer 3.24, planner 4.19, 0 re-writes, attempts 3, orchestrator 7 wait-only of 27 turns; [progress.md](.superpowers/sdd/2026-12-07-harness-adapter-contract/progress.md)
- 2026-12-07 — merged to main as 9784cc3 (no push); status closed

## Decisions
- 2026-12-07 — owner — owner: "Just run F42" — run F42 although F15 (a dependency) is not closed and rows above it in the queue are open; the step plans against main as it is

## Scope
Done when: `docs/harness-contract.md` lists what a harness must provide (spawn with model and tool limits, per-agent write limits, session digest, read log, code search, shell, prompt style); the REPL/`tools.<name>`/`$`/Poll paragraph in the agent prompts becomes a per-harness fragment; a test checks the shared prompt text names no harness tool syntax; the README's "What is specific to Claude Code" section becomes "Harnesses" and states which measures read Claude Code transcripts.

## Deferred
- F42-D1 — docs/harness-contract.md:109 says the measures exit 1 when no transcript is found; they exit 2 when the transcript directory is absent (the usual case on another harness). Fix when F43 edits the doc.
  - from: `.superpowers/sdd/2026-12-07-harness-adapter-contract/branch-review.md`
  - touches: `docs/harness-contract.md`
  - state: 2026-12-07 — taken by F43
- F42-D2 — harness-fragment.test.mjs positive-sample test only checks the named pattern is among the hits, so a sample that also matched another pattern would pass.
  - from: `.superpowers/sdd/2026-12-07-harness-adapter-contract/branch-review.md`
  - touches: `.claude/tools/tests/harness-fragment.test.mjs`
  - state: 2026-12-07 — taken by F43
