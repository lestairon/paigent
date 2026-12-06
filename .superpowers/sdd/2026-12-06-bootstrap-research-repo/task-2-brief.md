### Task 2: Import tracks C and E

**Files:**
- Create: `/home/lestairon/projects/research/.claude/backlog/items/R1-*.md` … `R30-*.md` (30 files), `/home/lestairon/projects/research/docs/research-plan-keys.md`
- Modify: `/home/lestairon/projects/research/.claude/backlog.md` (index region, by `backlog-check.mjs`)
- Test: `node .claude/tools/backlog-check.mjs --check` in `/home/lestairon/projects/research`

**Interfaces:**
- Consumes: Task 1's repo; the key-to-id map in Context
- Produces: R1 to R30; the key-to-id map doc

- [ ] **Step 1: Write the 30 item files** exactly per the map: frontmatter id, title, kind, status (`planned`; R14 `open`), parent (none for R1, R14, R15), order, `spec: docs/research-plan.md`, depends (inline list, omitted when —), tests (R1 only); body Evidence, empty Decisions, Scope with `Done when:` or `Met when:` and the row text. R13's Scope adds: one post per project, each due when its own E step closes. R1's Scope names R14 as its criterion, top-level beside it.
- [ ] **Step 2: Write the index.** `node .claude/tools/backlog-check.mjs` (no flag), then `node .claude/tools/backlog-check.mjs --check` exits 0; fix any finding in the item files, never by changing the map.
- [ ] **Step 3: Write `docs/research-plan-keys.md`**: intro (the backlog wins on any conflict; tracks A, B, D live in agent-pipeline; R14 is a top-level criterion; Track E is ordered above Track C), then `| Key | Id | Note |` with every key C0–C12, E1–E15 and both track umbrellas, plus the three agent-pipeline ids used.
- [ ] **Step 4: Run the full check** again (`--check` exit 0).
- [ ] **Step 5: Commit** in `/home/lestairon/projects/research`: `git add -A && git commit -m "Import tracks C and E as R1 to R30 (agent-pipeline:F22)"` with the attribution trailer; report the key-to-id map and check output.
