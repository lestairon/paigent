### Task 1: The depends field and local dependency check

**Files:**
- Modify: `.claude/tools/lib/backlog-parse.mjs`, `.claude/tools/lib/backlog-rules.mjs`
- Test: `.claude/tools/tests/backlog-parse.test.mjs`, `.claude/tools/tests/backlog-rules.test.mjs`

**Interfaces:**
- Consumes: `parseItem`, `checkItems` as in Context.
- Produces: `meta.depends` (array of strings) accepted as an inline list (error `depends must be an inline list, e.g. [F2, agent-world:S90]` otherwise); finding `unknown-dependency` (error) for a `depends` entry with no colon that names no item; finding `self-dependency` (error) for an item depending on itself. Entries with a colon are left to Task 2.

- [ ] **Step 1: Write failing tests** — parse: `depends: [F2, agent-world:S90]` → `['F2','agent-world:S90']`, `depends: F2` → the list error; rules: unknown local id → `unknown-dependency`; known id → no finding; self → `self-dependency`; a colon entry → no Task 1 finding.
- [ ] **Step 2: Run `node --test .claude/tools/tests/backlog-parse.test.mjs .claude/tools/tests/backlog-rules.test.mjs`, see them fail.**
- [ ] **Step 3: Implement** (treat `depends` like `tests` in the list loop; add the rule loop in `checkItems`).
- [ ] **Step 4: Run the full check from Global Constraints; exit 0.**
- [ ] **Step 5: Commit** — `F4: depends frontmatter list and local dependency check`

