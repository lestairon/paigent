### Task 2: OpenCode /step command

**Files:**
- Create: `.claude/adapters/opencode/commands/step.md`
- Test: `.claude/tools/tests/opencode-command-text.test.mjs` (create)

**Interfaces:**
- Consumes: `.claude/skills/step/SKILL.md` (read-only; loaded at runtime by OpenCode's skill tool); the agent names `<role>-<tier>` from the Owner decisions.
- Produces: `.claude/adapters/opencode/commands/step.md`, copied verbatim to `.opencode/commands/step.md` by Task 4.

- [ ] **Step 1: Write the failing test** `opencode-command-text.test.mjs`. It reads the command and checks:
  - the frontmatter has a `description:` line;
  - the body contains `$ARGUMENTS`;
  - the body has three shell-block lines starting `!`: `git rev-parse --show-toplevel`, `node .claude/tools/preflight.mjs --quiet --exit-zero` and `node .claude/tools/backlog-check.mjs --summary`;
  - the body names the `step` skill;
  - the translation table names each Claude Code idiom: `Agent`, `model`, `${CLAUDE_PROJECT_DIR}`, `.nothrow()`, `.timeout(`, `Poll`, `async_launched`, `mcp__`, `allowed-tools`, `spawn-wait.mjs`, `close-measures.mjs`, `step-measures.mjs` and `not recorded`;
  - the table names all eight agents `planner-opus` … `saboteur-sonnet`;
  - the body contains no `<!-- harness:` marker.

  Run it and confirm it fails.
- [ ] **Step 2: Write the command.** In order:
  - frontmatter (`description:` only);
  - `Run /step for: $ARGUMENTS`;
  - the three `!` lines, each labelled (project root; configuration gate, where "Empty output means clean; a `- ✗` line stops the command as SKILL.md §0 says"; backlog digest, the C4 fallback);
  - "Load the `step` skill and follow it, reading it through this table";
  - the table, one row per idiom, with the mappings from the Owner decisions ruling;
  - a closing paragraph saying that the skill's own `!` gate line and its `allowed-tools` do not run on OpenCode, which is why this command runs the gate itself.

  Name no path that does not exist. Run the test: pass.
- [ ] **Step 3: Run the full check.** It must exit 0.
- [ ] **Step 4: Commit** with message `feat(F43): OpenCode /step command, a thin entry over the step skill with a translation table`.

