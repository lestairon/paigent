### Task 4: Scan evidence

**Files:**
- Create: `.superpowers/sdd/2026-12-06-study-references/study-refs-scan.txt`
- Test: none (the scan's exit code)

**Interfaces:**
- Consumes: `node scripts/study-refs.mjs --scan` from Task 2, the tree from Task 3.
- Produces: the evidence file for F5's studies clause.

- [ ] **Step 1: Run** `node scripts/study-refs.mjs --scan` from the worktree root and save its whole output plus a last line `exit: <code>` and the date to the evidence file. It must exit 0, have no `reference` line, contain the line `checked: <n> ids against agent-world` (agent-world is present beside the main checkout) and have per-class counts that add up to the total.
- [ ] **Step 2: Run** the full check; exit 0.
- [ ] **Step 3: Commit** `F34: scan evidence for F5's studies clause` with the trailer line.
