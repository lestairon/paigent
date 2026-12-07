### Task 5: Point /step and the planner at the project's scripts

**Files:**
- Modify: `.claude/skills/step/SKILL.md`
- Modify: `.claude/agents/planner.md`
- Test: `.claude/tools/tests/step-own-scripts-text.test.mjs`

**Interfaces:**
- Consumes: Tasks 1–4 paths.
- Produces: allowed-tools without the two `~/.claude/plugins/cache/…` entries and with `Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/sdd/workspace.ts *)`, `…/task-brief.ts *)`, `…/review-package.ts *)`; section 4's opening names those scripts and the templates in `.claude/skills/step/templates/`, keeps "Run them with `-C <worktree>`" and the per-task mechanics (ledger, briefs, review packages, fix loop) as this skill's own, and loads no plugin skill; the line-400 sentence refers to the project's re-review template; planner.md's Plan format bullet drops the "For agentic workers: REQUIRED SUB-SKILL" line (the title line alone).

- [ ] **Step 1: Write failing test** `step-own-scripts-text.test.mjs`: SKILL.md and planner.md contain no `plugins/cache`, no `superpowers:` and no `REQUIRED SUB-SKILL`; allowed-tools names the three `.claude/tools/sdd/*.ts` entries; section 4 names `.claude/tools/sdd/` and `.claude/skills/step/templates/`; every `.claude/tools/sdd/*.ts` and template path the skill names exists.
- [ ] **Step 2: Run it** and see it fail.
- [ ] **Step 3: Edit** SKILL.md (line 5, lines 327–332, line 400) and planner.md line 50, keeping "1. `task-brief" and "1. `review-package" openings (commands may be written as `task-brief` with the mapping to `node ${CLAUDE_PROJECT_DIR}/.claude/tools/sdd/task-brief.ts -C <worktree>` stated once in section 4).
- [ ] **Step 4: Run the test**, then the full check.
- [ ] **Step 5: Commit** — `feat(F39): /step and planner use the project's own scripts`

