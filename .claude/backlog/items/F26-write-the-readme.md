---
id: F26
title: "Write the README"
kind: step
status: closed
parent: F21
order: 11
spec: docs/research-plan.md
depends: [F25]
plan: docs/superpowers/plans/2026-12-06-write-the-readme.md
branch: step/F26-write-the-readme
commit: 7ca0aad
---
## Evidence
- 2026-12-06 — from B4 in [docs/research-plan.md](docs/research-plan.md); imported by F7
- 2026-12-06 — 2026-12-06 — built: commits 350f4d7..87d8410 on step/F26-write-the-readme, tasks 1 and 2 approved first pass, branch review approved; measures: 7 agents, actions/turn planner 2.3, reviewer 2.84, implementer 3, 0 re-writes, attempts 2, orchestrator 4 wait-only of 39 turns; [progress.md](.superpowers/sdd/2026-12-06-write-the-readme/progress.md)
- 2026-12-06 — merged to main as 0e3a114 (no push); status closed
- 2026-12-07 — commit remapped 0e3a114 → 7ca0aad: 0e3a114 is not in this repository (history rewritten after it was recorded); 7ca0aad is the merge with the same subject

## Decisions
- 2026-12-06 — owner — 2026-12-06 — owner approved the planner's draft of the seven principles for the README (plan Owner decisions); licence still open
- 2026-12-06 — owner — 2026-12-06 — owner decided the licence is MIT (GPLv3 and Apache-2.0 weighed, not chosen: copy-in install makes GPL a barrier)
- 2026-12-06 — ruling — the README links docs/quickstart.md and examples/toy/ and copies none of the quickstart's commands; why: toy-example.test.mjs checks the quickstart's shell block; a second copy would drift unchecked; cost if wrong: the README sends a reader one click away for the commands; a rewrite if the owner wants them inline
- 2026-12-06 — ruling — README.md stays out of .claude/framework.json; readme.test.mjs applies the shipped-generic deny pattern to it; why: installs copy only .claude/, so the README is not a shipped file, but it must still name no project-specific term; cost if wrong: a later install of the README would need the manifest entry and the shipped-generic test to cover it

## Scope
Done when: The thesis, the seven principles, what is specific to Claude Code, the known limits, and a licence. The licence is your decision (MIT or Apache-2.0)
