### Task 2: Ledger tests read fixtures, not real ledgers
**Files:**
- Create: `.claude/tools/tests/fixtures/ledger-measures/2026-11-23-backlog-view/progress.md`, `.claude/tools/tests/fixtures/ledger-measures/2026-11-23-k3-shock-rerun/progress.md`, and under `.claude/tools/tests/fixtures/ledger-rebuild/` the files the kept tests need (the S39 plan text named in `s39/plan-path`, and the S39 real progress.md if the line-position test is kept)
- Modify: `.claude/tools/tests/ledger-rebuild-real.test.mjs`, `.claude/tools/tests/ledger-measures.test.mjs`
- Test: `.claude/tools/tests/ledger-rebuild-real.test.mjs`, `.claude/tools/tests/ledger-measures.test.mjs`

**Interfaces:**
- Consumes: agent-world ledgers at `framework-extraction-point`
- Produces: none

- [ ] **Step 1: ledger-measures: copy the two 2026-11-23 progress.md files to fixtures; read them from there; expected totals unchanged.**
- [ ] **Step 2: ledger-rebuild-real: fixture the S39 plan and real progress.md so the three S39 tests run from `fixtures/ledger-rebuild/`; the scratch root copies this repo's `.claude/backlog` as before. Drop "real pre-S40 ledgers are refused unchanged" and "the real ledgers are not touched" with reason comments (they guard agent-world's own ledgers, which this repo does not hold), unless fixturing the two pre-S40 ledgers is a straight copy, in which case fixture the first and drop only the second.**
- [ ] **Step 3: both files pass on their own. Run Task 2's full check from Global Constraints; it exits 0.**
- [ ] **Step 4: Commit: "F2: ledger tests read fixtures, not agent-world ledgers"**

