### Task 3: Rule tests read fixture plans
**Files:**
- Create: `.claude/tools/tests/fixtures/rules-compat/plans/` (at least one plan and `2026-11-24-pipeline-from-studies-split.md` from agent-world)
- Modify: `.claude/tools/tests/rules-compat.test.mjs`, `.claude/tools/tests/rule-scope.test.mjs`
- Test: `.claude/tools/tests/rules-compat.test.mjs`, `.claude/tools/tests/rule-scope.test.mjs`

**Interfaces:**
- Consumes: agent-world plans at `framework-extraction-point`
- Produces: a fixture plans dir read by both rules-compat and rule-scope

- [ ] **Step 1: rules-compat: point `PLANS` at the fixture dir (specs stay on this repo's `docs/superpowers/specs`); choose fixture plans that validate clean against those specs and the current backlog via `--root`; if a plan needs agent-world backlog items, drop the per-plan sweep with a reason and keep the proposal and spec checks.**
- [ ] **Step 2: rule-scope: read the split from the fixture dir; same assertions.**
- [ ] **Step 3: both files pass on their own; rules-text.test.mjs still passes (it did not fail at baseline and is not edited). Run Task 3's full check from Global Constraints; it exits 0.**
- [ ] **Step 4: Commit: "F2: rule tests read fixture plans"**

