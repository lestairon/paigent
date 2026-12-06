### Task 1: README and its check
**Files:**
- Create: `README.md`
- Create: `.claude/tools/tests/readme.test.mjs`
- Test: `.claude/tools/tests/readme.test.mjs`

**Interfaces:**
- Consumes: the owner's answers to the two OPEN decisions; `docs/quickstart.md`, `examples/toy/`.
- Produces: `README.md` with headings `## Thesis`, `## Principles`, `## What is specific to Claude Code`, `## Known limits`, `## Licence`, and a "Try it" link to `docs/quickstart.md`.

- [ ] **Step 1: Write the failing test** `readme.test.mjs`: README.md exists at the repo root; it has the five headings above; `## Principles` holds exactly seven numbered items; every relative Markdown link target exists; no line matches the deny pattern or `agent-world`; the licence named under `## Licence` equals the one named in the first line of `LICENSE` (skipped while `LICENSE` is absent, so Task 1 can land first).
- [ ] **Step 2: Run it**, `node --test .claude/tools/tests/readme.test.mjs`, and see it fail (no README).
- [ ] **Step 3: Write README.md**: a one-paragraph thesis; the seven principles as the owner answered; the Claude Code section (hooks, agents, `/step` skill, settings wiring, plugin and MCP prerequisites, which parts are core and portable); known limits; licence; links to `docs/quickstart.md`, `examples/toy/` and the install command in CLAUDE.md's form.
- [ ] **Step 4: Run the full check** from Global Constraints; it exits 0.
- [ ] **Step 5: Commit** — `F26: README with thesis, principles, Claude Code specifics, limits`.

