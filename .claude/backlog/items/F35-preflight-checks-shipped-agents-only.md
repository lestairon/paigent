---
id: F35
title: "Preflight checks only the framework's own agents"
kind: step
status: closed
order: 46
spec: docs/research-plan.md
plan: docs/superpowers/plans/2026-12-06-preflight-checks-shipped-agents-only.md
branch: step/F35-preflight-checks-shipped-agents-only
commit: 3ce2c93
---
## Evidence
- 2026-12-06 — found by an install trial of this framework on a clone of MIA (a project with its own agents): `.claude/tools/preflight.mjs` lists every `.md` in `.claude/agents` (line 47), so a project's own agents fail the configuration gate (7 of MIA's own agents did). Same file as F25-D1 (preflight requires guarded-scope.md), which the plan must take or leave. Matters for F27, where a stranger installs this into a project that already has agents
- 2026-12-06 — 2026-12-06 — built on step/F35-preflight-checks-shipped-agents-only, 74e4b6b..50b893a; measures: 7 agents, actions/turn reviewer 2.15, implementer 3.15, planner 2.7, 0 re-writes, attempts 2, orchestrator 3 wait-only of 28 turns; [progress.md](.superpowers/sdd/2026-12-06-preflight-checks-shipped-agents-only/progress.md)
- 2026-12-06 — merged to main as 9f742f1 (no push); status closed
- 2026-12-07 — commit remapped 9f742f1 → 3ce2c93: 9f742f1 is not in this repository (history rewritten after it was recorded); 3ce2c93 is the merge with the same subject

## Decisions
- 2026-12-06 — owner — asked for this fix after a study comparing MIA's pipeline with this one (an install trial on a clone of MIA); the study's other ideas were not taken
- 2026-12-06 — ruling — no backlog item opened inside F35 for the missing-path false positives (brace-glob shim path, .claude/framework.lock.json in the source repo) or the guarded-scope requirement (F25-D1); the step reports them to the owner; why: the item's Done when names agents only, and opening items is the owner's call; cost if wrong: a follow-up item opens a step later; the gate keeps printing false positives meanwhile

## Scope
Done when: an installed preflight checks only the agents the framework ships (named by `.claude/framework.json` or the install lock), so a project's own agents in `.claude/agents` are not checked and cannot fail it; this repo's own run still checks the shipped agents; a test installs into a temp project that has an extra agent and shows preflight passes and still fails on a missing shipped one.

## Deferred
- F35-D1 — preflight-installed.test.mjs creates a temp directory and never removes it
  - from: `.superpowers/sdd/2026-12-06-preflight-checks-shipped-agents-only/branch-review.md`:34
  - touches: `.claude/tools/tests/preflight-installed.test.mjs`
  - state: 2026-12-06 — open
  - left by: 2026-12-06 — F36 — preflight-installed.test.mjs temp cleanup is not edited here; meets only by sharing `.claude/tools/tests/`
  - left by: 2026-12-07 — F40 — preflight-installed.test.mjs temp cleanup, unrelated
  - left by: 2026-12-07 — F41 — preflight-installed.test.mjs temp cleanup, unrelated
  - left by: 2026-12-07 — F43 — preflight-installed.test.mjs temp cleanup, not edited; meets only by sharing `.claude/tools/tests/`
  - left by: 2026-12-08 — F44 — preflight-installed.test.mjs temp cleanup, not edited; meets only by sharing `.claude/tools/tests/`
