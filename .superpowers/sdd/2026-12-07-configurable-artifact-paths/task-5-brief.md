### Task 5: Preflight follows the configured paths

**Files:**
- Modify: `.claude/tools/lib/preflight-rules.mjs` (`checkConfig` takes `paths`; `missingPaths` skips a backticked path under a default root when that root is configured elsewhere and the configured one exists; `ruleFindings` maps a glob under the default specs root onto the configured one), `.claude/tools/preflight.mjs` (passes `artifactPaths(root)`)
- Test: `.claude/tools/tests/preflight.test.mjs`

**Interfaces:**
- Consumes: Task 1 `artifactPaths`.
- Produces: no preflight finding for default-path text in a project that configured other existing directories.

- [ ] **Step 1: Record the baseline.** Run `node .claude/tools/preflight.mjs --exit-zero` on the worktree and save its findings in the task report.
- [ ] **Step 2: Tests first (red).** With `paths` set to `{ plans: 'w/plans', specs: 'w/specs', ledger: 'w/led' }` and those dirs existing but not the defaults: an agent naming `docs/superpowers/plans/` and a rule with `paths: ["docs/superpowers/specs/**"]` give no finding; with `paths` omitted, the existing findings are unchanged.
- [ ] **Step 3: Implement.** Run the test: green. Re-run preflight on the worktree: the same findings as Step 1, none new.
- [ ] **Step 4: Full check.**
- [ ] **Step 5: Commit** `feat(F40): preflight follows the configured artifact paths`

