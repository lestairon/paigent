---
id: F3
title: "Install command: init and sync a pinned version (M3)"
kind: step
status: closed
parent: F1
order: 2
spec: docs/research-plan.md
plan: docs/superpowers/plans/2026-12-06-install-command.md
branch: step/F3-install-command
commit: 9d49180
---
## Evidence
- 2026-12-06 — from track M of the research plan (agent-world: docs/research-plan.md)
- 2026-12-06 — 2026-12-06 — built on step/F3-install-command, 6efdf3f..ca09b2a; measures: 9 agents, actions/turn reviewer 3, planner 3, implementer 2.94, 0 re-writes, attempts 3, orchestrator 9 wait-only of 29 turns; [progress.md](.superpowers/sdd/2026-12-06-install-command/progress.md)
- 2026-12-06 — merged to main as 47ca04d (no push); status closed
- 2026-12-07 — commit remapped 47ca04d → 9d49180: 47ca04d is not in this repository (history rewritten after it was recorded); 9d49180 is the merge with the same subject

## Decisions
- 2026-12-06 — ruling — the pin is a git ref of the framework repo resolved to a full commit id and written in the target lock; source is a local path; why: no remote and no package registry exist yet; cost if wrong: a later package format replaces the source field; lock shape stays
- 2026-12-06 — ruling — .claude/settings.json is not installed (project data); init prints the hook lines the framework needs; why: the item says the project's own hooks stay untouched; cost if wrong: a later step merges settings
- 2026-12-06 — ruling — init refuses with exit 1 on a target file at a framework path that differs from the pin, unless --force; sync overwrites files in the old lock and refuses an unlisted file at a new framework path; why: never overwrite project files silently; cost if wrong: a later step relaxes the conflict rule
- 2026-12-06 — ruling — T2 amended after T1's summary: the lock file list comes from frameworkFiles, not plan.writes; why: T1 plans no write for already-identical files, so plan.writes would under-list the lock; cost if wrong: a later sync could miss deleting a framework file

## Scope
Done when: an `init` and a `sync` command install a pinned framework version into a repo's .claude/, and leave the project's data (backlog, plans, ledgers) and the project's own hooks and rules untouched. Depends on F2.

## Deferred
- F3-D1 — sync deletes any file the old lock lists that the new version lacks, so a hand-edited lock naming a non-protected .claude/ project file (e.g. .claude/hooks/my-hook.sh) gets it deleted
  - from: `.superpowers/sdd/2026-12-06-install-command/branch-review.md`
  - touches: `.claude/tools/install.mjs`, `.claude/tools/lib/install.mjs`
  - state: 2026-12-06 — taken by F6
  - left by: 2026-12-06 — F4 — install sync deletion rule; this step touches only the backlog checker, not install.mjs
- F3-D2 — the installer follows symlinks in the target: a project .claude/tools that is a symlink makes init or sync write outside .claude/
  - from: `.superpowers/sdd/2026-12-06-install-command/branch-review.md`
  - touches: `.claude/tools/install.mjs`, `.claude/tools/lib/install.mjs`
  - state: 2026-12-06 — taken by F6
  - left by: 2026-12-06 — F4 — installer symlink handling; this step touches only the backlog checker, not install.mjs
