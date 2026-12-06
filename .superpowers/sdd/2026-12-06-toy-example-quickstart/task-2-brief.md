### Task 2: The quickstart and the doc-driven check
**Files:**
- Create: `docs/quickstart.md`
- Modify: `.claude/tools/tests/toy-example.test.mjs`, `CLAUDE.md` (one line pointing to `examples/toy/` and `docs/quickstart.md`)
- Test: `.claude/tools/tests/toy-example.test.mjs`

**Apart:** Task 1 is the toy and its install; this task is the prose a reader follows and a test change that makes the doc the source of the commands, judged on its own.

**Interfaces:**
- Consumes: Task 1's toy and test.
- Produces: `docs/quickstart.md` with prerequisites (Node, git, Claude Code, the superpowers plugin, codebase-memory MCP), exactly one ```sh block holding the setup commands with `PIPELINE` as the path variable, then the in-session part: open Claude Code in the toy, index it, run `/step <id>`, approve at the owner stops, see the merge on `main` and the item closed.

- [ ] **Step 1:** Change the test to read `docs/quickstart.md`, extract the single `sh` block (fail if zero or more than one), substitute `PIPELINE` with the worktree path and the target dir with the temp dir, and run each non-comment line with `bash -c` in sequence; keep the settings.json and toy-test assertions. Run: fails (no doc).
- [ ] **Step 2:** Write `docs/quickstart.md`; add the CLAUDE.md line.
- [ ] **Step 3:** Run the test and the full check.
- [ ] **Step 4:** Live run (orchestrator, before close-out): fresh Claude Code session in a fresh copy made by the doc's own commands, given only `docs/quickstart.md`, `/step` on the toy item to a merge; record outcome and friction points for F25 evidence; fix doc or toy for each blocker and re-run the check.
- [ ] **Step 5: Commit** — `F25: 5-minute quickstart; the smoke test runs its commands`
