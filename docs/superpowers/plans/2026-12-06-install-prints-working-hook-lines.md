# Install Prints Working Hook Lines Implementation Plan

For agentic workers: REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans

**Goal:** `install.mjs init` prints the session-digest and read-log hook lines in the `bash "$CLAUDE_PROJECT_DIR/.claude/hooks/<name>"` form the shipped settings use, and no longer prints guard-write-scope.sh as a settings.json line: it says the guard is wired per agent in the agent's frontmatter with its allowed directories, and shows that form; a test asserts the printed text; CLAUDE.md and docs/quickstart.md describe what is printed.
**Architecture:** In `.claude/tools/install.mjs` replace the `HOOKS` list and the two print lines with a fixed text block built by a small exported-free helper inside the file (`hookLines()` returning the string). Settings lines name the event each hook belongs to (SessionStart for session-digest, PostToolUse with matcher `Read` for read-log); the guard paragraph shows the agent-frontmatter form `command: bash "$CLAUDE_PROJECT_DIR/.claude/hooks/guard-write-scope.sh" <allowed dir> ...` as planner.md and reviewer.md use. `install-cli.test.mjs` asserts the exact lines.
**Tech Stack:** Node ESM, `node:test`.
**Spec:** docs/research-plan.md
**Backlog item:** F36

## Owner decisions
- 2026-12-06 — ruling (planner) — printed text, exactly (the implementer uses it verbatim; the test asserts these lines):
  ```text
  settings.json is not touched; wire these hooks in .claude/settings.json:
    SessionStart (matcher "startup|resume|clear"): "command": "bash \"$CLAUDE_PROJECT_DIR/.claude/hooks/session-digest.sh\""
    PostToolUse (matcher "Read"): "command": "bash \"$CLAUDE_PROJECT_DIR/.claude/hooks/read-log.sh\""
  guard-write-scope.sh is not a settings.json hook: it is wired per agent, in the agent's frontmatter, with the directories that agent may write, e.g.
    command: bash "$CLAUDE_PROJECT_DIR/.claude/hooks/guard-write-scope.sh" docs/superpowers/plans .superpowers/sdd
  ```
  The JSON lines carry escaped inner quotes (`\"`) so they paste into settings.json as they are, matching this repo's `.claude/settings.json`. The read-log matcher is `Read` only: this repo's extra `mcp__codebase-memory-mcp__get_code_snippet` names an MCP server a project may not have, and the shipped set stays generic. Cost if wrong: one string in install.mjs and its test.

- 2026-12-06 — ruling (planner) — `examples/toy/.claude/settings.json` wires guard-write-scope.sh as a PreToolUse settings hook with no directories (a no-op, the same fault this item names), so the quickstart could not say the toy matches what init prints. Task 2 removes that PreToolUse entry, leaving SessionStart and PostToolUse. That breaks `.claude/tools/tests/toy-example.test.mjs`, which required guard-write-scope.sh in the toy settings, so Task 2 re-pins it (commit ec54890, plan rev 1): the required-hook list goes from session-digest.sh, read-log.sh, guard-write-scope.sh to session-digest.sh and read-log.sh, plus `assert.doesNotMatch(..., /guard-write-scope/)` on the toy settings.json. Cost if wrong: restore one JSON block and the test's old list.

## Global Constraints
- Full check before each commit, from the worktree root, must exit 0: `node .claude/tools/backlog-check.mjs --check && node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-12-06-install-prints-working-hook-lines.md && node --test '.claude/core/tests/*.test.mjs' && node --test '.claude/tools/tests/*.test.mjs'`.
- No type casts, no new dependencies. Only `init` prints hook text; `sync` output unchanged.
- No change to `lib/install.mjs`, `.claude/framework.json`, `.claude/settings.json` or the agents. In `examples/toy/` only the PreToolUse guard entry of `.claude/settings.json` is removed (Task 2), and `.claude/tools/tests/toy-example.test.mjs` is re-pinned to match (Task 2).
- The shipped set stays generic (`shipped-generic.test.mjs`): the printed text names no project-specific term.

## Review Focus
- The printed JSON command strings equal the `command` values in `.claude/settings.json` (escaped quotes, `$CLAUDE_PROJECT_DIR` literal, not expanded).
- guard-write-scope.sh appears only in the per-agent paragraph, never as a `"command":` settings line (the test asserts this negative).
- CLAUDE.md and quickstart wording matches the printed text (two settings hooks, guard per agent) and the quickstart test still passes with its re-pinned hook list (session-digest.sh, read-log.sh; no guard-write-scope).

## Deferred records
- F23-D1 — left — deferred-backfill core-path cleanup; meets only by sharing `.claude/tools/tests/`
- F24-D1 — left — unit-pane backlog-view work, unrelated to install output
- F24-D2 — left — shipped-generic.test.mjs is not edited here; meets only by sharing `.claude/tools/tests/`
- F34-D1 — left — study-refs argument parsing, unrelated
- F34-D2 — left — study-refs.test.mjs is not edited here; meets only by sharing `.claude/tools/tests/`
- F35-D1 — left — preflight-installed.test.mjs temp cleanup is not edited here; meets only by sharing `.claude/tools/tests/`
- F25-D1 — left — the preflight guarded-scope requirement is preflight-rules work; this step edits only CLAUDE.md's install paragraph
- F7-D1 — left — research-plan-keys.md intro; meets only by sharing `docs/`

### Context
Item F36 Done when:
> `init` prints the session-digest and read-log lines in the `$CLAUDE_PROJECT_DIR` form the shipped settings use, and does not print guard-write-scope.sh as a settings.json line: it says the guard is wired per agent with its allowed directories, and shows that form; a test asserts the printed text; CLAUDE.md's install paragraph and docs/quickstart.md match what is printed.

Evidence: guard-write-scope.sh with no arguments exits 0 (`[[ $# -eq 0 ]] && exit 0`), so as a settings line it guards nothing.

`.claude/tools/install.mjs` today:
```js
const HOOKS = ['session-digest.sh', 'read-log.sh', 'guard-write-scope.sh'];   // line 9
...
  if (o.mode === 'init') {                                                   // lines 65-68
    process.stdout.write('settings.json is not touched; wire the framework hooks in .claude/settings.json:\n'
      + HOOKS.map(h => '  "command": "bash .claude/hooks/' + h + '"\n').join(''));
  }
```

`.claude/settings.json` (this repo):
```json
"SessionStart": [{ "matcher": "startup|resume|clear", "hooks": [{ "type": "command",
  "command": "bash \"$CLAUDE_PROJECT_DIR/.claude/hooks/session-digest.sh\"", "timeout": 10 }]}],
"PostToolUse": [{ "matcher": "Read|mcp__codebase-memory-mcp__get_code_snippet", "hooks": [{ "type": "command",
  "command": "bash \"$CLAUDE_PROJECT_DIR/.claude/hooks/read-log.sh\"", "timeout": 5 }]}]
```

Agent frontmatter: `.claude/agents/planner.md:26` `command: bash "$CLAUDE_PROJECT_DIR/.claude/hooks/guard-write-scope.sh" docs/superpowers/plans .superpowers/sdd`; `.claude/agents/reviewer.md:24` `... guard-write-scope.sh" .superpowers/sdd`.

`.claude/tools/tests/install-cli.test.mjs:44` today: `assert.match(r.stdout, /guard-write-scope\.sh/);` (on the init run).

`examples/toy/.claude/settings.json` today wires SessionStart session-digest, PreToolUse `Write|Edit` → `bash \"$CLAUDE_PROJECT_DIR/.claude/hooks/guard-write-scope.sh\"` (no directories), and PostToolUse read-log.

CLAUDE.md lines 25-27: "It never touches the backlog, `settings.json` or anything outside `.claude/`: wiring the hooks in `settings.json` is the project's to do (init prints the hook lines)."

docs/quickstart.md lines 44-45: "`install.mjs` also prints the hook lines it did not wire; the toy's `.claude/settings.json` already wires all three, and install leaves that file as it is."

### Task 1: Print working hook lines from init

**Files:**
- Modify: `.claude/tools/install.mjs`
- Test: `.claude/tools/tests/install-cli.test.mjs`

**Interfaces:**
- Consumes: the init path of `main()`.
- Produces: init stdout ending with the exact block in Owner decisions.

- [ ] **Step 1: Write the failing test.** In install-cli.test.mjs, on the existing init run (line ~44), replace the single match with assertions: stdout contains each of the five lines of the ruled block verbatim (`includes`); no line of stdout matches `/"command":.*guard-write-scope/`; no line contains `bash .claude/hooks/` (the old bare form). Run `node --test .claude/tools/tests/install-cli.test.mjs`; it fails.
- [ ] **Step 2: Implement.** Remove `HOOKS`; print the ruled block from a constant in install.mjs for `init` only.
- [ ] **Step 3: Run the full check** (Global Constraints); it passes.
- [ ] **Step 4: Commit** `install: init prints $CLAUDE_PROJECT_DIR hook lines; guard is wired per agent (F36)`

### Task 2: Docs describe what init prints

**Files:**
- Modify: `CLAUDE.md`, `docs/quickstart.md`, `examples/toy/.claude/settings.json`
- Modify: `.claude/tools/tests/toy-example.test.mjs` (re-pin, Step 2c)
- Test: `.claude/tools/tests/toy-example.test.mjs`

**Interfaces:**
- Consumes: the printed block from Task 1.
- Produces: matching prose.

- [ ] **Step 1: CLAUDE.md** install paragraph: replace "(init prints the hook lines)" with "(init prints the session-digest and read-log lines for `settings.json`, and says guard-write-scope.sh is wired per agent in its frontmatter with the directories it may write)".
- [ ] **Step 2: docs/quickstart.md** lines 44-45: replace with "`install.mjs` also prints the two `settings.json` hook lines it did not wire (session-digest and read-log, in the `$CLAUDE_PROJECT_DIR` form) and notes that guard-write-scope.sh is wired per agent; the toy's `.claude/settings.json` already wires both, and install leaves that file as it is." 
- [ ] **Step 2b: Toy settings.** Remove the `PreToolUse` block (guard-write-scope.sh with no directories) from `examples/toy/.claude/settings.json`; keep valid JSON.
- [ ] **Step 2c: Re-pin toy-example.test.mjs.** Reduce its required-hook list from session-digest.sh, read-log.sh, guard-write-scope.sh to session-digest.sh and read-log.sh, and add `assert.doesNotMatch` with `/guard-write-scope/` on the toy `settings.json` text.
- [ ] **Step 3: Run the full check**; it passes (toy-example.test.mjs runs the quickstart block).
- [ ] **Step 4: Commit** `docs: install paragraph, quickstart and toy settings match init's hook output (F36)`
