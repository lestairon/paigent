### Task 3: Document the depends field and repo:id references

**Files:**
- Modify: `CLAUDE.md`
- Test: none (the full check runs)

**Interfaces:**
- Consumes: the field and findings from Tasks 1 and 2.
- Produces: one CLAUDE.md bullet: dependencies go in `depends: [F2, repo:ID]`; evidence may cite `repo:ID`; a sibling resolves at `../<repo>` beside the main checkout; absent → `xref-unchecked` warning, present without the id → `xref-unknown` error.

- [ ] **Step 1: Add the bullet after the Backlog line.**
- [ ] **Step 2: Run the full check from Global Constraints; exit 0.**
- [ ] **Step 3: Commit** — `F4: document depends and repo:id references`
