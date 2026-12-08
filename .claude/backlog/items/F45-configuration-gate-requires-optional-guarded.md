---
id: F45
title: "Configuration gate requires the optional guarded scope"
kind: step
status: planned
order: 88
spec: docs/research-plan.md
---
## Evidence
- 2026-12-08 — moved out of the README by F44: the configuration gate (`preflight.mjs`, rule-file and missing-path checks in `lib/preflight-rules.mjs`) refuses a project without `.claude/rules/guarded-scope.md` (with a non-empty paths list) and the plans, specs and `.claude/tools/tests` directories, though CLAUDE.md calls guarded scope optional; recorded as F25-D1 and F39-D2 (preflight also exits 1 on main for install-only `.claude/framework.lock.json` and a brace pattern in CLAUDE.md)

## Decisions

## Scope
Done when: the configuration gate passes a project that has no .claude/rules/guarded-scope.md (guarded scope then none) and does not require directories the project has not configured; preflight.mjs exits 0 on main; F25-D1 and F39-D2 are taken.
Not in scope: what guarded scope does when the file is present.
