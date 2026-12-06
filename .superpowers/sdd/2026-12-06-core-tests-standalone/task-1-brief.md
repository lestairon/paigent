### Task 1: Fixture the fff search gate proposal
**Files:**
- Create: `.claude/tools/tests/fixtures/fff-bash-gate/fff-bash-gate`
- Modify: `.claude/tools/tests/fff-gate-proposal.test.mjs`
- Test: `.claude/tools/tests/fff-gate-proposal.test.mjs`

**Interfaces:**
- Consumes: agent-world `framework-extraction-point:.superpowers/sdd/2026-11-26-settings-and-hooks/proposals/fff-bash-gate`
- Produces: the fixture path as `GATE`

- [ ] **Step 1: Run the full suite; record every failing test name and file in the report.**
- [ ] **Step 2: Copy the gate script from agent-world unchanged into the fixture; point `GATE` at it; update the header comment to say it is a fixture of the S27 proposal.**
- [ ] **Step 3: `node --test .claude/tools/tests/fff-gate-proposal.test.mjs` passes, all cases.**
- [ ] **Step 4: Commit: "F2: fixture the fff gate proposal for its tests"**

