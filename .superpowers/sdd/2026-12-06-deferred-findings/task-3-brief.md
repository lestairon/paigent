### Task 3: One finding for a self-repo repo:id (F4-D1)
**Files:**
- Modify: `.claude/tools/lib/backlog-rules.mjs`, `CLAUDE.md`
- Test: `.claude/tools/tests/backlog-xref.test.mjs`

**Interfaces:**
- Consumes: `facts.sibling(repo)` → `'self'` for this repo.
- Produces: findings — `depends: [<this repo>:F99]` (missing) → `xref-unknown` with message `<repo>:F99 is not an item in <repo> (this repo)`; same text in evidence → the same rule and message; `<this repo>:<own id>` in depends → `self-dependency`; bare `F99` → `unknown-dependency`.

- [ ] **Step 1: Write failing tests** in `backlog-xref.test.mjs` for the four cases above, using `facts((r) => r === 'agent-pipeline' ? 'self' : null)`.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/backlog-xref.test.mjs`; the depends case fails.
- [ ] **Step 3: Implement** a `checkSelfRef(ref)` used by both loops: own id → `self-dependency` (depends only), missing id → `xref-unknown` with the message above. Update the CLAUDE.md cross-repo paragraph: a `repo:id` naming this repo must name an item here (`xref-unknown`).
- [ ] **Step 4: Run the full check**; it exits 0.
- [ ] **Step 5: Commit** `F6: same finding for a self-repo repo:id in depends and evidence (F4-D1)`.
