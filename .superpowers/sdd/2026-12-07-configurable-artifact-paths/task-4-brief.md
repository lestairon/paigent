### Task 4: The write-scope hook resolves path tokens; install prints them

**Files:**
- Modify: `.claude/hooks/guard-write-scope.sh` (an argument `@plans`, `@specs` or `@ledger` resolves through `.claude/core/lib/artifact-paths.mjs` under `$ROOT`; a config error falls back to defaults; header comment shows the token form), `.claude/tools/install.mjs` (the printed example line becomes `guard-write-scope.sh" @plans @ledger` and one line says the tokens read `.claude/paths.json`)
- Test: `.claude/tools/tests/guard-write-scope.test.mjs`, `.claude/tools/tests/install-cli.test.mjs`

**Interfaces:**
- Consumes: Task 1 `artifactPaths`.
- Produces: the token form agents use in Task 6.

- [ ] **Step 1: Tests first (red).** Hook with `@ledger`: default config allows `.superpowers/sdd/x.md`, denies `src/a`; with `{ "ledger": "led" }` allows `led/x.md` and `.worktrees/F1-x/led/x.md`, denies `.superpowers/sdd/x.md`; a malformed config behaves as defaults; literal args unchanged; exit 0 in all. Install: the printed text contains `@plans @ledger` and `.claude/paths.json`.
- [ ] **Step 2: Implement.** Run both test files: green.
- [ ] **Step 3: Full check.**
- [ ] **Step 4: Commit** `feat(F40): write-scope hook resolves @plans/@specs/@ledger; install prints the token form`

