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

- [`docs/quickstart.md`](docs/quickstart.md) takes a sample project from a bare copy to one backlog item merged with `/step`. The setup is a few shell commands; the `/step` run is agents working and takes as long as that takes.
- [`examples/toy/`](examples/toy/) is that sample project.

The quickstart's commands live there and are not repeated here.

## Harnesses

The pipeline has three layers.

- **The core** is the backlog checker and writer, the plan validator and their libraries, in `.claude/core/`. They are Node scripts that use built-ins only (no `npm install`) and are run from a shell, for example `node .claude/tools/backlog-check.mjs --check`. Nothing in them needs a particular coding agent, so this layer is the portable part.
- **The contract**, [docs/harness-contract.md](docs/harness-contract.md), states what any harness must provide to run the pipeline (C1–C8: spawn, write scope, tool scope, session digest, read log, code search, shell, prompt dialect).
- **The adapter** ties the core to one harness: hooks, agents, the `/step` skill and the scripts in `.claude/tools/`. Each harness needs its own.

Supported harnesses: Claude Code. An OpenCode adapter is planned.

The Claude Code adapter contains:

- **Agents** in `.claude/agents/`: `planner`, `implementer`, `reviewer` and `saboteur`. Each is a Claude Code subagent definition with its own tools and model. The planner and the reviewer are limited to writing under named directories by a hook in their own definition.
- **The `/step` skill** (`.claude/skills/step/`) takes one backlog item from premise to a merge on `main`: it runs a configuration gate first, then the planner, implementer, reviewer and saboteur, and records rulings and evidence on the item.
- **Hooks** in `.claude/hooks/`: `session-digest.sh` prints the backlog digest when a session starts, `read-log.sh` logs which files and code snippets agents read (paths and counts, never content), and `guard-write-scope.sh` limits an agent's writes to named directories.
- **Settings wiring is yours.** The installer copies files under `.claude/` and prints the hook lines, but it never edits `settings.json`; you add the hooks there yourself. [`examples/toy/`](examples/toy/) has a `.claude/settings.json` that does.
- **Prompt fragments.** Each agent's "Working in scripts" block assumes Claude Code's REPL tool scripting model (one JavaScript script per turn: `tools.<name>`, `$`, `Poll`), which no agent declares in `tools:`; it sits between `harness:claude-code` marker lines, and the rest of each prompt is harness-neutral.
- **Measures read Claude Code transcripts.** `close-measures.mjs` and `step-measures.mjs` read session transcripts under `~/.claude/projects/` for tokens, durations and spawn counts; the read measures come from the `read-log.sh` hook. On another harness they are not recorded.
- **Prerequisites for `/step`**: Claude Code, signed in. Node.js 22.18 or later (type stripping on by default, so Node runs the `.ts` scripts of `/step` directly) and git are needed for the tools. The codebase-memory MCP server is recommended, not required: with no index of the project, `/step` warns, recommends indexing and goes on, and the planner and reviewer use text search instead.

Install into a project, from a checkout of this repository:

```sh
node .claude/tools/install.mjs init <target> [--source <dir>] [--ref <ref>] [--force]
node .claude/tools/install.mjs sync <target> [--ref <ref>]
```

`init` copies the framework files (listed in `.claude/framework.json`) from a git ref and writes `.claude/framework.lock.json`; `sync` updates and removes files by that lock. Neither touches the backlog or anything outside `.claude/`.

## Known limits

- **Local only.** There is no remote repository and no release process yet.
- **`main` is the pinned release.** Pinning (principle 5) is real for a step's own worktree, but there is no versioned, pinned install yet; until there is, the `main` branch of this checkout is the release that the hooks run.
- **The `/step` half of the quickstart is not machine-checked.** A test runs the quickstart's setup commands. Running `/step` itself needs a live Claude Code session, so `node --test` does not cover it.
- **Guarded scope is called optional but the installed gate asks for it.** The project instructions say the guarded-scope rules file is optional, yet the configuration gate that `/step` runs first refuses a project without `.claude/rules/guarded-scope.md` (with a non-empty list of paths) and the `docs/superpowers/plans`, `docs/superpowers/specs` and `.claude/tools/tests` directories. This is a known gap, recorded and not fixed.
- **Artifact directories are configurable, the spec rule's auto-load is not.** `.claude/paths.json` (keys `plans`, `specs`, `ledger`, each optional; defaults docs/superpowers/plans, docs/superpowers/specs, .superpowers/sdd) sets where plans, specs and the ledger live. The spec rule (`.claude/rules/spec-rules.md`) still auto-loads by the default specs glob, so a project that moves its specs loses only that auto-load.
- **Tied to Claude Code.** The adapter assumes Claude Code. The codebase-memory MCP server is recommended, not required; what going without it costs in plan quality and tokens is not measured.
- **No measured benefit is claimed.** This README argues a design; it does not show that the design beats the alternatives.

## Licence

MIT. The full text is in the `LICENSE` file at the root of the repository.
