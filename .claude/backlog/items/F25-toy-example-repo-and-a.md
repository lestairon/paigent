---
id: F25
title: "Toy example repo and a 5-minute quickstart"
kind: step
status: in-progress
parent: F21
order: 10
spec: docs/research-plan.md
depends: [F24]
plan: docs/superpowers/plans/2026-12-06-toy-example-quickstart.md
branch: step/F25-toy-example-repo-and-a
---
## Evidence
- 2026-12-06 — from B3 in [docs/research-plan.md](docs/research-plan.md); imported by F7

## Decisions
- 2026-12-06 — ruling — quickstart lives in docs/quickstart.md now; F26 (README) links or embeds it and does not rewrite its commands; why: F26 depends on F25 and the README is F26's work, but F25's Done when needs a text to check; cost if wrong: F26 moves the text into README.md and repoints the test's path (one constant)
- 2026-12-06 — ruling — the quickstart is checked by (a) toy-example.test.mjs running its one sh block command by command in a temp copy, and (b) one live /step run at close-out in a fresh session given only docs/quickstart.md; why: the /step half needs a live Claude Code session and cannot run in node --test; the test keeps doc and commands from drifting; cost if wrong: the live run finds a gap and the step fixes the doc or the toy before close
- 2026-12-06 — ruling — the toy is a seed directory (examples/toy/) inside this repo, not a separate repo; why: local only, no remote; a nested .git cannot be committed; cost if wrong: B6 publishing moves it to its own repo

## Scope
Done when: A small sample project where one item goes from planned to merged using the README alone
