# agent-pipeline

The development pipeline extracted from agent-world on 2026-12-06 (tag
framework-extraction-point there). Local only for now: no remote.

- Backlog: `.claude/backlog/`, ids prefixed F. Check: `node .claude/tools/backlog-check.mjs --check`.
- Tests: `node --test '.claude/tools/tests/*.test.mjs'`.
- Pinned self: hooks run from this main checkout, and steps change files in
  worktrees, so a change in progress never runs the pipeline it changes. Until
  F3 gives a real pinned install, `main` is the pinned release.
- Preflight reports two missing paths, rules/prompts.md and
  rules/pure-crates.md. Both are agent-world rules (prompt caps, pure
  Rust crates) that cannot touch an F step: name them and go on. Track B removes
  the clauses that cite them.
- Agent-world-specific parts (paid-run and cargo gates) came over with the
  history and are removed in track B, not here.
