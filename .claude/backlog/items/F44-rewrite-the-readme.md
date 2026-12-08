---
id: F44
title: "Rewrite the README as one composed document"
kind: step
status: closed
order: 87
spec: docs/research-plan.md
depends: [F43]
plan: docs/superpowers/plans/2026-12-08-rewrite-the-readme.md
branch: step/F44-rewrite-the-readme
commit: 0069a1d
---
## Evidence
- 2026-12-08 — owner feedback after F43: the README reads as a patched file (OpenCode appended to Try it, Harnesses and Known limits; "Tied to Claude Code" contradicts "Supported harnesses: Claude Code, OpenCode"), and internal development state does not belong on a reader's first page
- 2026-12-08 — 2026-12-08 — commits 0073df7..203977d; measures: 8 agents, actions/turn reviewer 3.09, implementer 2.43, planner 4.33, 0 re-writes, attempts 3, orchestrator 10 wait-only of 34 turns; [progress.md](.superpowers/sdd/2026-12-08-rewrite-the-readme/progress.md)
- 2026-12-08 — merged to main as 0069a1d (no push); status closed

## Decisions
- 2026-12-08 — owner — 2026-12-08 — owner — "Just do F44": runs ahead of the queue (F28, F8 children, F29 children still open); plan one step, no split

## Scope
Done when: README.md reads as one composed document written for a user, with Claude Code and OpenCode described in the same shape under one install block; the limits it lists are only those that affect a user (needs Claude Code or OpenCode, Node 22.18 or later, MCP server optional, no measured benefit claimed, OpenCode live run pending); internal development state (local only, main as pinned release, the guarded-scope gate gap, paths.json auto-load detail) leaves the README, the gate gap as its own backlog item and the rest in docs/ or dropped; readme.test.mjs and harness-contract-text.test.mjs still pass, edited only where a pinned string moved with its text.
Not in scope: changing what the pipeline or installer does; the F38 live quickstart run.
