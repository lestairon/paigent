# Harness contract

The pipeline has three layers. The core (`.claude/core/`) is Node scripts that use built-ins only and is harness-neutral. This contract states what any harness must provide to run the rest. An adapter, one per harness, meets the contract with agent files, hook or plugin wiring and an orchestrator entry. Claude Code is the only adapter today; OpenCode is the next (F43).

## What a harness must provide

### C1. Spawn

- **Needs:** start a named role (planner, implementer, reviewer, saboteur) with a prompt and a model tier, without blocking.
- **Needs:** completion is seen through the marker and report files that `spawn-wait.mjs` polls, not through a harness callback.
- **Required:** yes.
- **Claude Code:** the Agent tool, called with the agent file's name.
- **Claude Code:** the frontmatter `model:` is the default, and the orchestrator sets the model per spawn.

### C2. Write scope

- **Needs:** a role writes only under named directories: the planner under the plans and ledger directories, the reviewer under the ledger directory.
- **Needs:** the directories come from `.claude/paths.json`, named in agent files as `@plans`, `@specs` and `@ledger`.
- **Required:** yes.
- **Claude Code:** `guard-write-scope.sh` is a PreToolUse hook (matcher `Write|Edit`) in the agent's own frontmatter, with the tokens as its arguments.

### C3. Tool scope

- **Needs:** per role, a choice of read-only, shell and write.
- **Needs:** the planner reads and writes and has no shell.
- **Needs:** the implementer reads, writes and runs a shell.
- **Needs:** the reviewer reads, runs a shell and writes its ledger.
- **Needs:** the saboteur reads and runs a shell.
- **Required:** yes.
- **Claude Code:** the frontmatter `tools:` list.

### C4. Session digest

- **Needs:** the backlog digest (`node .claude/tools/backlog-check.mjs --summary`, then `preflight.mjs --quiet`) reaches the orchestrator at session start.
- **Required:** optional.
- **Claude Code:** `session-digest.sh` is a SessionStart hook (matcher `startup|resume|clear`) in `settings.json`.
- **Without it:** the orchestrator runs the digest as its first command.

### C5. Read log

- **Needs:** after each file or snippet read, one line of numbers and paths is appended to `.claude/.cache/reads.jsonl`.
- **Required:** optional.
- **Claude Code:** `read-log.sh` is a PostToolUse hook. The shipped script's matcher is `Read|mcp__codebase-memory-mcp__get_code_snippet`; `install.mjs` prints `Read`.
- **Without it:** read measures are not recorded.

### C6. Code search

- **Needs:** the codebase-memory graph when it is present, else text search.
- **Needs:** the planner and the reviewer fall back to text search on their own (F41).
- **Required:** yes for text search; the graph is optional.
- **Claude Code:** MCP tools named `mcp__<server>__<tool>` in frontmatter, plus Grep and Glob.
- **Claude Code:** tool names are spelled by the harness, so they belong to the adapter.

### C7. Shell

- **Needs:** run `node` on the tools and `git` in the project root.
- **Required:** yes.
- **Claude Code:** the Bash tool, with the project root in `CLAUDE_PROJECT_DIR`.
- **No project-dir variable:** an adapter with no project-dir variable starts the tools from the project root, and the tools that need the root find it themselves.
- **No project-dir variable:** `check-record.mjs`, `run-marker.mjs` and the per-task scripts (`.claude/tools/sdd/repo.ts`) use `git rev-parse --show-toplevel`.
- **No project-dir variable:** `guard-write-scope.sh` falls back to two directories above its own path.
- **No project-dir variable:** `read-log.sh` falls back to the hook payload's `cwd`.
- **No project-dir variable:** `step-measures.mjs` takes `--root`, default the current directory.

### C8. Prompt dialect

- **Needs:** how a role acts on its tools: batching, failing loudly, keeping big output out, waiting on long commands.
- **Required:** yes.
- **Claude Code:** the REPL tool scripting model (one JavaScript script per turn: `tools.<name>`, `$`, `Poll`), written in each agent's fragment.

## Prompt fragments

- Each role prompt is shared text plus one per-harness fragment.
- The fragment is fenced by two marker lines, each with a blank line before and after it:

~~~text

<!-- harness:claude-code begin -->

**Working in scripts.** ...

<!-- harness:claude-code end -->

~~~

- The shared text names no harness tool syntax.
- `.claude/tools/tests/harness-neutral-text.test.mjs` checks the shared text with the patterns in `.claude/tools/lib/harness-fragment.mjs`.
- A harness's fragment starts with `**Working in scripts.**`.
- A fragment keeps the anchors the shared text names: `**No idle past the cache.**` (implementer, reviewer, saboteur), which holds the braced, exit-marked form of a long command.
- The reviewer's fragment also keeps the scratchpad rule that the reviewer's opening line points to.
- An adapter's installer replaces the block between the markers.
- Agent frontmatter is replaced whole.

## Adapter-owned parts

- Agent frontmatter: `tools:`, `model:` and `hooks:`.
- The prompt fragments.
- Hook or plugin wiring.
- The orchestrator entry.
- The `/step` skill is Claude Code prose today and uses the same REPL idioms.
- F15 (state-machine `/step`, planned) moves the skill's control flow into code. After it, an adapter's orchestrator only asks the state machine for the next action, spawns (C1) and waits on the marker.
- Until F15 lands, a second adapter must carry its own orchestrator text.

## Measures

- `close-measures.mjs` and `step-measures.mjs` read Claude Code session transcripts for tokens, durations and spawn counts.
- The transcripts are `~/.claude/projects/<checkout>/<session>.jsonl` and `<session>/subagents/*.jsonl` with their `.meta.json`.
- The orchestrator and transcript measures count REPL and Poll calls.
- On another harness they find no transcript and exit 1: not recorded.
- Read measures need C5.

## Conformance checklist

- [ ] C1: the orchestrator can spawn the planner, implementer, reviewer and saboteur by name at a chosen model tier, and goes on before the spawn ends.
- [ ] C2: a planner spawn cannot write outside the plans and ledger directories, and a reviewer spawn cannot write outside the ledger directory.
- [ ] C3: the planner has no shell, and the saboteur cannot write files.
- [ ] C4: the backlog digest reaches the orchestrator at session start, or the orchestrator runs it as its first command.
- [ ] C5: a read by an agent appends one line to `.claude/.cache/reads.jsonl`, or the step's read measures say not recorded.
- [ ] C6: the planner and the reviewer can search the code by text, and use the graph when it is indexed.
- [ ] C7: an agent can run `node .claude/tools/backlog-check.mjs --check` and `git status` in the project root.
- [ ] C8: each generated agent has exactly one fragment for the harness, starting `**Working in scripts.**` and keeping the anchors the shared text names.
- [ ] The harness-neutral test passes on the adapter's generated agents.
