### Task 6: Agents, skill and docs name the directories by role

**Files:**
- Modify: `.claude/agents/planner.md` (guard args `@plans @ledger`; lines 29, 49, 112, 118 say "the plans directory" / "the ledger directory" with "(`.claude/paths.json` keys `plans`, `ledger`; default docs/superpowers/plans, .superpowers/sdd)" once), `.claude/agents/reviewer.md` (guard `@ledger`; 27, 43), `.claude/agents/implementer.md` (16), `.claude/skills/step/SKILL.md` (131, 167-202, 597: same wording; the plan lookup reads the plans directory from `.claude/paths.json`), `README.md` and `CLAUDE.md` (one line on `.claude/paths.json`; README "Known limits": spec-rules auto-load uses the default specs glob)
- Test: `.claude/tools/tests/artifact-paths-text.test.mjs` (new)

**Interfaces:**
- Consumes: Task 4 tokens; Task 5 preflight.
- Produces: shipped text that holds for any configured paths.

- [ ] **Step 1: Tests first (red).** The planner's and reviewer's frontmatter guard commands use `@plans`/`@ledger` and no literal default root; no shipped agent or skill file has a backticked `docs/superpowers/plans`, `docs/superpowers/specs` or `.superpowers/sdd` path; the text names `.claude/paths.json`.
- [ ] **Step 2: Rewrite the text.** Keep the opening words the existing `step-*-text.test.mjs` tests cut sections by. Run the tool tests: green.
- [ ] **Step 3: Full check**, and the Review Focus `git grep`; paste its output into the task report.
- [ ] **Step 4: Commit** `docs(F40): agents and /step name the artifact directories by role`

