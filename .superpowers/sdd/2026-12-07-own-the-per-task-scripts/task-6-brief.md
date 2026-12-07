### Task 6: README and quickstart drop the plugin

**Files:**
- Modify: `README.md`
- Modify: `docs/quickstart.md`
- Test: `.claude/tools/tests/step-own-scripts-text.test.mjs`

**Apart:** user-facing docs, judged on wording for strangers, apart from the pipeline-text change of Task 5.

**Interfaces:**
- Consumes: Task 5's test file.
- Produces: README's `/step` prerequisites line without the plugin; the quickstart's Prerequisites list without the plugin bullet; both say Node runs the `.ts` scripts directly, which needs a release with type stripping on by default (22.18 or later; built on v24). The quickstart's shell block is unchanged.

- [ ] **Step 1: Add a failing test case**: README.md and docs/quickstart.md contain no `superpowers plugin` and no `plugins/cache`.
- [ ] **Step 2: Run it** and see it fail.
- [ ] **Step 3: Edit** the two prose passages quoted in Context.
- [ ] **Step 4: Run the test**, then the full check (`readme.test.mjs` and `toy-example.test.mjs` must pass).
- [ ] **Step 5: Commit** — `docs(F39): README and quickstart no longer need the superpowers plugin`
