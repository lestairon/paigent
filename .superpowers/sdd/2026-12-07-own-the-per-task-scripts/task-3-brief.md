### Task 3: Review-package script

**Files:**
- Create: `.claude/tools/sdd/review-package.ts`
- Test: `.claude/tools/tests/sdd-review-package.test.mjs`

**Interfaces:**
- Consumes: `repoRoot(cwd, true)`, `workspaceFor`, `-C` parsing from Task 1.
- Produces: `node .claude/tools/sdd/review-package.ts [-C DIR] PLAN_FILE BASE HEAD [OUTFILE]`; default out `<workspace>/review-<short base>..<short head>.diff`; prints `wrote <out>: <k> commit(s), <bytes> bytes`.

- [ ] **Step 1: Write failing tests**: a two-commit range writes the four sections in order (`# Review package: B..H`, `## Commits` with both subjects, `## Files changed`, `## Diff` with `-U10` context) to the default name; bad BASE exits 2; HEAD not descending from BASE exits 3; empty range (BASE = HEAD) exits 3; a repo with no commit exits 2.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/sdd-review-package.test.mjs` and see it fail.
- [ ] **Step 3: Implement** with `execFileSync('git', ['-C', repo, …])` (never a shell string).
- [ ] **Step 4: Run the test**, then the full check.
- [ ] **Step 5: Commit** — `feat(F39): own review-package script in TypeScript`

