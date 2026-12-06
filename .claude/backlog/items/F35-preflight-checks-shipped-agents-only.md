---
id: F35
title: "Preflight checks only the framework's own agents"
kind: step
status: in-progress
order: 46
spec: docs/research-plan.md
plan: docs/superpowers/plans/2026-12-06-preflight-checks-shipped-agents-only.md
branch: step/F35-preflight-checks-shipped-agents-only
---
## Evidence
- 2026-12-06 — found by an install trial of this framework on a clone of MIA (a project with its own agents): `.claude/tools/preflight.mjs` lists every `.md` in `.claude/agents` (line 47), so a project's own agents fail the configuration gate (7 of MIA's own agents did). Same file as F25-D1 (preflight requires guarded-scope.md), which the plan must take or leave. Matters for F27, where a stranger installs this into a project that already has agents

## Decisions
- 2026-12-06 — owner — asked for this fix after a study comparing MIA's pipeline with this one (an install trial on a clone of MIA); the study's other ideas were not taken
- 2026-12-06 — ruling — no backlog item opened inside F35 for the missing-path false positives (brace-glob shim path, .claude/framework.lock.json in the source repo) or the guarded-scope requirement (F25-D1); the step reports them to the owner; why: the item's Done when names agents only, and opening items is the owner's call; cost if wrong: a follow-up item opens a step later; the gate keeps printing false positives meanwhile

## Scope
Done when: an installed preflight checks only the agents the framework ships (named by `.claude/framework.json` or the install lock), so a project's own agents in `.claude/agents` are not checked and cannot fail it; this repo's own run still checks the shipped agents; a test installs into a temp project that has an extra agent and shows preflight passes and still fails on a missing shipped one.
