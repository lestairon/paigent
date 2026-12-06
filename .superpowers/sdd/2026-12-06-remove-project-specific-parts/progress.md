# SDD ledger — plan: docs/superpowers/plans/2026-12-06-remove-project-specific-parts.md

Branch `step/F24-remove-project-specific-parts`, worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F24-remove-project-specific-parts` (created 2026-12-06T14:12:56Z; plan written 2026-12-06).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| plan | planner | opus | 92239 | 273 s |
| T1 | implementer | opus | 39926 | 41 s |
| T1 review | reviewer | opus | 43772 | 26 s |

Task 1: complete (commits 30aebba..35662f0, review approved: task-1-review.md)

## Pre-flight scan
| scope | what was checked | finding |
|---|---|---|
| .claude/rules/prompts.md | missing-path | agent-world rule (prompt caps); the clauses citing it are removed by T2; named and gone on (CLAUDE.md) |
| .claude/rules/pure-crates.md | missing-path | agent-world rule (pure Rust crates); the clauses citing it are removed by T2; named and gone on (CLAUDE.md) |
| .claude/framework.lock.json | missing-path | absent by design: install writes it into target projects |
| CLAUDE.md brace path | missing-path | false positive: the three .claude/tools shims exist |
| .claude/skills/step/SKILL.md:575,604 | missing-path | F23 moved deferred-match and deferred-rules to .claude/core/lib; example text only, cannot block; T2 corrects the citations |

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | — |  | deletions and settings.json match the task; full check passed 1389/1389 (task-1-review.md) |
