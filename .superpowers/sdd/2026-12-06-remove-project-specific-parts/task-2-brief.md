### Task 2: Generic wording pass over agents and the step skill

**Apart:** Task 1 removes code and wiring a reviewer judges by tests; this is one wording pass judged against the Owner decisions.

**Files:**
- Modify: `.claude/agents/planner.md`, `.claude/agents/implementer.md`, `.claude/agents/reviewer.md`, `.claude/agents/saboteur.md`, `.claude/skills/step/SKILL.md`
- Test: `.claude/tools/tests/step-lanes-text.test.mjs`, `.claude/tools/tests/planner-full-check-text.test.mjs`, `.claude/tools/tests/step-read-ahead-text.test.mjs`, `.claude/tools/tests/step-model-routing-text.test.mjs`, `.claude/tools/tests/step-deferred-text.test.mjs`

**Interfaces:**
- Consumes: Task 1's tree (no gates)
- Produces: the term **guarded scope** (paths in `.claude/rules/guarded-scope.md` `paths:`, nothing guarded when absent), used by SKILL 2.5, **Lanes.**, section 5 item 2, catch-up, model routing, and by the implementer, reviewer and planner text

- [ ] **Step 1: Update the text tests first** so they pin the new wording: replace 'economy or saboteur scope' with 'guarded scope', drop the asserts on 'paid run', '.claude/rules/prompts.md', 'CARGO_TARGET_DIR', the cargo chain, `pure-crates.md`, '-p world-core', the module check and 'the economy lane first'; assert the generic full check shape (one `&&` chain, fast parts first, tests last, run as written), `.claude/rules/guarded-scope.md`, and `.claude/core/lib/deferred-match.mjs`. Run them: they fail.
- [ ] **Step 2: Rewrite the text** listed in Context, line by line: guarded scope for economy or saboteur scope and for the `crates/world-core` / Spark / state hash paths (SKILL section 5 item 2 spawns `saboteur` when the range changes a guarded path); merge order "dependency order, then the guarded-scope lane first, then the lower `order`"; the check record for every full check (implementer 28, reviewer 43, SKILL 406); the planner's **Full check.** without cargo; planner split clause "one part touches guarded scope and the rest does not"; **Run safety.** "build only with the build output directory set outside that worktree"; lanes: one build output directory per worktree, the concurrent-check measurement before the first lane pair; delete every paid-run clause, every prompt or persona cap clause and `.claude/rules/prompts.md`; routing row 458 drops "under `crates/` or ending `.rs`"; "paid-run hook sees it" becomes "where hooks see it"; `.claude/tools/lib/deferred-*.mjs` become `.claude/core/lib/deferred-*.mjs` at 575 and 604. Define guarded scope once in SKILL **Lanes.** and point to it elsewhere.
- [ ] **Step 3: Grep** the five files for `cargo|wasm|Rust|crates/|Spark|world-core|economy|paid|pure-crates|prompts\.md`: no match. Run the full check.
- [ ] **Step 4: Commit** `F24: generic agent and step-skill text; guarded scope replaces economy scope`.

