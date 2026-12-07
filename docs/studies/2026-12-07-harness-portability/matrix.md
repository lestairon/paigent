# Harness matrix (2026-12-07)

Every web source was read on **2026-12-07** through a fetch tool that summarises pages, so a cell is only as exact as that summary. Quoted text was quoted by the summary. "unknown" means no page read said. "not documented" means the page that covers the topic says nothing about it, which is weaker than "no". Each cell ends with the key of its source.

## Sources (all accessed 2026-12-07)

| Key | Source |
|---|---|
| [cc-repo] | this repo at `a2c4722`: `.claude/agents/*.md` frontmatter, `.claude/skills/step/SKILL.md`, `examples/toy/.claude/settings.json`, `.claude/hooks/*.sh` |
| [oc-agents] | https://opencode.ai/docs/agents/ |
| [oc-perm] | https://opencode.ai/docs/permissions/ |
| [oc-skills] | https://opencode.ai/docs/skills/ |
| [oc-cmd] | https://opencode.ai/docs/commands/ |
| [oc-rules] | https://opencode.ai/docs/rules/ |
| [oc-mcp] | https://opencode.ai/docs/mcp-servers/ |
| [oc-plug] | https://opencode.ai/docs/build/plugins/server/ |
| [pi-readme] | https://raw.githubusercontent.com/earendil-works/pi/refs/heads/main/packages/coding-agent/README.md (`github.com/badlogic/pi-mono` redirects to `earendil-works/pi`) |
| [pi-ext] | https://raw.githubusercontent.com/earendil-works/pi/refs/heads/main/packages/coding-agent/docs/extensions.md |
| [pi-skills] | https://github.com/badlogic/pi-mono/blob/main/packages/coding-agent/docs/skills.md |
| [pi-sub] | https://github.com/badlogic/pi-mono/tree/main/packages/coding-agent/examples/extensions/subagent |
| [omp-readme] | https://github.com/can1357/oh-my-pi/blob/main/README.md |
| [omp-hooks] | https://raw.githubusercontent.com/can1357/oh-my-pi/refs/heads/main/docs/hooks.md |
| [omp-task] | https://raw.githubusercontent.com/can1357/oh-my-pi/refs/heads/main/docs/task-agent-discovery.md |
| [omp-mcp] | https://raw.githubusercontent.com/can1357/oh-my-pi/refs/heads/main/docs/mcp-config.md |
| [omp-ctx] | https://raw.githubusercontent.com/can1357/oh-my-pi/refs/heads/main/docs/context-files.md |
| [omp-skills] | https://raw.githubusercontent.com/can1357/oh-my-pi/refs/heads/main/docs/skills.md |
| [cx-hooks] | https://learn.chatgpt.com/docs/hooks (`developers.openai.com/codex/hooks` 308-redirects here) |
| [cx-sub] | https://learn.chatgpt.com/docs/agent-configuration/subagents |
| [cx-skills] | https://learn.chatgpt.com/docs/build-skills |
| [cx-agents] | https://learn.chatgpt.com/docs/agent-configuration/agents-md |
| [gm-hooks] | https://geminicli.com/docs/hooks/ |
| [L-pi], [L-cx] | local: superpowers 7.0.2 `skills/using-superpowers/references/pi-tools.md`, `codex-tools.md` (plugin cache) |

Harness identities, checked first:
- **OpenCode**: opencode.ai, docs v2 schema.
- **pi**: Mario Zechner's pi coding agent, now at `earendil-works/pi`. Its README says it "skips features like sub-agents and plan mode" [pi-readme].
- **oh-my-pi** (`omp`): `can1357/oh-my-pi`, an MIT fork of pi (npm `@oh-my-pi/pi-coding-agent`) [omp-readme].
- **Codex CLI**: OpenAI [cx-*].
- **Gemini CLI**: dropped. Its own page says it "was replaced by Antigravity CLI on June 18th, 2026" [gm-hooks].

## Rows: what the adapter actually needs

| Need (where the adapter uses it) | Claude Code | OpenCode | pi | oh-my-pi | Codex CLI |
|---|---|---|---|---|---|
| **1. Subagent spawn by type** (`/step` spawns the four roles) | Yes: `.claude/agents/*.md`, spawned by type with the Agent tool [cc-repo] | Yes: `.opencode/agents/<name>.md`, `mode: subagent`, the `subagent` tool; the parent's `{action: "subagent", resource: "<id>"}` rule gates which ones [oc-agents][oc-perm] | **Not in core** [pi-readme]. The example extension reads `.pi/agents/*.md` and runs each one as its own `pi` process [pi-sub]; `pi-subagents` package [L-pi] | Yes: `.omp/agents/*.md`, the `task` tool's `agent` field. `.claude/agents` and `.codex/agents` are "intentionally skipped" [omp-task] | Yes: one TOML per agent in `.codex/agents/` [cx-sub]; `spawn_agent` with `agent_type`, `multi_agent = true` [L-cx] |
| **2. Model per spawn** (every spawn passes `model`, SKILL.md:23) | Yes, `model` on each spawn [cc-repo] | **Agent file only**: "A subagent uses its configured model, or inherits the parent session's model when none is configured"; a per-call override is not documented [oc-agents]. Workaround: one file per tier | Agent file `model:` [pi-sub]; per call: unknown | Agent file `model`; `task.perCallModel` defaults to `off`, so "a call that passes `model` fails preflight" [omp-task] | Agent file `model`, `model_reasoning_effort` [cx-sub]; `spawn_agent` accepts `model` [L-cx] |
| **3. Tool restriction per agent** | `tools:` frontmatter [cc-repo] | ordered `permissions` per agent, "The last matching rule wins" [oc-agents][oc-perm] | `tools:` in the example's frontmatter [pi-sub] | `tools`, `spawns` frontmatter [omp-task] | coarse: `features.shell_tool` etc. can be set false; "Subagents inherit the parent turn's current sandbox and approval settings" [cx-sub] |
| **4. Per-agent write scope** (`guard-write-scope.sh` in the planner's and reviewer's frontmatter) | PreToolUse hook in the agent's frontmatter [cc-repo] | **Native, no hook**: the `edit` resource is the "Target path for `edit`, `write`, and `patch`", e.g. `{ "action": "edit", "resource": "packages/docs/*.mdx", "effect": "allow" }`, under `agents.<id>.permissions` [oc-perm] | unknown: `tool_call` can block (`{ block: true, reason }`), but its payload is `toolName`, `toolCallId`, `input`, with no agent identity [pi-ext]. A per-process extension for each subagent is possible but unverified | **not documented**: no frontmatter field restricts write paths [omp-task]; the `tool_call` payload names no agent [omp-hooks] | **no**: the PreToolUse input is `turn_id`, `tool_name`, `tool_use_id`, `tool_input` and the common fields, with no `agent_type`; only SubagentStart/Stop match on `agent_type` [cx-hooks] |
| **5. SessionStart hook** (`session-digest.sh`) | yes, `settings.json` [cc-repo] | unknown: the v2 server-plugin events read (`fork`, `prompt`, `context`, …) include no session start [oc-plug] | `session_start` [pi-ext] | `session_start` (`.omp/hooks/pre|post/*.ts`) [omp-hooks] | `SessionStart` (`.codex/hooks.json`, trusted projects only) [cx-hooks] |
| **6. Hook after a file Read** (`read-log.sh`) | PostToolUse(Read) [cc-repo] | plugin `tool.execute.after` [oc-plug] | `tool_result` after every tool, incl. `read` [pi-ext] | `tool_result`; the doc's example checks `toolName !== "read"` [omp-hooks] | `PostToolUse`; a built-in read tool name is not stated [cx-hooks] |
| **7. Skill/command with allowed-tools** (`/step`; `!`-command preflight) | both [cc-repo] | skills in `.opencode/skills/<id>/SKILL.md` **and `.claude/skills`**, no allowed-tools field (the `skill` permission instead) [oc-skills]; commands `.opencode/commands/*.md`, "Shell blocks run … outside the agent's tool permission flow" [oc-cmd] | `.agents/skills`, `/skill:name`; `allowed-tools` "parsed but ignored by Pi" [pi-skills] | skills from `.omp`, **`.claude/skills`**, `.codex/skills`, `.opencode/skills`, `.agents`; allowed-tools unknown [omp-skills] | `.agents/skills` `SKILL.md` + `agents/openai.yaml`; allowed-tools unknown [cx-skills] |
| **8. MCP and tool naming** (graph and fff names spelled `mcp__s__t`) | `mcp__<server>__<tool>` [cc-repo] | yes, `<server>_<tool>`; "Code Mode is the default", grouping MCP tools as `tools.<server>.<tool>(...)`; built-ins and shell are not mentioned [oc-mcp][oc-perm] | yes, `builtin:mcp`, `pi.registerMcpServer`; naming unknown [pi-ext] | yes, `.omp/mcp.json`, also `.mcp.json`/`.claude`/`.codex` configs; naming unknown [omp-mcp][omp-ctx] | yes, `mcp__<server>__<tool>` [cx-hooks]; agents inherit the parent's servers [cx-sub] |
| **9. Project-dir variable** | `CLAUDE_PROJECT_DIR` [cc-repo] | none stated; plugin `ctx.location.directory` [oc-plug] | none; `ctx.cwd` [pi-ext] | none; hook `cwd` [omp-hooks] | none; hooks "run with the session `cwd`", `git rev-parse --show-toplevel` suggested [cx-hooks] |
| **10. Instruction file** | `CLAUDE.md` [cc-repo] | `AGENTS.md`; "In any directory without an `AGENTS.md`, OpenCode reads `CLAUDE.md` instead" [oc-rules] | `AGENTS.md` context files [pi-ext] | `.omp/AGENTS.md`, `AGENTS.md`, **`CLAUDE.md`**, `.claude/CLAUDE.md`; task subagents skip AGENTS.md [omp-ctx] | `AGENTS.md`, `AGENTS.override.md`, configured fallbacks [cx-agents] |
| **11. Scripting model in the agent prompts** (`tools.<name>(input)`, `$`, `Poll`) | **Only in the REPL tool scripting model** of the session that runs it. No agent lists `REPL` in `tools:`; README and quickstart never name it (`git grep REPL`: 0 hits) [cc-repo] | no equivalent for built-ins; Code Mode covers MCP tools only [oc-mcp] | no [pi-ext] | no (a Python/eval kernel, a different API) [omp-readme] | no [cx-hooks] |

Gemini CLI, one cell: `GEMINI_PROJECT_DIR`, with the alias `CLAUDE_PROJECT_DIR` "Provided for compatibility" [gm-hooks].

## Row 12: the codebase-memory MCP (the same class of dependency)

Every column supports MCP (row 8), so the server attaches anywhere. Three things are Claude Code specific [cc-repo]:
1. The names `mcp__codebase-memory-mcp__*` are spelled out in the planner's and reviewer's `tools:`, in their prompts and in `/step`'s `allowed-tools`. OpenCode would spell them `codebase-memory-mcp_search_graph` [oc-perm].
2. `/step` §1 (SKILL.md:17-19) calls `index_status` and **stops** when the project is not indexed.
3. Only the planner and the reviewer use it. The saboteur and the implementer read the planner's `### Context`.

Without it, `/step` does not start. A graph-optional mode could fall back to grep (the planner already lists `mcp__fff__*`, `Grep`, `Glob`). The cost to plan quality and tokens is unmeasured.

## Row 13: measures (not in the brief; found)

`close-measures.mjs` and `step-measures.mjs` read Claude Code transcripts: `~/.claude/projects/<checkout>/<session>/subagents/*.jsonl` and their `.meta.json` (close-measures.mjs:2-6, 42). The tokens cell of a cost row is "the spawn's final context size as the harness reports it" (SKILL.md §4 item 4). Elsewhere these exit 1 ("not recorded"). That is graceful, but every efficiency figure is lost [cc-repo].

## Reading the matrix

- **The rows that tell the harnesses apart are 2 and 4.** OpenCode is the only non-Claude column with documented native per-agent write scope, and its row 2 gap has a mechanical workaround (one generated file per tier). Row 4 is "no" for Codex, "not documented" for oh-my-pi and "unknown" for pi. pi also lacks row 1 in its core.
- **Row 11 is the deepest lock-in, and it is narrower than "Claude Code".** It is Claude Code running the REPL tool scripting model.
- **Rows 7 and 10 are cheap for OpenCode and oh-my-pi:** both read `.claude/skills` and `CLAUDE.md` as they are.
