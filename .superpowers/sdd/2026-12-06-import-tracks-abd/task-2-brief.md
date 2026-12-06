### Task 2: Commit the key-to-id map as a doc
**Files:**
- Create: `docs/research-plan-keys.md`
- Test: `node .claude/tools/backlog-check.mjs --check`

**Apart:** the map is a reporting doc the orchestrator reads, judged against the items once they exist; a reviewer can reject its form while the items stand.

**Interfaces:**
- Consumes: items F8..F33 from Task 1.
- Produces: `docs/research-plan-keys.md`, a table `| Key | Id | Note |` covering every key of tracks A, B (M1..M7, B1..B6) and D plus the three umbrellas, with a line that the backlog wins on any conflict and that C and E belong to the research repo.

- [ ] **Step 1: Write the doc** from the map above (M1 → agent-world:S91, M4 → agent-world:S92, M2/M3/M5/M7 → F2/F3/F4/F5).
- [ ] **Step 2: Check** each id in the doc against the item files; run the full check.
- [ ] **Step 3: Commit** — `git add docs/research-plan-keys.md && git commit -m "F7: key-to-id map for the imported tracks"`.
