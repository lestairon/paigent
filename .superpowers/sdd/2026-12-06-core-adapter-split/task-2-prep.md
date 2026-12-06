as of 47644de
- core tests still in .claude/tools/tests/, importing '../../core/lib/<name>.mjs' — move needs '../lib/<name>.mjs'
- ledger-blocks.test.mjs last test — .claude/tools/tests/ledger-blocks.test.mjs:126 — loops ['../../core/lib/view-ledger', '../lib/ledger-measures']
- planner-checks-text.test.mjs — .claude/tools/tests/planner-checks-text.test.mjs:7 — reads new URL('../../core/lib/' + name); stays in tools (adapter text)
- fixtures/ledgers — .claude/tools/tests/fixtures/ledgers/ — not moved yet
- framework.json — .claude/framework.json — include has "core/", exclude has "core/tests/"
