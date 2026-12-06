### Task 2: Installed preflight ignores a project's own agent

**Files:**
- Test: `.claude/tools/tests/preflight-installed.test.mjs`

**Interfaces:**
- Consumes: Task 1 committed at the worktree's HEAD; `install.mjs init`; `examples/toy/`.
- Produces: none (test only).

- [ ] **Step 1: Write the test**: copy `examples/toy/` to a temp dir; `install.mjs init <tmp> --source <repo root> --ref HEAD`; add `.claude/agents/my-agent.md` with no frontmatter; run `<tmp>/.claude/tools/preflight.mjs` (the installed copy) → exit 0 and no line naming `my-agent`; delete `<tmp>/.claude/agents/reviewer.md` → exit 1 with a `missing-agent` line naming it.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/preflight-installed.test.mjs`; it passes against HEAD (Task 1). Check it fails when pointed at `--ref 74e4b6b` (pre-F35) by running that once by hand, then keep `HEAD`.
- [ ] **Step 3: Run the full check** from Global Constraints.
- [ ] **Step 4: Commit** — `test: installed preflight ignores project agents and finds a missing shipped one (F35)`
