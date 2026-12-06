### Task 2: LICENSE file
**Files:**
- Create: `LICENSE`
- Test: `.claude/tools/tests/readme.test.mjs`

**Apart:** the licence text is the owner's choice and a separate review (verbatim standard text, holder and year), not README prose.

**Interfaces:**
- Consumes: the owner's licence answer.
- Produces: `LICENSE` with the standard full text of MIT or Apache-2.0 as chosen, holder and year 2026.

- [ ] **Step 1: Write LICENSE** with the unmodified standard text of the chosen licence.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/readme.test.mjs`; the licence-match test now runs and passes.
- [ ] **Step 3: Run the full check** from Global Constraints; it exits 0.
- [ ] **Step 4: Commit** — `F26: LICENSE (<chosen licence>)`.
