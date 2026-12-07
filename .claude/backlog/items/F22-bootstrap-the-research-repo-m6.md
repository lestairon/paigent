---
id: F22
title: "Bootstrap the research repo (M6)"
kind: step
status: closed
parent: F21
order: 6
spec: docs/research-plan.md
depends: [F3, F4]
plan: docs/superpowers/plans/2026-12-06-bootstrap-research-repo.md
branch: step/F22-bootstrap-the-research-repo-m6
commit: 3e69a20
---
## Evidence
- 2026-12-06 — from M6 in [docs/research-plan.md](docs/research-plan.md); imported by F7
- 2026-12-06 — 2026-12-06 — built: research repo (local, no remote) c223103..98d4454 on its default branch, tracks C and E imported as R1 to R30; measures: 7 agents, actions/turn reviewer 7.71, planner 2.53, implementer 11.08, 0 re-writes, attempts 2, orchestrator 4 wait-only of 20 turns; [progress.md](.superpowers/sdd/2026-12-06-bootstrap-research-repo/progress.md)
- 2026-12-06 — merged to main as eeb6a57 (no push); status closed
- 2026-12-07 — commit remapped eeb6a57 → 3e69a20: eeb6a57 is not in this repository (history rewritten after it was recorded); 3e69a20 is the merge with the same subject

## Decisions
- 2026-12-06 — ruling — scope outside the checkout: created a new local git repo at /home/lestairon/projects/research and committed there, no --force, no remote, no push; why: spends no money and deletes nothing (new directory); the implementer was told to stop if the path existed; cost if wrong: one local directory to remove
- 2026-12-06 — ruling — install source is the main checkout (init --source /home/lestairon/projects/agent-pipeline --ref main), not this worktree; why: a worktree source would write a lock naming a path deleted after merge, breaking sync; cost if wrong: re-run init with the right source
- 2026-12-06 — ruling — hooks are not wired in the research repo: no .claude/settings.json is created; why: done-when does not ask for it; wiring is A5 (F13), the trial on that repo, which logs each adaptation; cost if wrong: one later small edit
- 2026-12-06 — ruling — cross-repo depends in the imported items are written repo:id (A6=F14, A1=F9, B3=F25), not the import prompt's repo:key; why: the checker resolves repo:id (spec line 32 says so) and would fail a key as xref-unknown, so --check could never be clean; cost if wrong: rewrite three depends lines
- 2026-12-06 — ruling — items are hand-written files, then backlog-check.mjs in write mode renders the index; criterion C11 (R14) is top level at order 21 and named by R1 with tests: [R14]; why: backlog-write has no create op; only a step may name a parent (carried from F7); cost if wrong: re-create one item file
- 2026-12-06 — ruling — Track E umbrella (R15) has order 10 and Track C umbrella (R1) order 20, against the prompt's track order; ids still follow the document; why: C6 and C10 depend on E items, and /step refuses a dependency lower in the queue; cost if wrong: swapping two order values
- 2026-12-06 — ruling — C10 is one item (R13) depending on all six E projects; E rows keep "Study plan check, step N" verbatim; why: splitting into six posts is the owner's call later; the study plan doc is in neither repo; cost if wrong: splitting R13 into six items later

## Scope
Done when: `init` runs, tracks C and E are imported with the prompt above, and `--check` is clean

Tracks C and E are imported into the research repo with the spec's import prompt.
