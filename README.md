# agent-pipeline

A development pipeline for coding agents, built so that the state of the work lives in files
that a script can check, not in what an agent happens to remember.

## Thesis

Coding agents forget, drift and overstate what they did, and the usual answer is to give them
more memory: longer context, notes, summaries. This pipeline takes the other road. Everything
a later agent needs is written to a file in the repository (the backlog, the plan, the review,
the evidence), and every file has a shape that a small script can check and fail. A claim that
no check can reject is not treated as a fact. Planning, building and reviewing are done by
separate agents that hand each other fixed-form files, so what one agent says is checked by
the next one against the repository, not taken on trust. This README states the idea and its
limits; it does not claim a measured benefit, and where the repo holds data it says so
instead of quoting it.

## Principles

1. The repo is the memory. State lives in checked files, not in an agent's context.
2. Every claim is a file that can fail a check. The backlog checker (`backlog-check`) and the plan validator (`validate-plan`) are plain scripts that exit non-zero when a record is malformed or contradicts another.
3. Plan, build and review are separate agents, and each returns a fixed form, so a reader can find the claim and compare it with the code.
4. Agents get forwarded excerpts instead of re-reading. The planner pastes the code and rules the later agents need into the plan, so each of them starts from the same text and does not search for it again.
5. Pinned self. A change in progress never runs the pipeline it changes: the hooks run from the main checkout while the work happens in a separate git worktree.
6. Guarded scope gets mutation testing and one change at a time. For the paths a project marks as guarded, a separate agent (the saboteur) breaks the changed code on purpose in a throwaway worktree and reports which tests did not notice; those paths are also worked on one at a time.
7. Measure one pipeline change per step, and never claim more than the data shows.

## Try it

The quickstart, [`docs/quickstart.md`](docs/quickstart.md), takes the sample project [`examples/toy/`](examples/toy/) from a bare copy to one backlog item merged with `/step`, on Claude Code or on OpenCode ([its OpenCode section](docs/quickstart.md#2b-or-run-the-step-in-opencode)). The setup is a few shell commands; the `/step` run is agents working and takes as long as that takes. The commands live there and are not repeated here.

## Harnesses

The pipeline has three layers.

- **The core** is the backlog checker and writer, the plan validator and their libraries, in `.claude/core/`. They are Node scripts that use built-ins only (no `npm install`) and are run from a shell, for example `node .claude/tools/backlog-check.mjs --check`. Nothing in them needs a particular coding agent, so this layer is the portable part.
- **The contract**, [docs/harness-contract.md](docs/harness-contract.md), states what any harness must provide to run the pipeline (C1–C8: spawn, write scope, tool scope, session digest, read log, code search, shell, prompt dialect).
- **The adapter** ties the core to one harness: agents, the `/step` entry point, the session hooks and the scripts in `.claude/tools/`. Each harness needs its own.

Supported harnesses: Claude Code, OpenCode.

Both adapters do the same jobs. In both, `/step` takes one backlog item from premise to a merge on `main`: it runs a configuration gate first, then the planner, implementer, reviewer and saboteur, and records rulings and evidence on the item.

The Claude Code adapter is installed by default:

- **Agents**: four subagents in `.claude/agents/`, `planner`, `implementer`, `reviewer` and `saboteur`, each with its own tools and model.
- **Write and tool scope**: each agent's tools are listed in its definition; the planner and the reviewer are limited to writing under named directories by the `guard-write-scope.sh` hook in their own frontmatter.
- **`/step`**: the skill in `.claude/skills/step/`.
- **Session digest and read log**: the `session-digest.sh` hook prints the backlog digest when a session starts, and `read-log.sh` logs which files and code snippets agents read (paths and counts, never content). You wire both in `settings.json`; the installer prints the lines and never edits that file, and [`examples/toy/`](examples/toy/) has a `.claude/settings.json` that does.
- **Prompt fragments**: each agent's "Working in scripts" block sits between `harness:claude-code` marker lines and assumes Claude Code's REPL tool scripting model (one JavaScript script per turn: `tools.<name>`, `$`, `Poll`); the rest of each prompt is harness-neutral.
- **Measures**: `close-measures.mjs` and `step-measures.mjs` read session transcripts under `~/.claude/projects/` for tokens, durations and spawn counts; the read measures come from the `read-log.sh` hook.
- **MCP servers**: configured in Claude Code; install does not write that configuration.

The OpenCode adapter is generated from the same files by `install.mjs --harness opencode`:

- **Agents**: one per role and model tier in `.opencode/agents/` (`planner-opus`, `planner-sonnet`, … `saboteur-sonnet`), because OpenCode sets the model in the agent file only. `--model <tier>=<provider/model>` overrides a tier, and the lock keeps the override for `sync`.
- **Write and tool scope**: each agent's `permissions` list, with the plans and ledger directories read from `.claude/paths.json`; no hook is needed.
- **`/step`**: the command `.opencode/commands/step.md` runs the configuration gate and the digest, then loads the same `step` skill through a table of Claude Code idioms and their OpenCode equivalents.
- **Session digest and read log**: the plugin `.opencode/plugins/pipeline.js` adds the backlog digest once per session and writes the read log; nothing to wire.
- **Prompt fragments**: the `harness:opencode` blocks in `.claude/adapters/opencode/fragments/`, plain tool calls with no scripts.
- **Measures**: not recorded; the measure scripts read Claude Code transcripts only.
- **MCP servers**: configured in `opencode.json`; install does not write it.

Both adapters need:

- **Prerequisites for `/step`**: Claude Code, signed in, or OpenCode with a signed-in model provider; Node.js 22.18 or later and git for the tools; the codebase-memory MCP server is recommended, not required: with no index of the project, `/step` warns, recommends indexing and goes on, and the planner and reviewer use text search instead.

Install into a project, from a checkout of this repository:

```sh
node .claude/tools/install.mjs init <target> [--source <dir>] [--ref <ref>] [--force] [--harness opencode] [--model <tier>=<provider/model>]
node .claude/tools/install.mjs sync <target> [--ref <ref>] [--harness opencode] [--model <tier>=<provider/model>]
```

`init` copies the framework files (listed in `.claude/framework.json`) from a git ref and writes `.claude/framework.lock.json`; `sync` updates and removes files by that lock. Without `--harness`, nothing outside `.claude/` is touched; with `--harness opencode` (or a lock that records it), the OpenCode agents, command and plugin are generated too, and `sync` regenerates or removes them. Neither command touches the backlog or `settings.json`. An optional `.claude/paths.json` (keys `plans`, `specs`, `ledger`, each optional) sets where plans, specs and the ledger live.

## Known limits

- **Needs Claude Code or OpenCode.** No other harness has an adapter yet; [the contract](docs/harness-contract.md) says what one would need to provide.
- **Node.js 22.18 or later.** The `/step` tools include `.ts` scripts that Node runs directly, which needs a release with type stripping on by default.
- **The MCP server is optional.** The codebase-memory MCP server is recommended, not required; what going without it costs in plan quality and tokens is not measured.
- **No measured benefit is claimed.** This README argues a design; it does not show that the design beats the alternatives.
- **OpenCode live run pending.** The OpenCode adapter is generated and tested file by file, but no full live run has been made yet; [docs/opencode-trial.md](docs/opencode-trial.md) is where it will be logged.

## Licence

MIT. The full text is in the `LICENSE` file at the root of the repository.
