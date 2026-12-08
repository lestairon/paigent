# OpenCode trial log

The live run of the quickstart on OpenCode ([docs/quickstart.md](quickstart.md), section 2b).
The OpenCode adapter (F43) was built from the harness-portability study's matrix, which was read
through a summarising fetch of OpenCode's docs; no OpenCode session was run when it was built.
This log records the first run, against the contract in [docs/harness-contract.md](harness-contract.md).
The run is the judgment of F38.

- **Date:**
- **OpenCode version:**
- **Models** (the `--model` values, or the defaults):
- **Who ran it** (the owner, an outside person, or a fresh session given only the README):
- **Pipeline commit:**

## Contract

| Item | Expected | Observed | Pass/fail |
| --- | --- | --- | --- |
| C1 | `/step` spawns `planner-opus`, `implementer-sonnet` and the rest through the subagent tool, at the tier in the agent name; note whether the call returns before the agent ends | | |
| C2 | the planner cannot write outside the plans and ledger directories, the reviewer outside the ledger directory, in the main checkout and in a `.worktrees/<x>/` worktree | | |
| C3 | the planner has no shell, the saboteur cannot write, no generated agent spawns a subagent | | |
| C4 | the backlog digest appears after a `--- backlog digest ---` line in the first tool result, and `/step`'s own digest block prints it | | |
| C5 | each `read` and `codebase-memory-mcp_get_code_snippet` appends one row to the main checkout's `.claude/.cache/reads.jsonl` | | |
| C6 | the planner and the reviewer search by text, and use `codebase-memory-mcp_*` when the server is configured and the toy indexed | | |
| C7 | `/step`'s `git rev-parse --show-toplevel` block prints the toy's root, and agents run `node .claude/tools/backlog-check.mjs --check` and `git status` there | | |
| C8 | each generated agent acts by plain tool calls as its `harness:opencode` fragment says, with no scripts | | |

## Assumptions to check

Each is a detail of OpenCode the adapter assumes from the matrix. Mark it held, or say what OpenCode does instead.

- [ ] Agent frontmatter shape: `mode: subagent`, `model: <provider/model>` and an ordered `permissions` list of `{ action, resource, effect }` where the last matching rule wins (`agentFrontmatter` in `.claude/tools/lib/opencode-adapter.mjs`).
- [ ] `permissions` matching: whether an `edit` resource glob is matched against a project-relative path or an absolute one, and whether `.worktrees/*/<dir>/**` matches a write in a worktree.
- [ ] The subagent tool: its name, that the `subagent` permission gates it, and whether a call blocks until the agent ends.
- [ ] Plugin hook names and `ctx` fields: `tool.execute.before` and `tool.execute.after`, the `tool`, `sessionID` and `callID` inputs, the arguments in the before-hook's `output.args`, and the project directory in `ctx.directory`, `ctx.location.directory` or `ctx.worktree`.
- [ ] The after-hook output mutation: appending to `output.output` reaches the model.
- [ ] Command `!` blocks run in the project root, and their output reaches the session.
- [ ] Skills are read from `.claude/skills`, so the `step` skill loads without a copy in `.opencode/skills/`.

## Friction

| Where | What happened | Workaround | Fix (item or commit) |
| --- | --- | --- | --- |
