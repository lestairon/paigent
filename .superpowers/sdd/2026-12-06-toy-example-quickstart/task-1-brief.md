### Task 1: The toy seed project
**Files:**
- Create: `examples/toy/CLAUDE.md`, `examples/toy/src/slug.mjs`, `examples/toy/tests/slug.test.mjs`, `examples/toy/docs/spec.md`, `examples/toy/.claude/settings.json`, `examples/toy/.claude/backlog.md`, `examples/toy/.claude/backlog/items/<id>-<slug>.md`, `examples/toy/.gitignore` (`.worktrees/`, `.claude/.cache/`)
- Test: `.claude/tools/tests/toy-example.test.mjs`

**Interfaces:**
- Consumes: `install.mjs init`, `backlog-check.mjs --check`, `preflight.mjs` from the installed copy.
- Produces: a seed tree whose one planned item (e.g. "slugify trims leading and trailing dashes", Done when: `node --test tests/` covers it) `/step` can take to merge.

- [ ] **Step 1:** Write `toy-example.test.mjs` with a hard-coded command list for now: copy `examples/toy` to a temp dir (`cpSync` recursive), `git init -b main`, add, commit, `node <repo>/.claude/tools/install.mjs init . --source <repo>` (source = this worktree, ref HEAD of it), commit, then `node .claude/tools/backlog-check.mjs --check`, `node .claude/tools/preflight.mjs --quiet`, `node --test tests/`; assert each exits 0 and that settings.json is byte-identical before and after init. Run: fails (no toy).
- [ ] **Step 2:** Write the toy files; `src/slug.mjs` passes its present test; the planned item names a gap the test does not yet cover. Toy `CLAUDE.md` states the test command and the backlog check.
- [ ] **Step 3:** Run the test and the full check; fix until green (preflight findings that the toy cannot satisfy are fixed in the toy, never by editing preflight).
- [ ] **Step 4: Commit** — `F25: toy example seed project and its install smoke test`

