### Task 4: Denylist test over the shipped set

**Files:**
- Create: `.claude/tools/tests/shipped-generic.test.mjs`
- Modify: `.claude/tools/check-record.mjs` (comment line 2), any other shipped file the test flags

**Interfaces:**
- Consumes: `.claude/framework.json`
- Produces: a test that fails when a shipped file names a project-specific term

- [ ] **Step 1: Write the test.** Read `framework.json`; walk each `include` entry (a directory recursively, or a file) under `.claude/`, skipping `exclude` prefixes; for each file assert no match of `/\bcargo\b|wasm32|\bRust\b|pure-crates|prompts\.md|\bSpark\b|world-core|economy|paid[- ]run|crates\//` and report file:line. Never include `ledger`.
- [ ] **Step 2:** Run it; fix each hit (reword `check-record.mjs`:2 to "Runs not the check itself"). Show a red run by planting `cargo` in a shipped file, then remove it.
- [ ] **Step 3:** Run the full check.
- [ ] **Step 4: Commit** `F24: test that the shipped framework names no project-specific term`.

