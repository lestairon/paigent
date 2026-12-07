### Task 2: Docs describe what init prints

**Files:**
- Modify: `CLAUDE.md`, `docs/quickstart.md`, `examples/toy/.claude/settings.json`
- Test: `.claude/tools/tests/toy-example.test.mjs` (run, unchanged)

**Interfaces:**
- Consumes: the printed block from Task 1.
- Produces: matching prose.

- [ ] **Step 1: CLAUDE.md** install paragraph: replace "(init prints the hook lines)" with "(init prints the session-digest and read-log lines for `settings.json`, and says guard-write-scope.sh is wired per agent in its frontmatter with the directories it may write)".
- [ ] **Step 2: docs/quickstart.md** lines 44-45: replace with "`install.mjs` also prints the two `settings.json` hook lines it did not wire (session-digest and read-log, in the `$CLAUDE_PROJECT_DIR` form) and notes that guard-write-scope.sh is wired per agent; the toy's `.claude/settings.json` already wires both, and install leaves that file as it is." 
- [ ] **Step 2b: Toy settings.** Remove the `PreToolUse` block (guard-write-scope.sh with no directories) from `examples/toy/.claude/settings.json`; keep valid JSON.
- [ ] **Step 3: Run the full check**; it passes (toy-example.test.mjs runs the quickstart block).
- [ ] **Step 4: Commit** `docs: install paragraph, quickstart and toy settings match init's hook output (F36)`
