# SDD ledger — plan: docs/superpowers/plans/2026-12-06-preflight-checks-shipped-agents-only.md

Branch `step/F35-preflight-checks-shipped-agents-only`, worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F35-preflight-checks-shipped-agents-only` (created 2026-12-06T23:33:59Z; plan written 2026-12-06).

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| plan | planner | opus | 65451 | 87 s |
| plan fix | planner | opus | 32142 | 19 s |

## Pre-flight scan
| scope | what was checked | finding |
|---|---|---|
| CLAUDE.md, framework.lock.json, guarded-scope.md | configuration gate: 7 missing-path findings on this repo | false positives (brace-glob shim path, lock absent in the source repo, optional guarded-scope.md = F25-D1); nothing the step runs reads those paths, so the step went on |
