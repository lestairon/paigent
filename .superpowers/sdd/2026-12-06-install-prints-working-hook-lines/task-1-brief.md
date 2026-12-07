### Task 1: Print working hook lines from init

**Files:**
- Modify: `.claude/tools/install.mjs`
- Test: `.claude/tools/tests/install-cli.test.mjs`

**Interfaces:**
- Consumes: the init path of `main()`.
- Produces: init stdout ending with the exact block in Owner decisions.

- [ ] **Step 1: Write the failing test.** In install-cli.test.mjs, on the existing init run (line ~44), replace the single match with assertions: stdout contains each of the five lines of the ruled block verbatim (`includes`); no line of stdout matches `/"command":.*guard-write-scope/`; no line contains `bash .claude/hooks/` (the old bare form). Run `node --test .claude/tools/tests/install-cli.test.mjs`; it fails.
- [ ] **Step 2: Implement.** Remove `HOOKS`; print the ruled block from a constant in install.mjs for `init` only.
- [ ] **Step 3: Run the full check** (Global Constraints); it passes.
- [ ] **Step 4: Commit** `install: init prints $CLAUDE_PROJECT_DIR hook lines; guard is wired per agent (F36)`

