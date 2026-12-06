# SDD ledger — plan: docs/superpowers/plans/2026-12-06-bootstrap-research-repo.md

Branch `step/F22-bootstrap-the-research-repo-m6`, worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F22-bootstrap-the-research-repo-m6` (created 2026-12-06T09:34:42Z; plan written 2026-12-06).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|

## Pre-flight scan
| scope | what was checked | finding |
|---|---|---|
| .claude/rules/prompts.md | missing-path | agent-world rule (prompt caps); cannot touch F22, named and gone on (CLAUDE.md) |
| .claude/rules/pure-crates.md | missing-path | agent-world rule (pure Rust crates); cannot touch F22, named and gone on (CLAUDE.md) |
| .claude/framework.lock.json | missing-path | written only into install targets; this repo is the source; F22 creates the research repo as a target outside this checkout |
