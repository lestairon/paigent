### Task 2: Core readers take the ledger root

**Files:**
- Modify: `.claude/core/lib/split-rules.mjs` (`previousCopyPath(proposalPath, version, ledger = DEFAULT_PATHS.ledger)`), `.claude/core/backlog-check.mjs` (`historyLookup` reads each worktree dir's `artifactPaths(dir).ledger`, falling back to the default on a config error, as its other failures do)
- Test: `.claude/core/tests/split-rules.test.mjs`, `.claude/core/tests/backlog-check-history-paths.test.mjs` (new)

**Interfaces:**
- Consumes: Task 1 `DEFAULT_PATHS`, `artifactPaths`.
- Produces: `previousCopyPath` with an optional third parameter; `--summary` history found under a configured ledger.

- [ ] **Step 1: Tests first (red).** `previousCopyPath('x/p-split.md', 3, 'led')` → `'led/p/split-v2.md'`; existing assertions unchanged. History test: a temp main checkout with `.worktrees/F1-x/` holding an item with `plan:`, `.claude/paths.json` `{ "ledger": "ledgers" }` and `ledgers/<stem>/progress.md` with a history line; `backlog-check --summary` shows it.
- [ ] **Step 2: Implement.** Run the tests: green.
- [ ] **Step 3: Full check.**
- [ ] **Step 4: Commit** `feat(F40): core readers use the configured ledger`

