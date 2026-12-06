### Task 4: Drop the S35 item test, refresh the pane goldens, close the suite
**Files:**
- Modify: `.claude/tools/tests/step-close-measures-text.test.mjs`, `.claude/tools/tests/fixtures/pane-text/server-S7.txt`, `.claude/tools/tests/fixtures/pane-text/server-S7-T1.txt`, `.claude/tools/tests/fixtures/pane-text/server-S9-P1.txt` (only those whose bytes change)
- Test: `.claude/tools/tests/step-close-measures-text.test.mjs`, `.claude/tools/tests/backlog-view-unit.test.mjs`

**Interfaces:**
- Consumes: Tasks 1 to 3
- Produces: a passing full suite

- [ ] **Step 1: Drop "S35 Scope has exactly one Change under test line" and the S35 read, with a reason comment (it pins an agent-world backlog item); the SKILL.md tests stay.**
- [ ] **Step 2: backlog-view-unit '--pane golden': run `PANE_TEXT_WRITE=1 node --test .claude/tools/tests/backlog-view-unit.test.mjs`, then `git diff` the goldens. Accept only if the sole change in each is the summary block (the hidden-notice line replaced by the did/found/differs/open/safe and severity lines the pane now prints, SUMMARY_ROW = true); any other changed line stops the task and is reported. Do not touch unit-pane.mjs, server.mjs or lib code. Rerun without PANE_TEXT_WRITE; it passes.**
- [ ] **Step 3: Run Task 4's full check from Global Constraints (whole suite, unrestricted); it exits 0.**
- [ ] **Step 4: Commit: "F2: drop the S35 item test, refresh stale pane goldens; core suite passes standalone"**
