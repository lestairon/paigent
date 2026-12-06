### Task 1: Remove the paid-run and cargo gates

**Files:**
- Delete: `.claude/hooks/paid-run-gate.sh`, `.claude/hooks/cargo-run-gate.sh`, `.claude/tools/lib/paid-run.mjs`, `.claude/tools/lib/cargo-gate.mjs`, `.claude/tools/tests/paid-run.test.mjs`, `.claude/tools/tests/cargo-gate.test.mjs`, `.claude/tools/tests/cargo-run-gate.test.mjs`
- Modify: `.claude/settings.json`
- Test: `.claude/tools/tests/step-lanes-text.test.mjs`

**Interfaces:**
- Consumes: none
- Produces: a tree with no paid-run or cargo gate; `settings.json` with no PreToolUse Bash gate

- [ ] **Step 1: Delete** the seven files with `git rm`.
- [ ] **Step 2: settings.json.** Remove the whole `PreToolUse` entry (its only hooks are the two gates). Rewrite `autoMode.environment` for this repo: trusted repo agent-pipeline at its path with step worktrees under `.worktrees/`; never read `.env`; pipeline tools as `node .claude/tools/*.mjs` are routine; tests are `node --test`; commits on a step branch are routine, pushing and merging are the owner's; files under `~/.claude` are the owner's. Drop the agent-world-data, paid-run and Rust lines. Keep `permissions` as is. Check it parses (`node -e "JSON.parse(require('fs').readFileSync('.claude/settings.json','utf8'))"`).
- [ ] **Step 3: step-lanes-text.test.mjs.** Remove the `cargoDecision` import and the test at line 73 that runs the lock form through the gate; touch no other test (Task 2 owns the wording asserts).
- [ ] **Step 4: Grep** `paid-run|cargo-gate|cargo-run-gate` over `.claude` excluding `fixtures/`: only SKILL.md and agent text may still match (Task 2). Run the full check.
- [ ] **Step 5: Commit** `F24: remove the paid-run and cargo gates and their settings wiring`.

