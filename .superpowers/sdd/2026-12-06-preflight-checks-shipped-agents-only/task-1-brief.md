### Task 1: Select shipped agents in preflight

**Files:**
- Create: `.claude/tools/lib/preflight-agents.mjs`
- Modify: `.claude/tools/preflight.mjs`
- Test: `.claude/tools/tests/preflight-agents.test.mjs`

**Interfaces:**
- Consumes: `.claude/framework.lock.json` (`files`), `.claude/framework.json` (`include`, `exclude`) under `--root`.
- Produces: `shippedAgents({ lock, manifest, agentFiles }) → { check, missing }` (lock and manifest are parsed objects or null; agentFiles are `.claude/agents/<f>.md` paths present); preflight finding line `- ✗ <path>: missing-agent — shipped agent \`<path>\` does not exist`.

- [ ] **Step 1: Write failing tests** in `preflight-agents.test.mjs`: unit cases for `shippedAgents` (lock names a.md, project has a.md and mine.md → check [a.md], missing []; lock names b.md absent → missing [b.md]; manifest `agents/` → check all present; manifest exact `agents/a.md` → only a.md, missing when absent; exclude honoured; neither → all); CLI cases on a temp root: an extra agent with no frontmatter plus a lock naming only a valid agent exits 0; a lock naming an absent agent exits 1 with `missing-agent`; no lock and no manifest still reports the bad agent (`bad-frontmatter`); an unreadable lock falls back without throwing.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/preflight-agents.test.mjs` and see them fail.
- [ ] **Step 3: Implement** `lib/preflight-agents.mjs` and wire it into `preflight.mjs` (read lock/manifest with try/catch → null; filter agent paths in `filePaths`; append `missing-agent` lines before the backlog lines). Update the header comment of `preflight.mjs` to name the rule.
- [ ] **Step 4: Run** the test file, then `node .claude/tools/preflight.mjs` in the worktree: the four agents are still checked (no new findings from this change).
- [ ] **Step 5: Run the full check** from Global Constraints.
- [ ] **Step 6: Commit** — `preflight: check only the framework's shipped agents (lock, else manifest) (F35)`

