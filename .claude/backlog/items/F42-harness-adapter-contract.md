---
id: F42
title: "Harness adapter contract"
kind: step
status: planned
parent: F37
order: 85
spec: docs/studies/2026-12-07-harness-portability/study.md
depends: [F15, F39]
---
## Evidence
- 2026-12-07 — proposed by the harness-portability study; [study.md](docs/studies/2026-12-07-harness-portability/study.md)

## Decisions

## Scope
Done when: `docs/harness-contract.md` lists what a harness must provide (spawn with model and tool limits, per-agent write limits, session digest, read log, code search, shell, prompt style); the REPL/`tools.<name>`/`$`/Poll paragraph in the agent prompts becomes a per-harness fragment; a test checks the shared prompt text names no harness tool syntax; the README's "What is specific to Claude Code" section becomes "Harnesses" and states which measures read Claude Code transcripts.
