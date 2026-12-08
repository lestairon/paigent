---
id: F7
title: "Import tracks A, B and D into this repo's backlog"
kind: step
status: closed
order: 40
spec: docs/research-plan.md
plan: docs/superpowers/plans/2026-12-06-import-tracks-abd.md
branch: step/F7-import-tracks-abd
commit: 5b050f4
---
## Evidence
- 2026-12-06 — owner asked for tracks A, B and D of the research plan to be imported as a /step; tracks C and E belong to the research repo and are not imported
- 2026-12-06 — built on step/F7-import-tracks-abd, 97e46e4..2163f11; measures: 7 agents, actions/turn reviewer 6.56, implementer 6.92, planner 2.62, 0 re-writes, attempts 2, orchestrator 0 wait-only of 15 turns; [progress.md](.superpowers/sdd/2026-12-06-import-tracks-abd/progress.md)
- 2026-12-06 — merged to main as 2fca312 (no push); status closed
- 2026-12-07 — commit remapped 2fca312 → 5b050f4: 2fca312 is not in this repository (history rewritten after it was recorded); 5b050f4 is the merge with the same subject

## Decisions
- 2026-12-06 — owner — M2=F2, M3=F3, M5=F4 and M7=F5 map to the existing items; M1 (agent-world:S91) and M4 (agent-world:S92) get no item here; only M6 is new from the M rows; tracks C and E are not imported
- 2026-12-06 — ruling — items are created as hand-written files, then backlog-check rewrites the index; the import prompt's "through backlog-write.mjs" cannot be followed literally; why: backlog-write has no op that creates an item; the step skill writes new child items by hand; cost if wrong: low: records only, the files are the same if a create op appears later
- 2026-12-06 — ruling — criteria have no parent: A1, B5 and D4 are top-level criteria ordered right after their track umbrella, named by the umbrella with tests: [<id>]; children keep order = row position; why: backlog-rules says only a step may name a parent; cost if wrong: renumbering orders, records only
- 2026-12-06 — ruling — top-level orders: Track B umbrella 50 (B5 = 51), Track A 60 (A1 = 61), Track D 70 (D4 = 71), after F1=10, F5=20, F6=30, F7=40; why: /step refuses an item while any step above it in the queue is open, and A5 (F13) depends on M6 (F22); with A above B the queue and that depends contradicted each other; it also matches the next steps (M6, then B1); cost if wrong: swapping order values on a few items; orders are cheap to change
- 2026-12-06 — ruling — B6 (F28) is a top-level step at order 52 with no parent, not a child of F21; why: it depends on the criterion B5 (F27, order 51); as child 50.13 it would sit above F27, a depends pointing downward, and a criterion cannot be a child; cost if wrong: re-parenting one item
- 2026-12-06 — ruling — every local depends id of a new item sits above its dependent in the queue or is closed; cross-repo ids are exempt; F1 stays the closed umbrella of M2, M3, M5 and the new Track B umbrella F21 holds M6 and B1..B6; why: a closed umbrella cannot take a new child without contradicting its close; checked for all 26 items by the planner and re-run by two reviewers; cost if wrong: one order value changes
- 2026-12-06 — ruling — B1 depends on M4 as depends: [agent-world:S92]; no research:R reference is written anywhere, and B6's wait on C1 and D3's readers from E15 are Scope prose; why: S92 exists in agent-world (planned); the research repo does not exist yet and its ids are unassigned, so research: references would warn now and fail once it exists without those ids; cost if wrong: the Scope prose is turned into depends once research exists

## Scope
Done when: tracks A, B and D of docs/research-plan.md are items in this backlog (one umbrella per track, one child per row, prefix F), the M rows of track B map to the items that already exist (M2=F2, M3=F3, M5=F4, M7=F5) instead of new ones, `backlog-check --check` exits 0, and the key-to-id map is reported.

## Deferred
- F7-D1 — the intro of docs/research-plan-keys.md lists the top-level criteria as B5 and D4 and omits A1 (F9); the A1 row itself is correct
  - from: `.superpowers/sdd/2026-12-06-import-tracks-abd/branch-review.md`
  - touches: `docs/research-plan-keys.md`
  - state: 2026-12-06 — open
  - left by: 2026-12-06 — F22 — it fixes agent-pipeline's docs/research-plan-keys.md intro; this step writes only in the research repo
  - left by: 2026-12-06 — F25 — the intro of docs/research-plan-keys.md omitting A1 is a research-doc fix; this step only adds `docs/quickstart.md` beside it
  - left by: 2026-12-06 — F36 — research-plan-keys.md intro; meets only by sharing `docs/`
  - left by: 2026-12-07 — F40 — research-plan-keys.md intro; meets only by sharing `docs/`
  - left by: 2026-12-07 — F41 — research-plan-keys.md intro; meets only by sharing `docs/`
  - left by: 2026-12-07 — F43 — research-plan-keys.md intro; meets only by sharing `docs/`
