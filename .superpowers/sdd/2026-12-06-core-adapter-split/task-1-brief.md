### Task 1: Move the core to .claude/core/ behind shims

**Files:**
- Create: `.claude/core/` (by `git mv` of the 32 core files listed in Context), `.claude/tools/backlog-check.mjs`, `.claude/tools/backlog-write.mjs`, `.claude/tools/validate-plan.mjs` (shims)
- Modify: the 15 adapter files listed in Context; `.claude/framework.json`; every `.claude/tools/tests/*.test.mjs` whose `../lib/<core lib>` import or read must point at `../../core/lib/` (core tests included for now; they move in Task 2)
- Test: `.claude/tools/tests/session-digest.test.mjs`, `.claude/tools/tests/install-lib.test.mjs`, `.claude/tools/tests/install-cli.test.mjs`, `.claude/tools/tests/backlog-cli.test.mjs`

**Interfaces:**
- Consumes: the 32 core files at `.claude/tools/`.
- Produces: `.claude/core/{backlog-check,backlog-write,validate-plan}.mjs` and `.claude/core/lib/*.mjs`; shims at the old CLI paths with identical CLI behaviour.

- [ ] **Step 1: Baseline.** Run the full check (without the core glob) and record the pass count.
- [ ] **Step 2: Move.** `git mv` each core file to the same relative path under `.claude/core/`. Core-internal imports (`./lib/…`, `./…`) need no change.
- [ ] **Step 3: Shims.** Write each old CLI path as `import '../core/<name>.mjs'` with a one-line comment saying it forwards for callers and installed projects.
- [ ] **Step 4: Repoint.** Fix every adapter import and every test import or `readFileSync(new URL('../lib/<core lib>…'))` of a moved file. Update `.claude/framework.json` (include `core/`, exclude `core/tests/`) and `session-digest.test.mjs` (also copy `.claude/core`).
- [ ] **Step 5: Verify.** Full check passes with the same pass count as Step 1. Run `node .claude/tools/backlog-check.mjs --summary` and `node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-12-06-core-adapter-split.md` by hand: same output as before the move.
- [ ] **Step 6: Commit** `F23: move the core to .claude/core/ behind CLI shims`.

