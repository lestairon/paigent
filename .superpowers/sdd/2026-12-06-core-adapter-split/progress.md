# SDD ledger — plan: docs/superpowers/plans/2026-12-06-core-adapter-split.md

Branch `step/F23-core-adapter-split`, worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F23-core-adapter-split` (plan written 2026-12-06).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| plan | planner | opus | 105474 | 248 s |

## Pre-flight scan
| scope | what was checked | finding |
|---|---|---|
| .claude/rules/prompts.md | missing-path | agent-world rule (prompt caps); cannot touch F23, named and gone on (CLAUDE.md) |
| .claude/rules/pure-crates.md | missing-path | agent-world rule (pure Rust crates); cannot touch F23, named and gone on (CLAUDE.md) |
| .claude/framework.lock.json | missing-path | absent by design: install writes it into target projects |
