---
id: F43
title: "OpenCode adapter"
kind: step
status: closed
parent: F37
order: 86
spec: docs/studies/2026-12-07-harness-portability/study.md
depends: [F40, F41, F42]
plan: docs/superpowers/plans/2026-12-07-opencode-adapter.md
branch: step/F43-opencode-adapter
commit: 3b667d6
---
## Evidence
- 2026-12-07 — proposed by the harness-portability study; [study.md](docs/studies/2026-12-07-harness-portability/study.md)
- 2026-12-07 — 2026-12-08 — commits d93a6f8..25f94fe; measures: 15 agents, actions/turn planner 3.74, reviewer 2.56, implementer 3.26, 0 re-writes, attempts 6, orchestrator 12 wait-only of 45 turns; [progress.md](.superpowers/sdd/2026-12-07-opencode-adapter/progress.md)
- 2026-12-07 — merged to main as 3b667d6 (no push); status closed

## Decisions
- 2026-12-07 — owner — 2026-12-07 — owner — "Just run F43": queue-order stop (F28, F8, F29 still planned) overridden
- 2026-12-07 — ruling — Done-when clause "a fresh session completes the quickstart on OpenCode with the friction logged" moves to F38 (same wording, depends on F43); F43 merges on the mechanical clauses and ships docs/opencode-trial.md as the log template; why: no agent here can run a paid live OpenCode session, and nothing shows OpenCode is installed; F38 already judges a fresh-session quickstart on a non-Claude harness; cost if wrong: an adapter defect is found at F38 instead of before this merge and fixed in a follow-up step

## Scope
Done when: install emits OpenCode agents (one per model tier, with path-limited write permissions), a /step command and a session-digest and read-log plugin; a fresh session completes the quickstart on OpenCode with the friction logged; README "Try it" names OpenCode.

## Deferred
- F43-D1 — plugin header comment names ctx.location.directory first, but the code tries ctx.directory, then ctx.location?.directory, then ctx.worktree
  - from: `.superpowers/sdd/2026-12-07-opencode-adapter/branch-review.md`:39
  - touches: `.claude/adapters/opencode/plugins/pipeline.js`
  - state: 2026-12-07 — open
- F43-D2 — quickstart 2b shows --model opus=<provider/model> as a runnable command; pasted into a shell the < is a redirection
  - from: `.superpowers/sdd/2026-12-07-opencode-adapter/branch-review.md`:40
  - touches: `docs/quickstart.md`
  - state: 2026-12-07 — open
- F43-D3 — on a generator error install lets git's own "does not exist" stderr through beside the path it names
  - from: `.superpowers/sdd/2026-12-07-opencode-adapter/branch-review.md`:41
  - touches: `.claude/tools/lib/install.mjs`
  - state: 2026-12-07 — open
- F43-D4 — install edge cases: sync --model replaces the saved models map instead of merging; install.mjs:63 repeats a condition; a role a later installer drops is left behind by sync (the old files come from the running generator); init --model without --harness still writes models into the lock
  - from: `.superpowers/sdd/2026-12-07-opencode-adapter/branch-review.md`:42
  - touches: `.claude/tools/install.mjs`, `.claude/tools/lib/install.mjs`
  - state: 2026-12-07 — open
- F43-D5 — the /step command table never says to take the --since time with a shell call such as date +%s%3N, since OpenCode has no script to run Date.now() in; its spawn-wait row also omits the --grace wait
  - from: `.superpowers/sdd/2026-12-07-opencode-adapter/task-2-review.md`
  - touches: `.claude/adapters/opencode/commands/step.md`
  - state: 2026-12-07 — open
