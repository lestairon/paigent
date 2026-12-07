### Task 7: A toy run with other paths

**Files:**
- Modify: `.claude/tools/tests/toy-example.test.mjs` (a second test)
- Test: `.claude/tools/tests/toy-example.test.mjs`

**Interfaces:**
- Consumes: Tasks 1-6.
- Produces: the end-to-end proof of the item's last clause.

- [ ] **Step 1: Write the test.** Copy `examples/toy` to a temp dir, run the quickstart commands as the first test does up to the install line, then before the checks write `.claude/paths.json` `{ "plans": "work/plans", "specs": "work/specs", "ledger": "work/ledgers" }`, create those directories (moving the toy's `docs/superpowers/*` contents there and removing `docs/superpowers`), then run the remaining lines (backlog check, preflight, the toy's tests): each exits 0. Also run `node .claude/tools/sdd/workspace.ts work/plans/<a plan>.md` in it and assert the directory is under `work/ledgers`, and the hook with `@ledger` allowing `work/ledgers/x.md`.
- [ ] **Step 2: Run it: green.** If a line fails, the fix belongs to the task that owns that reader; report it rather than patching here.
- [ ] **Step 3: Full check.**
- [ ] **Step 4: Commit** `test(F40): the toy passes with non-default artifact paths`
