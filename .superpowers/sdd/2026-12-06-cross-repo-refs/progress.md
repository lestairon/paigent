# SDD ledger — plan: docs/superpowers/plans/2026-12-06-cross-repo-refs.md

Branch `step/F4-cross-repo-refs`, worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F4-cross-repo-refs` (created 2026-12-06T07:11:50Z; plan written 2026-12-06).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| plan | planner | opus | 76836 | 153 s |

## Pre-flight scan
| scope | what was checked | finding |
|---|---|---|
| .claude/rules/prompts.md | missing-path | agent-world rule (prompt caps); cannot touch F4, named and gone on (CLAUDE.md) |
| .claude/rules/pure-crates.md | missing-path | agent-world rule (pure Rust crates); cannot touch F4, named and gone on (CLAUDE.md) |
| .claude/framework.lock.json | missing-path | written only into install targets; this repo is the source and only install.mjs reads the path; F4 changes the backlog checker |
