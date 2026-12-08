# OpenCode Adapter Implementation Plan

**Goal:** `install.mjs` can emit an OpenCode adapter into a project: one OpenCode agent per role and model tier, with path-limited write permissions; a `/step` command; and a plugin that does the session digest and the read log. The docs name OpenCode as a supported harness, and a trial-log template is ready for the live quickstart run.
**Architecture:** The adapter's sources sit in `.claude/adapters/opencode/`: four prompt fragments, the `/step` command and the plugin. They are shipped by the manifest and never loaded by Claude Code. A pure generator, `.claude/tools/lib/opencode-adapter.mjs`, builds each `.opencode/agents/<role>-<tier>.md` from the shipped agent file. It swaps the frontmatter for OpenCode's and the `harness:claude-code` fragment for the `harness:opencode` one, using `harness-fragment.mjs`, and it resolves the write globs from the target's `.claude/paths.json`. It also returns the command and plugin files unchanged. `install.mjs init|sync --harness opencode [--model <tier>=<provider/model>]` writes those generated files through the same `planInstall` path and the same lock, with `harness` and `models` recorded in the lock, so `sync` regenerates them and removes stale ones. Writes outside `.claude/` are allowed only under `.opencode/agents/`, `.opencode/commands/` and `.opencode/plugins/`. The `/step` command is a thin entry: it runs the root, configuration-gate and digest shell blocks, then loads the shipped `step` skill with a translation table from Claude Code idioms to OpenCode ones. F15 is not done, so there is no state machine to call.
**Tech Stack:** Node built-ins (ESM, `node:test`), Markdown, an OpenCode plugin as a plain ES module (no npm dependency).
**Spec:** docs/studies/2026-12-07-harness-portability/study.md §4, §5.1, §5.3, §5.5, §5.6
**Backlog item:** F43 (F37 › F43)

## Owner decisions
- 2026-12-07 — ruled option (b), see F43 Decisions — **The live quickstart run on OpenCode cannot be verified by an agent in this environment.** The Done-when clause "a fresh session completes the quickstart on OpenCode with the friction logged" needs OpenCode installed, a signed-in provider and a full `/step T1` run on the toy. The run is paid and takes a long time, and nothing here shows that OpenCode is installed. This plan builds and tests every mechanical clause: the emitted agents, command and plugin; a toy install with `--harness opencode`; and the README. Task 6 writes `docs/opencode-trial.md`, the log the run fills in. The owner chooses one of two options. (a) The owner, or a fresh session the owner starts, runs the quickstart's OpenCode section before merge and fills in `docs/opencode-trial.md`; F43 waits for that. (b) Recommended: F43 merges on the mechanical clauses. The live run becomes the judgment of F38, which has the same wording ("a fresh session given only the README, completes the quickstart on a harness other than Claude Code … the friction points are logged") and already `depends: [F43]`. F43's Decisions record that the clause moved. Cost if (b) is wrong: an adapter defect is found at F38 rather than before this merge, and it is fixed in a follow-up step.
- 2026-12-07 — owner — "Just run F43": planned whole, against `main` at fd1a5d2. F40, F41 and F42 are closed. F15 (state-machine `/step`) is not done, so the OpenCode orchestrator carries its own text (contract: "Until F15 lands, a second adapter must carry its own orchestrator text"). See the `/step` command ruling below.
- 2026-12-07 — ruling (planner) — **Plan whole, no split.** Every part is the OpenCode adapter: fragments, command, plugin, generator, install flag and docs. They are tested together by the generator and install tests, and no outside work needs one part on `main` before the rest. Guarded scope is none (`.claude/rules/guarded-scope.md` is absent). The installer change is in the same responsibility, because it is the only way the adapter reaches a project.
- 2026-12-07 — ruling (planner) — **Install may write outside `.claude/`, but only generated OpenCode files.** Install writes them only under `.opencode/agents/`, `.opencode/commands/` and `.opencode/plugins/`, and only when `--harness opencode` is given or the lock records `"harness": "opencode"`. The generated files are listed in the lock's `files` with the copied ones, so `sync` overwrites them and deletes stale ones by the same rules as the copied files. `frameworkFiles` still lists `.claude/` only, so the manifest cannot reach `.opencode/`. An install without the flag behaves byte for byte as today, and the existing install tests stay unedited. CLAUDE.md's install line says so. Cost if wrong: one prefix list in `lib/install.mjs`.
- 2026-12-07 — ruling (planner) — **Agents: role × tier, tiers `opus` and `sonnet`.** SKILL.md §4's model table uses only `opus` and `sonnet` (`fable` "never … unless the owner asks"). OpenCode sets the model in the agent file only (matrix row 2), so the generator writes 8 files: `planner-opus`, `planner-sonnet`, `implementer-opus`, `implementer-sonnet`, `reviewer-opus`, `reviewer-sonnet`, `saboteur-opus` and `saboteur-sonnet`. Model ids are OpenCode `provider/model` strings. `DEFAULT_MODELS` in the generator is `{ opus: 'anthropic/claude-opus-4-5', sonnet: 'anthropic/claude-sonnet-4-5' }`. `--model <tier>=<provider/model>` overrides one tier (repeatable), and the lock's `models` keeps the overrides for `sync`. Cost if wrong: one constant, or one flag at install.
- 2026-12-07 — ruling (planner) — **OpenCode schema details are assumptions, isolated in one function each.** Every OpenCode fact here comes from the study's matrix, which was "read … through a fetch tool that summarises pages" (docs v2 schema). Study §7: "OpenCode's SessionStart … and the per-call model in OpenCode are **unknown**". The agent frontmatter (`mode: subagent`, `model:`, an ordered `permissions:` list of `{ action, resource, effect }` where "The last matching rule wins") is built by one generator function, `agentFrontmatter`. The plugin's hook names (`tool.execute.before`, `tool.execute.after`) and argument shapes are in one file. The trial log (Task 6) has a row for each assumption. The implementer does not fetch docs or install OpenCode. Cost if wrong: that one function, found at the trial.
- 2026-12-07 — ruling (planner) — **The `/step` command is a thin entry over the shipped skill.** OpenCode reads `.claude/skills` (matrix row 7), so the command does not copy SKILL.md's 716 lines. It runs three shell blocks: the project root (`git rev-parse --show-toplevel`, standing in for `${CLAUDE_PROJECT_DIR}`), the configuration gate (`preflight.mjs --quiet --exit-zero`) and the digest (`backlog-check.mjs --summary`). Then it tells the session to load the `step` skill and follow it through a translation table. Agent spawn with `model` becomes the subagent tool with agent `<role>-<tier>`. REPL scripts, `$`, `.nothrow()`, `.timeout()` and `Poll` become one shell call per command, with the exit code read directly. MCP names `mcp__<server>__<tool>` become `<server>_<tool>`. `allowed-tools` becomes OpenCode's permission prompts. Measures that find no transcript are recorded as "not recorded". C1's "without blocking" is **unverified** on OpenCode: the table says that after the subagent call returns, spawn-wait is run once with the same arguments and returns at once when the marker exists. Cost if wrong: one command file. After F15 it shrinks to "ask the state machine".
- 2026-12-07 — ruling (planner) — **The plugin delivers the digest through the after-tool hook.** The v2 plugin events read for the study include no session start (matrix row 5, "unknown"). The plugin appends the output of `.claude/hooks/session-digest.sh` once per session id to the first tool result that session sees (`output.output`), separated by a `--- backlog digest ---` line. This uses only the hook the matrix confirms (row 6). The `/step` command's digest block is the C4 fallback ("the orchestrator runs it as its first command"), so `/step` never depends on the plugin. A subagent session also gets the digest once (at most 11 lines). Cost if wrong: one branch of the plugin.
- 2026-12-07 — ruling (planner) — **The plugin maps OpenCode events onto `readRow`'s Claude Code payload; `read-log.mjs` is not edited.** `read` becomes `tool_name: 'Read'` with `file_path` from `args.filePath` (or `args.file_path`), and `offset`/`limit` pass through. `codebase-memory-mcp_get_code_snippet` becomes `'mcp__codebase-memory-mcp__get_code_snippet'` with `qualified_name` from its args. Args are captured in `tool.execute.before` by `callID`, because the after-hook's input may not carry them. The row goes to `logPath(directory)`, the main checkout's `.claude/.cache/reads.jsonl`. Cost if wrong: the map in one file.
- 2026-12-07 — ruling (planner) — **Write globs cover worktrees.** For each allowed directory `<d>` (resolved at install from the target's `.claude/paths.json` with `artifactPaths`), the permissions are `edit * deny`, then `edit <d>/** allow` and `edit .worktrees/*/<d>/** allow`. This matches `guard-write-scope.sh`, which also allows "the same directory of a task worktree one level under <project>/.worktrees/". Whether OpenCode matches the resource against a project-relative or an absolute path is unverified and is one trial-log row. Cost if wrong: the glob form in `agentFrontmatter`.
- 2026-12-07 — ruling (planner) — README "Known limits" keeps the substring `**Tied to Claude Code.**`, which `graph-optional-text.test.mjs` pins. The entry gains a sentence that the OpenCode adapter is generated but its live run is pending. The quickstart's OpenCode section uses `text` fences, never `sh`, because `toy-example.test.mjs` requires exactly one `sh` block.

## Global Constraints
- Full check before each commit, from the worktree root, must exit 0: `node .claude/tools/backlog-check.mjs --check && node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-12-07-opencode-adapter.md && node --test '.claude/core/tests/*.test.mjs' && node --test '.claude/tools/tests/*.test.mjs'`.
- `node .claude/tools/preflight.mjs --quiet` stays outside the full check, because it fails on `main` (F39-D2).
- Node built-ins only, no npm package, no type casts. The plugin is a plain ES module, `.js` with ESM syntax. Node 22.18+ detects it, and OpenCode loads `.js` plugins.
- Do not edit `.claude/agents/*.md`, `.claude/skills/step/SKILL.md`, `.claude/hooks/*`, `.claude/tools/lib/read-log.mjs`, `.claude/tools/lib/harness-fragment.mjs`, `.claude/core/`, any backlog item, or any existing test file except the ones a task names.
- An OpenCode fragment or the command must not contain a `harness:claude-code` marker. The shipped set stays generic (`shipped-generic.test.mjs` scans `.claude/adapters/` once the manifest includes it).
- No task installs OpenCode, fetches web pages or starts an OpenCode session. Every OpenCode syntax detail comes from `### Context` (the matrix), and Task 6's trial log lists each detail as an assumption to check.
- README keeps its five `## ` headings (`readme.test.mjs`), every relative link resolving, the `- **Prerequisites for` bullet in `## Harnesses`, and the Harnesses words `harness-contract-text.test.mjs` pins. `docs/harness-contract.md` keeps every C1–C8 `- **Claude Code:**` line and every word that test pins.

## Review Focus
- Write scope (C2): each generated planner and reviewer file denies `edit *` first and then allows only its directories, in the plain and the `.worktrees/*/` form, resolved from a non-default `.claude/paths.json` in a test. Saboteur files deny all edits. Planner files deny the shell. No generated agent may spawn subagents.
- The generated agent body is the shipped agent's shared text byte for byte, with only the fragment block swapped. `harnessSyntaxHits` over the generated file's shared and fragment lines is empty (the contract's last checklist line).
- The install change cannot touch a path outside `.opencode/{agents,commands,plugins}/` or `.claude/`. Without `--harness`, the output and lock are as today. With it, `sync` deletes a generated file that the new generation no longer emits.
- The plugin never throws and never blocks a tool. A failing digest script or a missing lib leaves the output unchanged and writes no row.
- The command's translation table covers every Claude Code idiom SKILL.md uses: the Agent tool with `model`, `${CLAUDE_PROJECT_DIR}`, `.nothrow()`, `.timeout(`, `Poll`, `async_launched`, `mcp__`, `allowed-tools`, the `!` gate line and the transcript measures.

## Deferred records
- F42-D1 — taken — Task 6
- F42-D2 — taken — Task 4
- F23-D1 — left — deferred-backfill core-path expansion; this step adds `lib/opencode-adapter.mjs` and meets it only by sharing `.claude/tools/lib/` and `.claude/tools/tests/`
- F24-D1 — left — unit-pane world prefixes are backlog-view work; meets only by sharing `.claude/tools/lib/`
- F24-D2 — left — shipped-generic.test.mjs is not edited; meets only by sharing `.claude/tools/tests/`
- F25-D1 — left — preflight's guarded-scope requirement is preflight-rules work; CLAUDE.md is edited only in its install paragraph
- F34-D2 — left — a dead variable in study-refs.test.mjs, not edited; meets only by sharing `.claude/tools/tests/`
- F35-D1 — left — preflight-installed.test.mjs temp cleanup, not edited; meets only by sharing `.claude/tools/tests/`
- F39-D2 — left — preflight's false findings on main are a separate defect; this step edits install.mjs beside it and adds none
- F40-D1 — left — close-measures/snapshot duplication, unrelated; meets only by sharing `.claude/tools/`
- F7-D1 — left — research-plan-keys.md intro; meets only by sharing `docs/`

### Context
graph: present (codebase-memory indexed), but it excludes `.claude/`; every `.claude/` file below was read with text search.

#### The item and the criterion
~~~text
---
id: F43
title: "OpenCode adapter"
kind: step
status: planned
parent: F37
order: 86
spec: docs/studies/2026-12-07-harness-portability/study.md
depends: [F40, F41, F42]
---
## Evidence
- 2026-12-07 — proposed by the harness-portability study; [study.md](docs/studies/2026-12-07-harness-portability/study.md)

## Decisions

## Scope
Done when: install emits OpenCode agents (one per model tier, with path-limited write permissions), a /step command and a session-digest and read-log plugin; a fresh session completes the quickstart on OpenCode with the friction logged; README "Try it" names OpenCode.
~~~
F38 (criterion, `depends: [F43]`): "Met when: One outside person, or a fresh session given only the README, completes the quickstart on a harness other than Claude Code (OpenCode first); the friction points are logged". F37 umbrella: "Done when: every child is closed and F38 is judged".

#### Study §5.3 (the spec for this step)
~~~text
### 5.3 Minimum viable second harness: OpenCode

- C2 is native: per-agent `edit` rules with path globs, so no hook script is needed [M row 4].
- C1 and C3 are native (`mode: subagent` agent files, `subagent` permission, per-agent rules).
- It reads `.claude/skills`, and `CLAUDE.md` when there is no `AGENTS.md`, so the shipped layout mostly loads as is.
- Gaps:
  - Model per spawn: generate one agent file per tier, e.g. `implementer-sonnet` and `implementer-opus`.
  - SessionStart in docs v2: unknown, so C4 falls back to a first command.
  - MCP names differ, which fits a generated tool list.
  - No REPL: the C8 fragment must be plain tool use.
~~~
§5.5 P5: "install can emit `.opencode/agents/*` (per tier, with `permissions` for write scope), a command for `/step`, and a plugin for the digest and read log. The quickstart is completed on OpenCode by a fresh session, with friction logged". §5.6: "**\"Try it\"**: after P5, add an OpenCode line pointing to the same quickstart." §7: "No harness other than Claude Code was installed or run. Every [M] cell comes from documentation read through a summarising fetch … OpenCode's SessionStart, pi's per-agent write scope and the per-call model in OpenCode are **unknown**, not \"no\"."

#### Matrix, OpenCode column (docs/studies/2026-12-07-harness-portability/matrix.md; docs v2 schema, read through a summarising fetch on 2026-12-07)
~~~text
**1. Subagent spawn by type** (`/step` spawns the four roles) — OpenCode: Yes: `.opencode/agents/<name>.md`, `mode: subagent`, the `subagent` tool; the parent's `{action: "subagent", resource: "<id>"}` rule gates which ones [oc-agents][oc-perm]
**2. Model per spawn** (every spawn passes `model`, SKILL.md:23) — OpenCode: **Agent file only**: "A subagent uses its configured model, or inherits the parent session's model when none is configured"; a per-call override is not documented [oc-agents]. Workaround: one file per tier
**3. Tool restriction per agent** — OpenCode: ordered `permissions` per agent, "The last matching rule wins" [oc-agents][oc-perm]
**4. Per-agent write scope** (`guard-write-scope.sh` in the planner's and reviewer's frontmatter) — OpenCode: **Native, no hook**: the `edit` resource is the "Target path for `edit`, `write`, and `patch`", e.g. `{ "action": "edit", "resource": "packages/docs/*.mdx", "effect": "allow" }`, under `agents.<id>.permissions` [oc-perm]
**5. SessionStart hook** (`session-digest.sh`) — OpenCode: unknown: the v2 server-plugin events read (`fork`, `prompt`, `context`, …) include no session start [oc-plug]
**6. Hook after a file Read** (`read-log.sh`) — OpenCode: plugin `tool.execute.after` [oc-plug]
**7. Skill/command with allowed-tools** (`/step`; `!`-command preflight) — OpenCode: skills in `.opencode/skills/<id>/SKILL.md` **and `.claude/skills`**, no allowed-tools field (the `skill` permission instead) [oc-skills]; commands `.opencode/commands/*.md`, "Shell blocks run … outside the agent's tool permission flow" [oc-cmd]
**8. MCP and tool naming** (graph and fff names spelled `mcp__s__t`) — OpenCode: yes, `<server>_<tool>`; "Code Mode is the default", grouping MCP tools as `tools.<server>.<tool>(...)`; built-ins and shell are not mentioned [oc-mcp][oc-perm]
**9. Project-dir variable** — OpenCode: none stated; plugin `ctx.location.directory` [oc-plug]
**10. Instruction file** — OpenCode: `AGENTS.md`; "In any directory without an `AGENTS.md`, OpenCode reads `CLAUDE.md` instead" [oc-rules]
**11. Scripting model in the agent prompts** (`tools.<name>(input)`, `$`, `Poll`) — OpenCode: no equivalent for built-ins; Code Mode covers MCP tools only [oc-mcp]
Row 12: "OpenCode would spell them `codebase-memory-mcp_search_graph` [oc-perm]."
Sources: [oc-agents] https://opencode.ai/docs/agents/ · [oc-perm] https://opencode.ai/docs/permissions/ · [oc-skills] https://opencode.ai/docs/skills/ · [oc-cmd] https://opencode.ai/docs/commands/ · [oc-plug] https://opencode.ai/docs/build/plugins/server/
~~~
Row 8 also says MCP "Code Mode is the default", grouping MCP tools as `tools.<server>.<tool>(...)`. An OpenCode fragment names MCP tools only as `<server>_<tool>`: that spelling has no `mcp__`, and it avoids the `tools-call` pattern.

#### docs/harness-contract.md (F42), the parts this step builds on
~~~text
# Harness contract

The pipeline has three layers. The core (`.claude/core/`) is Node scripts that use built-ins only and is harness-neutral. This contract states what any harness must provide to run the rest. An adapter, one per harness, meets the contract with agent files, hook or plugin wiring and an orchestrator entry. Claude Code is the only adapter today; OpenCode is the next (F43).
…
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
~~~
The C1–C8 bodies (each `### C<n>. <Name>` with `- **Needs:**`, `- **Required:**`, `- **Claude Code:**` lines; C4 and C5 also `- **Without it:**`; C7 has `- **No project-dir variable:**` lines) are in the file. F42-D1: the Measures line "On another harness they find no transcript and exit 1: not recorded." is wrong: they exit 2 when the transcript directory is absent (the usual case on another harness).

#### tests that pin doc text
- `harness-contract-text.test.mjs`: C1–C8 headings in order, each with `- **Needs:**`, `- **Required:** (yes|optional)`, `- **Claude Code:**`; `## ` headings `What a harness must provide`, `Prompt fragments`, `Adapter-owned parts`, `Measures`, `Conformance checklist` (≥ 8 `- [ ] ` items); the contract includes the claude-code markers, `harness-neutral-text.test.mjs`, `**Working in scripts.**`, `**No idle past the cache.**`, `spawn-wait.mjs`, `guard-write-scope.sh`, `session-digest.sh`, `read-log.sh`, `CLAUDE_PROJECT_DIR`, `git rev-parse --show-toplevel`, `F15`, `close-measures.mjs`, `step-measures.mjs`, `not recorded`; README `## Harnesses` includes `](docs/harness-contract.md)`, `close-measures.mjs`, `step-measures.mjs`, `~/.claude/projects`, `read-log.sh`, `REPL`, `OpenCode`, `not recorded` and a line starting `- **Prerequisites for`.
- `readme.test.mjs`: headings `Thesis`, `Principles`, `Harnesses`, `Known limits`, `Licence`; seven Principles; every relative link exists; a DENY pattern of project words.
- `graph-optional-text.test.mjs`: README includes `**Tied to Claude Code.**` and not `Tied to Claude Code and one add-on`.
- `toy-example.test.mjs` `quickstartCommands`: `assert.equal(fences.length, 1, 'docs/quickstart.md needs exactly one sh block …')` over `/^```sh[ \t]*$/gm`.

README now (`## Try it` and the Harnesses support line):
~~~text
## Try it

- [`docs/quickstart.md`](docs/quickstart.md) takes a sample project from a bare copy to one backlog item merged with `/step`. The setup is a few shell commands; the `/step` run is agents working and takes as long as that takes.
- [`examples/toy/`](examples/toy/) is that sample project.

The quickstart's commands live there and are not repeated here.
…
Supported harnesses: Claude Code. An OpenCode adapter is planned.
~~~
Quickstart prerequisites now:
~~~text
## Prerequisites

- **Node.js** 22.18 or later (built on v24). The tools and the toy's tests use built-ins only; no `npm install`. Node runs the `.ts` scripts of `/step` directly, which needs a release with type stripping on by default.
- **git**, with `user.name` and `user.email` set, because the setup makes commits.
- **Claude Code**, signed in.
- **The codebase-memory MCP server** (recommended, not required) configured in Claude Code (its
  tools are named `mcp__codebase-memory-mcp__*`). Without an index of the project, `/step` warns and goes on with text search.
- **A checkout of this repository** (agent-pipeline). Below it is `PIPELINE`.
~~~
The quickstart has one `sh` block (section 1), `## 2. Run the step in Claude Code`, `## 3. See the result`, `## If something stops`.

#### .claude/tools/lib/harness-fragment.mjs (F42; consume, do not edit)
~~~js
export function fragmentMarkers(harness) // { begin: '<!-- harness:' + harness + ' begin -->', end: '<!-- harness:' + harness + ' end -->' }
export function splitPrompt(text) // { lines: [{ n, text, where: 'frontmatter'|'fragment'|'shared' }], fragments: [{ harness, from, to, text }], errors: string[] }
//   from/to are the 1-based begin and end marker lines; text is the lines strictly between them joined with \n
export function sharedLines(text) // [{ n, text }] for where === 'shared'
export const HARNESS_SYNTAX // tools-call /(?<![\w./-])tools(?:\.[A-Za-z_<]|\[)/, shell-tag /\$`/, template-value /\$\{\}/, Poll, REPL, preview(, Promise.allSettled, (dispatched #, .nothrow(), .timeout(, mcp-name /\bmcp__/
export function harnessSyntaxHits(lines) // [{ n, name, text }]
~~~
Each shipped agent has exactly one claude-code fragment, fenced by marker lines with a blank line before and after each (`harness-neutral-text.test.mjs`). A fragment starts `**Working in scripts.**`; implementer, reviewer and saboteur fragments carry `**No idle past the cache.**`; the reviewer's carries the scratchpad rule ("Redirect the output of the full check, a diff or a log to a file in your scratchpad directory").

F42-D2: `harness-fragment.test.mjs`'s positive-sample test "only checks the named pattern is among the hits, so a sample that also matched another pattern would pass".

The claude-code fragments (what each OpenCode fragment must say in plain tool use), shortened:
~~~text
planner: **Working in scripts.** … one JavaScript script per model turn … You have no `$` (no shell). - **Batch reads.** gather every graph query, search and read the decision could need … - **Fail loudly.** … check every inner result … an empty result means "no match" only once you have checked it is not an error or a refusal. - **Big output stays out.** … Paste into the plan only the excerpts you relied on.
implementer: **Working in scripts.** … your prompt cache goes cold after 5 minutes … - **Batch reads.** … - **Fail loudly.** Search with Grep and Glob, never grep, rg or find through the shell … Do not pipe a command into tail or head (the exit code becomes theirs). Never write a shell script file and then run it … - **Big output stays out.** Redirect the output of a test run … to a file in your scratchpad directory (if your environment names no scratchpad, use the plan's ledger directory) … return only a summary … - **No idle past the cache.** … Run a build or test that may take longer with its output redirected, an exit marker appended … `{ cmd; } > <file> 2>&1; e=$?; echo EXIT=$e >> <file>; exit $e` … join several commands with && … the command has ended only when the file's last line is `EXIT=<n>`, and only `EXIT=0` passes … Before you report a status or commit, you have read the exit code or the `EXIT=` line.
reviewer: as implementer, plus: run `check-record.mjs verify` first … scratchpad directory … Before you write your verdict, you have read the full check's exit code or its `EXIT=` line, or `check-record.mjs verify`'s exit code and its printed counts; a check you did not see finish is not a check you ran.
saboteur: as implementer, plus: one mutant per script/turn … Before you count a mutant as killed or survived, you have read its run's exit code or `EXIT=` line.
~~~

#### Agent frontmatter now (C3 and C2 per role)
~~~text
planner: model: opus; tools Read, Write, Edit, Glob, Grep, codebase-memory graph tools, fff tools (no Bash); hook guard-write-scope.sh @plans @ledger
implementer: model: sonnet; tools Read, Write, Edit, Bash, Glob, Grep
reviewer: model: opus; tools Read, Glob, Grep, Bash, Write, Edit, graph tools; hook guard-write-scope.sh @ledger
saboteur: model: sonnet; tools Read, Glob, Grep, Bash (no Write/Edit)
~~~
Each starts `---\nname: <role>\ndescription: <one line>\nmodel: …`. The generator copies `description:` as is.

#### .claude/core/lib/artifact-paths.mjs (consume)
~~~js
export const DEFAULT_PATHS = Object.freeze({ plans: 'docs/superpowers/plans', specs: 'docs/superpowers/specs', ledger: '.superpowers/sdd' })
export function parseArtifactPaths(text) // { ok: true, paths } | { ok: false, error }; null text → defaults
export function artifactPaths(root) // reads <root>/.claude/paths.json; throws on a malformed file
~~~
guard-write-scope.sh: "A write is allowed when its path … is inside one of them, or inside the same directory of a task worktree one level under <project>/.worktrees/."

#### .claude/tools/lib/install.mjs and install.mjs now
~~~js
export const LOCK = '.claude/framework.lock.json';
const PROTECTED = ['.claude/backlog/', '.claude/backlog.md', '.claude/settings.json', '.claude/settings.local.json', '.claude/framework.json', LOCK];
export function safePath(p) // relative, no \\, no \0, no empty/./.. segment
export function isProtected(p) { if (!p.startsWith('.claude/')) return true; return PROTECTED.some(…) }
const allowed = p => safePath(p) && !isProtected(p);
export function resolveCommit(source, ref); export function readAt(source, commit, path) // Buffer
export function frameworkFiles(source, commit) // manifest include/exclude over git ls-tree of .claude/, filtered by allowed
export function planInstall({ mode, target, files, contents, oldLock, oldFiles, force }) // { writes, deletes, conflicts, symlinks }
//   locked = oldLock.files ∩ oldFiles (what the old commit really shipped) ∩ allowed; next = files.filter(allowed)
//   a path in next whose content differs: conflict unless (sync && locked) or force; locked paths not in next are deleted
~~~
`install.mjs`: `USAGE = 'usage: install.mjs init <target> [--source <dir>] [--ref <ref>] [--force]\n       install.mjs sync <target> [--ref <ref>]'`; `parse` accepts `--force` (init), `--ref`, `--source` (init), else usage exit 2. init refuses an existing lock; sync reads `oldLock` and computes `oldFiles = frameworkFiles(source, oldLock.commit)`. It writes the lock `{ source, ref, commit, files }` and prints `<mode>: <commit> (<ref>): <n> written, <m> deleted`; init also prints `HOOK_LINES` (settings.json not touched …). `install-lib.test.mjs` "never plans protected or unsafe paths" uses `docs/p.md`, `.superpowers/sdd/x.md`, `/etc/passwd`, `..` paths: none under `.opencode/`. `install-cli.test.mjs` builds a fixture source repo with `git init` and `put`; it pins the printed `HOOK_BLOCK` lines and the lock's `files`.

#### .claude/tools/lib/read-log.mjs (consume, do not edit)
~~~js
const READ = 'Read'; const SNIPPET = 'mcp__codebase-memory-mcp__get_code_snippet'
export function readRow(payload, now) // null unless payload.tool_name is READ or SNIPPET; never throws
//   { ts, session: payload.session_id, agent_id, agent_type: payload.agent_type ?? 'main', tool, path: input.file_path (Read),
//     symbol: input.qualified_name (snippet), chars: length of tool_response (string or JSON), partial: Read with offset or limit, cwd }
export function mainCheckout(projectDir) // strips /.worktrees/<x>…
export function logPath(projectDir) // mainCheckout(projectDir) + '/.claude/.cache/reads.jsonl'
~~~
`session-digest.sh`: prints `backlog-check.mjs --summary` (≤ 8 lines, 5 s timeout) then `preflight.mjs --quiet | head -n 3` (3 s); always exits 0; finds its tools by its own path (`$HERE/../tools/`).

#### SKILL.md idioms the command must translate
~~~text
name: step
description: Take one backlog step from premise to a merge on main through planner, implementer, reviewer and saboteur agents, recording rulings and evidence on the item.
argument-hint: [backlog id or what to build]
allowed-tools: Read, Edit, Write, Agent, Skill, mcp__codebase-memory-mcp__index_status, Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/preflight.mjs *), Bash(nod …
---
Run `/step` for: $ARGUMENTS

## 0. Configuration gate

!`node ${CLAUDE_PROJECT_DIR}/.claude/tools/preflight.mjs --quiet --exit-zero`

…
line 23: Every spawn in sections 2 to 5 … passes `model` explicitly, per the table in section 4.
line 28: Tools run as `node ${CLAUDE_PROJECT_DIR}/.claude/tools/<tool> … --root <worktree>`
**Model, on every spawn.** Pass `model` explicitly; an omitted model silently
inherits yours. The agent file's `model:` is only a default.
| `planner` | `opus` | … `implementer` `sonnet` or `opus` … `saboteur`, whole-branch review | `opus` | … re-review `sonnet`
line 494-510: In the same script as the Agent call, take `Date.now()` before it … await `node ${CLAUDE_PROJECT_DIR}/.claude/tools/spawn-wait.mjs --marker <path> --report <report or review path> --since <that time>` with `.nothrow()` and `.timeout(600000)` … plus that result when it is not `async_launched` … On exit 3 (still waiting), run spawn-wait again with the same `--since` … `Poll`. On `LOST` …
~~~

#### Open deferred records that meet this plan
~~~text
F42-D1 — docs/harness-contract.md:109 says the measures exit 1 when no transcript is found; they exit 2 when the transcript directory is absent (the usual case on another harness). Fix when F43 edits the doc. touches: docs/harness-contract.md
F42-D2 — harness-fragment.test.mjs positive-sample test only checks the named pattern is among the hits, so a sample that also matched another pattern would pass. touches: .claude/tools/tests/harness-fragment.test.mjs
Left (directory-only meetings): F23-D1, F24-D1, F24-D2, F25-D1, F34-D2, F35-D1, F39-D2, F40-D1, F7-D1.
~~~

### Task 1: OpenCode prompt fragments

**Files:**
- Create: `.claude/adapters/opencode/fragments/planner.md`, `.claude/adapters/opencode/fragments/implementer.md`, `.claude/adapters/opencode/fragments/reviewer.md`, `.claude/adapters/opencode/fragments/saboteur.md`
- Modify: `.claude/framework.json` (add `"adapters/"` to `include`)
- Test: `.claude/tools/tests/opencode-fragments-text.test.mjs` (create)

**Interfaces:**
- Consumes: `HARNESS_SYNTAX`, `harnessSyntaxHits` from `.claude/tools/lib/harness-fragment.mjs`; the claude-code fragments in `.claude/agents/*.md` (Context).
- Produces: four fragment files. Each is the text that goes *between* the `harness:opencode` markers, with no marker lines of its own. Task 4 reads them by role name.

- [ ] **Step 1: Write the failing test** `opencode-fragments-text.test.mjs`:
  - each of the four files exists;
  - its trimmed text starts `**Working in scripts.**`;
  - `harnessSyntaxHits` over its lines is `[]` (no REPL, `Poll`, `tools.`, `$`-tag, `.nothrow()`, `.timeout(`, `preview(`, `Promise.allSettled`, `(dispatched #`, `mcp__`);
  - it contains no `<!-- harness:` marker;
  - implementer, reviewer and saboteur contain `**No idle past the cache.**` and `EXIT=`;
  - the reviewer's contains `scratchpad directory`;
  - the planner's says it has no shell, and names the graph tools only in the OpenCode spelling (`codebase-memory-mcp_search_graph`);
  - `.claude/framework.json` `include` contains `adapters/`.

  Run `node --test .claude/tools/tests/opencode-fragments-text.test.mjs` and confirm it fails because the files are missing.
- [ ] **Step 2: Write the four fragments.** Each fragment carries the same duties as its claude-code fragment, written as plain tool use. It drops nothing a claude-code fragment requires.
  - "**Working in scripts.**": you act with one tool call at a time. Independent reads and searches go out as several tool calls in one message, and you come back only when a result changes the next step.
  - **Batch reads.** Keep each role's own list.
  - **Fail loudly.** Search with the grep and glob tools, never `grep`, `rg` or `find` through the shell. Check every result; an empty result is "no match" only once you have checked it is not an error. Do not pipe a command into `tail` or `head`. Never write a shell script file and then run it.
  - **Big output stays out.** Redirect to a scratchpad or ledger file and return a summary; read file slices with offset and limit.
  - **No idle past the cache.** Implementer, reviewer and saboteur only. Run a long command as `{ <cmd>; } > <file> 2>&1; e=$?; echo EXIT=$e >> <file>; exit $e` with the shell tool's timeout. The command has ended only when the file's last line is `EXIT=<n>`, and only `EXIT=0` passes. Each role keeps its own closing sentence (Context). The saboteur keeps one mutant per tool call.
  - The planner has no shell. It names `codebase-memory-mcp_search_graph`, `codebase-memory-mcp_index_status` and the fff tools as `fff_grep`, `fff_find_files` and `fff_multi_grep`.

  Add `"adapters/"` to `.claude/framework.json` `include`. Run the Step 1 test (pass), then `node --test .claude/tools/tests/shipped-generic.test.mjs`, which now scans the adapters (pass).
- [ ] **Step 3: Run the full check** (Global Constraints). It must exit 0.
- [ ] **Step 4: Commit** with message `feat(F43): OpenCode prompt fragments for the four roles; manifest ships .claude/adapters/`.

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

### Task 3: OpenCode plugin: read log and session digest

**Files:**
- Create: `.claude/adapters/opencode/plugins/pipeline.js`
- Test: `.claude/tools/tests/opencode-plugin.test.mjs` (create)

**Interfaces:**
- Consumes: at runtime, `<directory>/.claude/tools/lib/read-log.mjs` (`readRow`, `logPath`) and `<directory>/.claude/hooks/session-digest.sh`, through a dynamic `import()` of a file URL and `spawnSync('bash', [...], { timeout: 10000 })`.
- Produces: one named export, `export const PipelinePlugin = async (ctx) => hooks`. Export nothing else: OpenCode may treat every export as a plugin. Here `directory = ctx.directory ?? ctx.location?.directory ?? ctx.worktree`, and `hooks` is `{ 'tool.execute.before': async (input, output) => void, 'tool.execute.after': async (input, output) => void }`.

- [ ] **Step 1: Write the failing test** `opencode-plugin.test.mjs`. It makes a temp dir `D` with `.claude/tools/lib/read-log.mjs` copied from the repo and a stub `.claude/hooks/session-digest.sh` that echoes `DIGEST-LINE`, then imports the plugin by file URL. Cases:
  1. `before({ tool: 'read', sessionID: 's1', callID: 'c1' }, { args: { filePath: '/p/a.md' } })`, then `after({ tool: 'read', sessionID: 's1', callID: 'c1' }, out)` with `out = { title: '', output: 'abc', metadata: {} }`. This appends one row to `D/.claude/.cache/reads.jsonl` with `tool: 'Read'`, `path: '/p/a.md'`, `session: 's1'`, `chars: 3`, `partial: false` and `agent_type: 'main'`.
  2. `args.offset` set gives `partial: true`.
  3. `codebase-memory-mcp_get_code_snippet` with `args: { qualified_name: 'm.f' }` gives `tool: 'mcp__codebase-memory-mcp__get_code_snippet'` and `symbol: 'm.f'`.
  4. Tool `bash` writes no row.
  5. With `ctx = { directory: D + '/.worktrees/x' }`, where the fixture also copies the lib and the digest stub into `D/.worktrees/x/` (a real worktree is a full checkout), the row goes to `D/.claude/.cache/reads.jsonl` (the main checkout, through `logPath`).
  6. The first `after` of session `s1` leaves `out.output` ending with a `--- backlog digest ---` line followed by a `DIGEST-LINE` line, and a second `after` in `s1` adds nothing. The first `after` of `s2` adds it once.
  7. With the digest script deleted and `read-log.mjs` replaced by a file that throws on import, neither hook throws and `out.output` is unchanged.

  Run it and confirm it fails.
- [ ] **Step 2: Write the plugin.**
  - Args are captured by `callID` in `before` and deleted in `after`.
  - The tool-name map and the payload follow the Owner decisions ruling.
  - The lib is imported once, lazily, inside a `try`.
  - The digest runs once per process and is cached. It is appended once per `sessionID`, only when the script exits 0 with non-empty stdout.
  - Every hook body is wrapped in `try {} catch {}`.
  - A header comment names the matrix rows (5, 6, 9) its hook names and `ctx` fields come from, and says they are unverified until the trial (`docs/opencode-trial.md`).

  Run the test: pass.
- [ ] **Step 3: Run the full check.** It must exit 0.
- [ ] **Step 4: Commit** with message `feat(F43): OpenCode plugin logs reads through read-log.mjs and adds the backlog digest once per session`.

### Task 4: Generator for the OpenCode adapter files

**Files:**
- Create: `.claude/tools/lib/opencode-adapter.mjs`
- Test: `.claude/tools/tests/opencode-adapter.test.mjs` (create)
- Modify: `.claude/tools/tests/harness-fragment.test.mjs` (F42-D2)

**Interfaces:**
- Consumes: `splitPrompt`, `fragmentMarkers` from `./harness-fragment.mjs`; `DEFAULT_PATHS` shape (Context); Tasks 1–3's files as input text.
- Produces (pure, no IO, never reads the disk):
  - `export const ROLES = ['planner', 'implementer', 'reviewer', 'saboteur']`
  - `export const TIERS = ['opus', 'sonnet']`
  - `export const DEFAULT_MODELS = { opus: 'anthropic/claude-opus-4-5', sonnet: 'anthropic/claude-sonnet-4-5' }`
  - `export const SOURCES = { agent: r => '.claude/agents/' + r + '.md', fragment: r => '.claude/adapters/opencode/fragments/' + r + '.md', command: '.claude/adapters/opencode/commands/step.md', plugin: '.claude/adapters/opencode/plugins/pipeline.js' }`
  - `export function agentFrontmatter(role, tier, { paths, models }) → string`: the `---` block, with `description` copied from the source agent by `openCodeFiles`, `mode: subagent`, `model: <models[tier]>` and an ordered `permissions:` list.
  - `export function openCodeFiles({ read, paths, models }) → { files: { [path]: string }, errors: string[] }`. `read(p)` returns a source file's text or `null`. Output paths are `.opencode/agents/<role>-<tier>.md` (8), `.opencode/commands/step.md` and `.opencode/plugins/pipeline.js`. A missing source, or an agent whose `splitPrompt` has errors or not exactly one `claude-code` fragment, gives an error naming the path, and that file is not emitted.

- [ ] **Step 1: Write the failing test** `opencode-adapter.test.mjs`. `read` reads the real repo files. Cases:
  1. Exactly the 10 output paths, `errors: []`.
  2. Each agent file's body equals the source agent's body with only the frontmatter and the fragment block replaced. Recompose it from `splitPrompt` and compare whole.
  3. `splitPrompt` of each generated agent gives one fragment with `harness: 'opencode'` whose text is the Task 1 fragment, and `harnessSyntaxHits` over its shared and fragment lines is `[]`.
  4. Permissions per role, read from the frontmatter text:
     - planner: `edit * deny`, then `allow` for `<plans>/**`, `.worktrees/*/<plans>/**`, `<ledger>/**` and `.worktrees/*/<ledger>/**`; `bash * deny`;
     - reviewer: the ledger pair only;
     - implementer: `edit * allow`;
     - saboteur: `edit * deny` and nothing allowing edit;
     - every role: `subagent * deny`.
  5. With `paths = { plans: 'work/plans', specs: 'work/specs', ledger: 'work/ledger' }`, the globs use `work/…`.
  6. `models` override: `{ opus: 'x/y' }` gives `model: x/y` in the `-opus` files and the default in the `-sonnet` files.
  7. The command and plugin outputs equal their sources byte for byte.
  8. `read` returning `null` for `.claude/agents/saboteur.md` gives an error naming it, and no `saboteur-*` files.

  Also tighten `harness-fragment.test.mjs`'s positive-sample test (F42-D2) so each sample's hit names are *exactly* `[<its pattern>]`. Change a sample only where it matched two patterns. Run both files and confirm the new file fails.
- [ ] **Step 2: Implement** `opencode-adapter.mjs`.
  - The new block is `fragmentMarkers('opencode').begin`, a blank line, the fragment text trimmed of trailing newlines, a blank line, then `end`. It replaces the lines `from`..`to` of the `claude-code` fragment.
  - The YAML is written by hand, with each `resource` double-quoted.
  - Write a header comment that names matrix rows 2–4 as the source of the frontmatter shape and calls it unverified.

  Run both test files: pass.
- [ ] **Step 3: Run the full check.** It must exit 0.
- [ ] **Step 4: Commit** with message `feat(F43): generator builds OpenCode agents per role and tier with path-limited permissions, plus the command and plugin`.

### Task 5: install --harness opencode

**Files:**
- Modify: `.claude/tools/install.mjs`, `.claude/tools/lib/install.mjs`
- Test: `.claude/tools/tests/install-opencode.test.mjs` (create), `.claude/tools/tests/install-lib.test.mjs` (modify: add cases only)

**Interfaces:**
- Consumes: `openCodeFiles`, `SOURCES`, `DEFAULT_MODELS`, `TIERS` (Task 4); `artifactPaths` from `../core/lib/artifact-paths.mjs` relative to the tools directory (the target's paths, read from the target); `readAt`, `frameworkFiles`, `planInstall`.
- Produces:
  - In `lib/install.mjs`: `export const GENERATED = ['.opencode/agents/', '.opencode/commands/', '.opencode/plugins/']` and `export function isGenerated(p)`. `allowed` becomes `safePath(p) && (isGenerated(p) || !isProtected(p))`. `isProtected` itself is unchanged.
  - `export function generatedFiles(source, commit, harness, { paths, models }) → { files: string[], contents: { [p]: Buffer }, errors: string[] }`: `[]` when `harness` is absent; for `'opencode'`, `openCodeFiles` with `read = p => readAt(...)` (null on a git error).
  - CLI: `--harness <name>` (only `opencode`, else usage exit 2) and `--model <tier>=<provider/model>` (repeatable; the tier must be in `TIERS`, else exit 2), on both `init` and `sync`.
  - Lock: `{ source, ref, commit, files, harness?, models? }`. `harness` and `models` (overrides only) are written only when set. `sync` takes them from the lock unless the flags are given.
  - `sync`'s `oldFiles` = `frameworkFiles(old commit)` + `generatedFiles(old commit, lock.harness, …).files`. With `--harness opencode`, `init` also prints `opencode: <n> files generated under .opencode/ (agents per role and tier, commands/step.md, plugins/pipeline.js); configure MCP servers in opencode.json yourself`. Generator errors exit 1 and write nothing.

- [ ] **Step 1: Write the failing tests.**
  - `install-lib.test.mjs`: `isGenerated` is true for `.opencode/agents/x.md` and false for `.opencode/opencode.json`, `.opencode/agents/../x` and `docs/x`; `planInstall` writes `.opencode/agents/x.md` when it is listed, and still never plans the existing `bad` list.
  - `install-opencode.test.mjs` builds a fixture source in a temp git repo. It copies the worktree's `.claude/framework.json`, `.claude/agents/`, `.claude/adapters/`, `.claude/tools/lib/` and `.claude/core/lib/` (enough for the generator; the source's files are read at the commit), then commits. Cases:
    1. `init <toy copy> --source S --harness opencode` exits 0, writes the 10 `.opencode/` paths, and lists them in the lock `files` with `harness: 'opencode'` and no `models`.
    2. Exactly one line of stdout starts `opencode:`.
    3. `settings.json` is unchanged.
    4. A target `.claude/paths.json` with `{ "ledger": "work/ledger" }` gives `work/ledger/**` in `reviewer-opus.md`.
    5. `--model opus=x/y` gives `model: x/y` and lock `models: { opus: 'x/y' }`; a following `sync` with no flags keeps `x/y`.
    6. `--model fable=x/y` and `--harness codex` exit 2.
    7. A source commit that drops `saboteur.md`'s fragment exits 1, writes nothing and names the path.
    8. `sync --ref <v2>`, where v2 removes `.claude/adapters/opencode/plugins/pipeline.js`, exits 1 with the generator error, and the old files stay.
    9. A hand-added `.opencode/agents/extra.md` is never deleted by `sync`.
    10. `init` without `--harness` writes nothing under `.opencode/` and prints no `opencode:` line.
    11. The quickstart path: `init` without `--harness`, then `sync <target> --harness opencode`, exits 0, writes all 10 `.opencode/` paths, and the lock gains `harness: 'opencode'`.

  Run them and confirm they fail.
- [ ] **Step 2: Implement.** The existing `install-cli.test.mjs` and `toy-example.test.mjs` pass unedited. Update `USAGE` for the new flags. Run all install tests and the toy test: pass.
- [ ] **Step 3: Run the full check.** It must exit 0.
- [ ] **Step 4: Commit** with message `feat(F43): install --harness opencode generates .opencode agents, command and plugin, tracked in the lock`.

### Task 6: Docs: contract, README, quickstart, CLAUDE.md and the trial log

**Files:**
- Modify: `docs/harness-contract.md`, `README.md`, `docs/quickstart.md`, `CLAUDE.md`
- Create: `docs/opencode-trial.md`
- Test: `.claude/tools/tests/harness-contract-text.test.mjs` (modify: add one test)

**Interfaces:**
- Consumes: Tasks 1–5's names (flags, file paths, agent names); `### Context` pins.
- Produces: user docs only.

- [ ] **Step 1: Write the failing test.** Add one test to `harness-contract-text.test.mjs`:
  - each of C1–C8 has a `- **OpenCode:**` line;
  - the contract contains `install.mjs`, `--harness opencode`, `.opencode/agents/` and `docs/opencode-trial.md`, and does not contain `and exit 1: not recorded`;
  - README `## Try it` contains `OpenCode` and `--harness opencode` or a link to the quickstart's OpenCode section;
  - README `## Harnesses` contains `Supported harnesses: Claude Code, OpenCode`;
  - `docs/quickstart.md` has a heading containing `OpenCode`;
  - `docs/opencode-trial.md` exists, has the eight `C1`–`C8` rows and a `## Friction` heading.

  Run it and confirm it fails.
- [ ] **Step 2: Write the docs.**
  - **Contract:**
    - add a `- **OpenCode:**` line under each of C1–C8: the generated agent `<role>-<tier>` and the subagent tool (C1, non-blocking unverified); `permissions` edit globs including `.worktrees/*/` (C2); `bash` and `subagent` deny (C3); the plugin's once-per-session digest plus the command's `!` block (C4); the plugin's `tool.execute.after` row (C5); `codebase-memory-mcp_*` names (C6); the command's `git rev-parse --show-toplevel` block (C7); the `harness:opencode` fragment (C8);
    - change "Claude Code is the only adapter today; OpenCode is the next (F43)" to name both adapters and `install.mjs … --harness opencode`;
    - F42-D1: the Measures line says they exit 2 when the transcript directory is absent (the usual case on another harness) and 1 when it has no transcript in the window: not recorded.
  - **README:**
    - Try it gets a bullet saying the same quickstart runs on OpenCode, with a link to its section;
    - the Harnesses support line becomes `Supported harnesses: Claude Code, OpenCode (generated by `install.mjs --harness opencode`; its live run is logged in [docs/opencode-trial.md](docs/opencode-trial.md)).`;
    - add a short bullet list for the OpenCode adapter;
    - Known limits keeps `**Tied to Claude Code.**` and adds one sentence.
  - **Quickstart:** a new `## 2b. Or run the step in OpenCode` with `text` fences only:
    - `node "$PIPELINE/.claude/tools/install.mjs" sync . --harness opencode --model opus=<provider/model> --model sonnet=<provider/model>`, then commit;
    - `opencode` at the toy's root;
    - `/step T1`;
    - optional MCP in `opencode.json`;
    - log friction in `docs/opencode-trial.md` of this repo.

    Add OpenCode to the prerequisites as an alternative to Claude Code.
  - **CLAUDE.md:** the install bullet names `[--harness opencode] [--model <tier>=<provider/model>]` and the exception for generated OpenCode files. Name the three directories spelled out, in plain words without backticks ("the .opencode agents, commands and plugins directories"). preflight's `missingPaths` scans CLAUDE.md, so it would flag a backticked path that does not exist in this repo, and a brace form is the pattern F39-D2 says it misreads.
  - **Trial log:** `docs/opencode-trial.md` is a template:
    - header fields: date, OpenCode version, models, who ran it;
    - a table with C1–C8 rows (expected, observed, pass/fail);
    - an `## Assumptions to check` list: frontmatter shape, `permissions` matching (relative vs absolute), the subagent tool name and blocking, plugin hook names and `ctx` fields, the after-hook output mutation, `!` blocks running in the root, and skills read from `.claude/skills`;
    - `## Friction` (empty table).

  Run the test file, `readme.test.mjs`, `graph-optional-text.test.mjs` and `toy-example.test.mjs`: pass.
- [ ] **Step 3: Run the full check.** It must exit 0.
- [ ] **Step 4: Commit** with message `docs(F43): contract OpenCode lines and F42-D1; README and quickstart name OpenCode; trial log template`.
