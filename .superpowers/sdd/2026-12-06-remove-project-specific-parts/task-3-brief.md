### Task 3: Generic example in spec-rules.md

**Files:**
- Modify: `.claude/rules/spec-rules.md`
- Test: `.claude/tools/tests/rules-text.test.mjs`

**Interfaces:**
- Consumes: the guarded-scope term from Task 2
- Produces: a rules example with no economy wording

- [ ] **Step 1:** Read `rules-text.test.mjs` around line 132 and any test that parses `spec-rules.md`'s example; update the asserts for the new example.
- [ ] **Step 2:** Rewrite lines 30-42: "At most one lane at a time touches guarded scope." as prose, Group "one guarded lane at a time, and main gets only checked trees", R1 "One guarded lane", its Never and Says lines quoting the new prose exactly (rule-quote). Keep ids, stage and `[owner]` tag form.
- [ ] **Step 3:** Run the full check.
- [ ] **Step 4: Commit** `F24: spec-rules example without economy wording`.

