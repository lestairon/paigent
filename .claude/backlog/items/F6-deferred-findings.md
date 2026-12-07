---
id: F6
title: "Deferred findings from F3 and F4"
kind: step
status: closed
order: 30
spec: docs/research-plan.md
plan: docs/superpowers/plans/2026-12-06-deferred-findings.md
branch: step/F6-deferred-findings
commit: 0cd01ed
---
## Evidence
- 2026-12-06 — owner asked for the deferred items of the whole project to be done: F3-D1, F3-D2 (installer) and F4-D1 (checker wording), the three open records on F3 and F4
- 2026-12-06 — built on step/F6-deferred-findings, f3b3aff..bd0f731; measures: 8 agents, actions/turn implementer 3.83, reviewer 2.86, planner 2.67, 0 re-writes, attempts 3, orchestrator 1 wait-only of 21 turns; [progress.md](.superpowers/sdd/2026-12-06-deferred-findings/progress.md)
- 2026-12-06 — merged to main as 5e186ae (no push); status closed
- 2026-12-07 — commit remapped 5e186ae → 0cd01ed: 5e186ae is not in this repository (history rewritten after it was recorded); 0cd01ed is the merge with the same subject

## Decisions
- 2026-12-06 — ruling — F3-D1: sync deletes or overwrites a path only when it is in the old lock's `files` AND in `frameworkFiles(source, oldLock.commit)`; a lock entry the old commit did not ship is ignored; why: the lock is hand-editable and the commit is not; this keeps the delete rule while a forged entry cannot reach a project file; cost if wrong: a file the old commit shipped and the project later edited is still deleted when the framework drops it, as today
- 2026-12-06 — ruling — F3-D2: before any write or delete, every path component from `<target>/.claude` down to the file (and the lock path) is lstat-checked; a symlink makes the CLI print it and exit 1 with nothing written, even with `--force`; the target directory itself may be a symlink; why: a symlink inside `.claude/` is the case that writes outside it; refusing is simpler and safer than resolving; cost if wrong: a project that symlinks `.claude/tools` on purpose must unlink it to install
- 2026-12-06 — ruling — F4-D1: the finding follows the form written, never the place: a `repo:id` naming this repo and no item is `xref-unknown` in `depends` and in evidence alike; a bare id naming no item stays `unknown-dependency`; this repo's own id in `depends` stays `self-dependency`; why: one rule for the same text, so a reader is not confused; cost if wrong: one rule name changes in one branch

## Scope
Done when: F3-D1, F3-D2 and F4-D1 are each fixed or closed with a reason, and each record's state names this step.
