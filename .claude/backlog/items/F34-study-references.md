---
id: F34
title: "Studies cite agent-world items as agent-world:S<n> (M7)"
kind: step
status: closed
order: 45
spec: docs/research-plan.md
tests: [F5]
plan: docs/superpowers/plans/2026-12-06-study-references.md
branch: step/F34-study-references
commit: e1a85c0
---
## Evidence
- 2026-12-06 — owner asked for the studies' bare S references to be rewritten so F5 can be met; sized 2026-12-06: docs/studies has 6568 bare S references in 102 of 129 text files, 84 distinct ids, 81 of them items in agent-world and S95, S96, S99 not
- 2026-12-06 — 2026-12-06 — built: 4 tasks, branch step/F34-study-references (1d5bd9a..f38d819); docs/studies now cites agent-world items as agent-world:S<n> (2363 insertions in 60 .md files, 0 differences with the prefix stripped); scan evidence `.superpowers/sdd/2026-12-06-study-references/study-refs-scan.txt` (exit 0, no token classed reference, 74 ids checked against agent-world); F5 not marked met, the owner decides; measures: 19 agents, actions/turn planner 8.56, reviewer 12.38, implementer 12.54, 0 re-writes, attempts 7, orchestrator 3 wait-only of 54 turns; [progress.md](.superpowers/sdd/2026-12-06-study-references/progress.md)
- 2026-12-06 — merged to main as de08be1 (no push); status closed
- 2026-12-07 — commit remapped de08be1 → e1a85c0: de08be1 is not in this repository (history rewritten after it was recorded); e1a85c0 is the merge with the same subject

## Decisions
- 2026-12-06 — ruling — a token is a path only when its word has a file extension after it or a "/" before it, and link text is a reference (targets stay bare); the plan's "-<lowercase>" slug rule is dropped; why: the slug rule hid four real citations (S18-style, S15-sized, S25-sized, [S52] link text); the review of Task 3 found them; cost if wrong: a file name with a "-word" suffix and no extension or slash would now be prefixed; the scan lists every path token, so one is caught by reading its 7 entries
- 2026-12-06 — ruling — docs/studies/2026-11-24-logic-layer-plans/study.md:181 (a blockquote the study author wrote) is prefixed agent-world:S18 by hand; the quote class is 31 tokens, all owner prompts in session-ideas/study.md; why: the line is a question to the owner written by the study, not an owner prompt; its bare S18 is an agent-world citation hidden by the quote class; cost if wrong: one study line differs from a pure classifier run; the scan reports it as prefixed, so a re-run keeps it
- 2026-12-06 — ruling — the CLI takes --leave <file> (default scripts/study-refs-leave.json) and the leave file holds three entries (S1 at returns-and-orchestrator.md:94; S1 and S10 at session-ideas/study.md:575), not two; why: fixture trees in tests must not fail on the real tree's leave keys, and the ruling names three tokens; cost if wrong: a leave key that no longer matches is a dead entry and fails the scan, so a stale entry is noticed

## Scope
Done when: every reference to an agent-world item in docs/studies is written agent-world:S<n>, no id is invented or changed, nothing else in a study changes, and the F5 studies clause can be shown by one scan. Pipeline text in .claude/, test fixtures and ledgers keep their bare ids.

## Deferred
- F34-D1 — scripts/study-refs.mjs: --leave or --root as the last argument with no value is silently ignored and a dry-run runs (exit 0); no usage error
  - from: `.superpowers/sdd/2026-12-06-study-references/branch-review.md`
  - touches: `scripts/study-refs.mjs`
  - state: 2026-12-06 — open
  - left by: 2026-12-06 — F36 — study-refs argument parsing, unrelated
- F34-D2 — dead variable pre in .claude/tools/tests/study-refs.test.mjs:134
  - from: `.superpowers/sdd/2026-12-06-study-references/branch-review.md`
  - touches: `.claude/tools/tests/study-refs.test.mjs`
  - state: 2026-12-06 — open
  - left by: 2026-12-06 — F23 — a dead variable in `.claude/tools/tests/study-refs.test.mjs`, which this step does not edit; it meets only by sharing the tests directory
  - left by: 2026-12-06 — F24 — a dead variable in study-refs.test.mjs; it meets only by sharing `.claude/tools/tests/`
  - left by: 2026-12-06 — F25 — a dead variable in study-refs.test.mjs; this step only adds a new file in `.claude/tools/tests/`
  - left by: 2026-12-06 — F26 — a dead variable in study-refs.test.mjs; this step only adds a new test file in `.claude/tools/tests/`
  - left by: 2026-12-06 — F35 — a dead variable in study-refs.test.mjs, which this step does not edit; it meets only by sharing `.claude/tools/tests/`
  - left by: 2026-12-06 — F36 — study-refs.test.mjs is not edited here; meets only by sharing `.claude/tools/tests/`
  - left by: 2026-12-07 — F40 — study-refs.test.mjs is not edited; meets only by sharing `.claude/tools/tests/`
  - left by: 2026-12-07 — F41 — study-refs.test.mjs is not edited; meets only by sharing `.claude/tools/tests/`
  - left by: 2026-12-07 — F43 — a dead variable in study-refs.test.mjs, not edited; meets only by sharing `.claude/tools/tests/`
  - left by: 2026-12-08 — F44 — a dead variable in study-refs.test.mjs, not edited; meets only by sharing `.claude/tools/tests/`
