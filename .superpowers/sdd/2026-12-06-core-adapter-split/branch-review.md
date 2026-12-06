# Branch review F23 core/adapter split

Task summaries: task 1 found (four outside importers) resolved in commit for task 1; open (s50-check) deferred, pre-existing on main and outside the plan's check. Task 2 found lines resolved in task 2 commit (test case moved, fixtures copied). No stale code import of .claude/tools/lib/<core lib> remains in *.mjs/*.sh/*.json (only string data in tests and study scripts). framework.json includes core/, excludes core/tests/. Hooks and settings untouched; shims keep caller paths. Owner ruling on agent-world:S92 recorded in the item Decisions and the plan.

## Findings
- minor: .claude/tools/lib deferred-backfill (tested at .claude/tools/tests/deferred-backfill.test.mjs:137) still expands a bare `lib/backlog-rules.mjs` to `.claude/tools/lib/backlog-rules.mjs`, a path that no longer exists; later touches records would cite stale paths — check: soft
- minor: item F23 ## Decisions line repeats its prefix ("2026-12-06 — owner — 2026-12-06 — owner —") — check: soft

pinned_values_unplanned: none
full check: EXIT=0
amend: none
range: 7d33e8e..c3808e4
verdict: approved
fault: —
why: full check EXIT=0, core set and shims as planned, no remaining core importer outside core; two minor findings only

## Summary
did: core (3 CLIs + 29 libs) moved to .claude/core/ with git mv behind one-line CLI shims; 28 core tests in .claude/core/tests/ pass alone; core-isolation test; framework.json ships core/ and excludes core/tests/; CLAUDE.md names both globs and the layout
found: Context missed four non-.claude importers (scripts/study-refs.mjs, model-routing study scripts), an adapter-test import and the ledger-e2e fixture consumer, all fixed in-branch; deferred-backfill still expands a bare lib/<name>.mjs to .claude/tools/lib/, which no longer holds core libs
differs: four non-.claude importers repointed; PASS_KEYS case moved to reviewer-pass-lines-text; fixtures/ledgers copied, not moved
open: s50-check.test.mjs (docs/studies, outside the full check) fails on a missing plan file, same on main; shims and old caller paths stay until F24 or after S92 (plan ruling); deferred-backfill lib path expansion
safe: no pinned values changed; no economy or saboteur scope; full check EXIT=0
