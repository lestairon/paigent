---
id: F4
title: "Cross-repo references (M5)"
kind: step
status: closed
parent: F1
order: 3
spec: docs/research-plan.md
plan: docs/superpowers/plans/2026-12-06-cross-repo-refs.md
branch: step/F4-cross-repo-refs
commit: d4afd04
---
## Evidence
- 2026-12-06 — from track M of the research plan (agent-world: docs/research-plan.md); per-repo prefixes already work: the checker accepts F ids unchanged (checked 2026-12-06)
- 2026-12-06 — built on step/F4-cross-repo-refs, 30ddbe5..58f893e; measures: 8 agents, actions/turn reviewer 2.71, planner 3.43, implementer 3.45, 0 re-writes, attempts 3, orchestrator 1 wait-only of 27 turns; [progress.md](.superpowers/sdd/2026-12-06-cross-repo-refs/progress.md)
- 2026-12-06 — merged to main as c0a72f6 (no push); status closed
- 2026-12-07 — commit remapped c0a72f6 → d4afd04: c0a72f6 is not in this repository (history rewritten after it was recorded); d4afd04 is the merge with the same subject

## Decisions
- 2026-12-06 — ruling — dependencies are recorded as a frontmatter inline list `depends: [F2, agent-world:S90]`; the prose "Depends on F2." in `## Scope` is not parsed; why: no tool reads dependencies today, a list key reuses the `tests` parsing, and prose parsing would be fragile; cost if wrong: a later step migrates the field name; items carry few dependencies
- 2026-12-06 — ruling — a sibling repo `<repo>` is the directory `<dirname(main checkout)>/<repo>` (through `mainCheckoutOf`, so it works from a worktree), checked out when its `.claude/backlog/items/` exists; a repo equal to this checkout's own directory name is local; why: the repos sit side by side under one projects directory, and from a worktree `dirname(root)` is `.worktrees/`; cost if wrong: a later step adds a configured path map; the fact interface stays
- 2026-12-06 — ruling — absent sibling is the warning `xref-unchecked` (exit 0); present sibling without the id is the error `xref-unknown`; a local `depends` id with no item is the error `unknown-dependency`; why: the spec says unresolved references are reported as unchecked, not trusted; a present sibling that contradicts the reference is a real contradiction; cost if wrong: a level changes in one table

## Scope
Done when: the checker accepts `repo:id` in dependencies and evidence, resolves it when the sibling repo is checked out, and reports it as unchecked otherwise. Depends on F2.

## Deferred
- F4-D1 — a repo:id naming this repo itself gives `unknown-dependency` in `depends` but `xref-unknown` in evidence when the id does not exist, which can confuse a reader
  - from: `.superpowers/sdd/2026-12-06-cross-repo-refs/branch-review.md`
  - touches: `.claude/tools/lib/backlog-rules.mjs`, `.claude/tools/lib/backlog-xref.mjs`
  - state: 2026-12-06 — taken by F6
