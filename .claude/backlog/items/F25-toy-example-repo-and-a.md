---
id: F25
title: "Toy example repo and a 5-minute quickstart"
kind: step
status: closed
parent: F21
order: 10
spec: docs/research-plan.md
depends: [F24]
plan: docs/superpowers/plans/2026-12-06-toy-example-quickstart.md
branch: step/F25-toy-example-repo-and-a
commit: b7c0c4d
---
## Evidence
- 2026-12-06 — from B3 in [docs/research-plan.md](docs/research-plan.md); imported by F7
- 2026-12-06 — 2026-12-06 — built at 96ab320..0a58af6; measures: 11 agents, actions/turn implementer 2.82, reviewer 3.14, planner 4.25, 0 re-writes, attempts 4, orchestrator 8 wait-only of 42 turns; [progress.md](.superpowers/sdd/2026-12-06-toy-example-quickstart/progress.md)
- 2026-12-06 — 2026-12-06 — live run: a fresh Claude Code session in a fresh copy of examples/toy, made by docs/quickstart.md alone, took T1 from planned to merged on its main (tests pass, backlog-check clean); friction: `node --test tests/` fails on Node 24 and the smoke test hid it (fixed), only the trust-folder prompt appears at open (doc corrected); F27 repeats it with an outsider
- 2026-12-06 — merged to main as ff00616 (no push); status closed
- 2026-12-07 — commit remapped ff00616 → b7c0c4d: ff00616 is not in this repository (history rewritten after it was recorded); b7c0c4d is the merge with the same subject

## Decisions
- 2026-12-06 — ruling — quickstart lives in docs/quickstart.md now; F26 (README) links or embeds it and does not rewrite its commands; why: F26 depends on F25 and the README is F26's work, but F25's Done when needs a text to check; cost if wrong: F26 moves the text into README.md and repoints the test's path (one constant)
- 2026-12-06 — ruling — the quickstart is checked by (a) toy-example.test.mjs running its one sh block command by command in a temp copy, and (b) one live /step run at close-out in a fresh session given only docs/quickstart.md; why: the /step half needs a live Claude Code session and cannot run in node --test; the test keeps doc and commands from drifting; cost if wrong: the live run finds a gap and the step fixes the doc or the toy before close
- 2026-12-06 — ruling — the toy is a seed directory (examples/toy/) inside this repo, not a separate repo; why: local only, no remote; a nested .git cannot be committed; cost if wrong: B6 publishing moves it to its own repo

## Scope
Done when: A small sample project where one item goes from planned to merged using the README alone

## Deferred
- F25-D1 — installed preflight requires .claude/rules/guarded-scope.md with a non-empty paths list and the docs/superpowers/plans, docs/superpowers/specs and .claude/tools/tests dirs, though CLAUDE.md calls guarded scope optional; the toy carries them as a workaround
  - from: `.superpowers/sdd/2026-12-06-toy-example-quickstart/branch-review.md`
  - touches: `.claude/tools/preflight.mjs`, `CLAUDE.md`
  - state: 2026-12-06 — open
  - left by: 2026-12-06 — F35 — the guarded-scope.md and directory requirement is the rule-file and missing-path checks in `lib/preflight-rules.mjs`, not agent selection; the install test seeds from `examples/toy/`, which carries the workaround; proposed for a new item with the CLAUDE.md false positives
  - left by: 2026-12-06 — F36 — the preflight guarded-scope requirement is preflight-rules work; this step edits only CLAUDE.md's install paragraph
  - left by: 2026-12-07 — F40 — the guarded-scope requirement and `.claude/tools/tests` dir stay; this step only makes the plans/specs requirement follow the config
  - left by: 2026-12-07 — F41 — preflight's guarded-scope requirement is a separate defect; CLAUDE.md is not edited
  - left by: 2026-12-07 — F43 — preflight's guarded-scope requirement is preflight-rules work; CLAUDE.md is edited only in its install paragraph
  - left by: 2026-12-08 — F44 — the preflight guarded-scope requirement moves to the new item F45 (Task 1), which does the fix; this step removes it from the README only
- F25-D2 — the plan text for task 1 still names `node --test tests/`, which fails on Node 24
  - from: `.superpowers/sdd/2026-12-06-toy-example-quickstart/task-1-review.md`
  - touches: `docs/superpowers/plans/2026-12-06-toy-example-quickstart.md`
  - state: 2026-12-06 — dismissed (historical plan text; the shipped doc, toy and test use the working glob form)
