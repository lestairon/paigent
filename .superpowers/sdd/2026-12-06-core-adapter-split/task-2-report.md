# Task 2 report

Commit c3808e4 "F23: core tests in .claude/core/tests/, pass alone; isolation test".

- Step 1: .claude/core/tests/core-isolation.test.mjs walks .claude/core (skips tests/fixtures), checks `from '…'`, `import '…'`/`import(` and `new URL('…', import.meta.url)`. Planted .claude/core/tests/zz-plant.mjs importing '../../tools/lib/install.mjs': test failed naming "zz-plant.mjs: ../../tools/lib/install.mjs"; plant removed, test passes.
- Step 2: 28 tests git mv'd; '../../core/lib/' -> '../lib/'. ledger-blocks keeps the view-ledger half; ledger-measures.test.mjs gains the ledger-measures half. Plan miss: review-passes imported PASS_BLOCK from adapter test reviewer-pass-lines-text.test.mjs; that one case ("reviewer.md's block names exactly PASS_KEYS") moved into reviewer-pass-lines-text.test.mjs, importing PASS_KEYS from ../../core/lib/review-passes.mjs. fixtures/ledgers: ledger-e2e.test.mjs (tools) still reads it, so copied per Context.
- Step 3: cp -r .claude/core to /tmp/tmp.Bb0KnOt5ru/.claude/core; `node --test '/tmp/tmp.Bb0KnOt5ru/.claude/core/tests/*.test.mjs'` -> 367 tests, 367 pass, 0 fail.
- Step 4: CLAUDE.md Tests line names both globs; Layout line added.
- Step 5: full check (task-2-check-1.log) EXIT=0: core 367/367, tools 1544/1544, total 1911. Task 1's 1913 counted reviewer-pass-lines-text.test.mjs's 4 tests twice (review-passes imported the file, so its tests ran inside that file too; at 47644de the 28 moved files alone report 371). 1913 - 4 + isolation + split = 1911. Plan's count formula did not foresee the duplicate.

## Summary
did: 28 core tests git-mv'd to .claude/core/tests/ with ../lib/ imports; core-isolation.test.mjs fails on any relative import or new URL leaving .claude/core (planted import shown failing); core glob passes alone from a temp copy (367/367); CLAUDE.md names both globs and the core/adapter layout
found: review-passes.test.mjs imported PASS_BLOCK from adapter test reviewer-pass-lines-text.test.mjs (reads agents/reviewer.md); ledger-e2e.test.mjs (tools) also reads fixtures/ledgers; the plan's Context listed neither
differs: moved the PASS_KEYS-vs-reviewer.md case into reviewer-pass-lines-text.test.mjs; fixtures/ledgers copied, not moved, since ledger-e2e still uses it
open: none
safe: no pinned values changed; full check EXIT=0, 367 core + 1544 tools = 1911 = Task 1's 1913 + 2 (isolation, split case) - 4 (reviewer-pass-lines-text's 4 tests no longer run twice via review-passes' import)
