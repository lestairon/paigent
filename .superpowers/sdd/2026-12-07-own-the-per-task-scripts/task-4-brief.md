### Task 4: The project's own prompt templates

**Files:**
- Create: `.claude/skills/step/templates/implementer.md`
- Create: `.claude/skills/step/templates/task-review.md`
- Create: `.claude/skills/step/templates/re-review.md`

**Interfaces:**
- Consumes: the upstream `implementer-prompt.md`, `task-reviewer-prompt.md`, `re-review-prompt.md` (read for substance), `.claude/agents/implementer.md` and `reviewer.md` (which already carry the role rules).
- Produces: three short spawn-prompt templates with `<placeholders>` the orchestrator fills (plan path, task number, brief path, ledger dir, digest, review package path, range, marker path). They hold only what the agent files do not: the per-spawn inputs and the return contract pointer. The re-review template says the reviewer runs the check as `reviewer.md` **The check.** says (no "do not re-run the suite").

- [ ] **Step 1: Write the three templates**, rewritten in this project's words (see Owner decisions on the MIT notice); no word from the DENY pattern.
- [ ] **Step 2: Run the full check** (`shipped-generic.test.mjs` scans them).
- [ ] **Step 3: Commit** — `feat(F39): own spawn prompt templates for /step`

