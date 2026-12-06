# Task 2 review

Reviewed 47644de..c3808e4 against Task 2 and the Review Focus.

- Full check rerun by the reviewer (no cargo, no record reuse): 367 core + 1544 tools pass, EXIT=0.
- Alone: copied only .claude/core/ into a temp dir and ran its test glob: 367/367 pass.
- core-isolation.test.mjs walks .claude/core (skipping tests/fixtures), checks from/import/dynamic import/new URL specifiers; sound.
- Moving the PASS_KEYS-vs-reviewer.md case to the adapter test is right: that case reads agents/reviewer.md, an adapter file, so it cannot live in core.
- Copying fixtures/ledgers is right: ledger-e2e.test.mjs:7 in tools still reads ./fixtures/ledgers/.
- Count 1911 vs 1915: the double-run explanation is consistent with the import removed; accepted.

critical: none
important: none
minor:
- Fixture duplication (three ledger files in both trees) may drift; a later step could make ledger-e2e read the core copy — check: soft
pinned_values_unplanned: none

full check: EXIT=0
amend: none
range: 47644de..c3808e4
verdict: approved
fault: —
why: core tests pass alone and in full check EXIT=0; both departures are forced by adapter dependencies the Context missed

## Summary
did: 28 core tests git-mv'd to .claude/core/tests/ with ../lib/ imports; core-isolation.test.mjs fails on any relative import or new URL leaving .claude/core (planted import shown failing); core glob passes alone from a temp copy (367/367); CLAUDE.md names both globs and the core/adapter layout
found: review-passes.test.mjs imported PASS_BLOCK from adapter test reviewer-pass-lines-text.test.mjs (reads agents/reviewer.md); ledger-e2e.test.mjs (tools) also reads fixtures/ledgers; the plan's Context listed neither
differs: moved the PASS_KEYS-vs-reviewer.md case into reviewer-pass-lines-text.test.mjs; fixtures/ledgers copied, not moved, since ledger-e2e still uses it
open: none
safe: no pinned values changed; full check EXIT=0, 367 core + 1544 tools = 1911 = Task 1's 1913 + 2 (isolation, split case) - 4 (reviewer-pass-lines-text's 4 tests no longer run twice via review-passes' import)
