---
id: F42
title: "Harness adapter contract"
kind: step
status: in-progress
parent: F37
order: 85
spec: docs/studies/2026-12-07-harness-portability/study.md
depends: [F15, F39]
plan: docs/superpowers/plans/2026-12-07-harness-adapter-contract.md
branch: step/F42-harness-adapter-contract
---
## Evidence
- 2026-12-07 — proposed by the harness-portability study; [study.md](docs/studies/2026-12-07-harness-portability/study.md)

## Decisions
- 2026-12-07 — owner — owner: "Just run F42" — run F42 although F15 (a dependency) is not closed and rows above it in the queue are open; the step plans against main as it is

## Scope
Done when: `docs/harness-contract.md` lists what a harness must provide (spawn with model and tool limits, per-agent write limits, session digest, read log, code search, shell, prompt style); the REPL/`tools.<name>`/`$`/Poll paragraph in the agent prompts becomes a per-harness fragment; a test checks the shared prompt text names no harness tool syntax; the README's "What is specific to Claude Code" section becomes "Harnesses" and states which measures read Claude Code transcripts.
