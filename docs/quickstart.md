# Quickstart: one backlog item from planned to merged

This takes a small sample project, `examples/toy/`, from a bare copy to a backlog item
merged on `main` by `/step`. The setup is a handful of shell commands (a few minutes);
the `/step` run that follows is agents working through plan, build, review and merge, and
takes as long as that takes. Nothing here needs a remote or a package install.

## Prerequisites

- **Node.js** 22.18 or later (built on v24). The tools and the toy's tests use built-ins only; no `npm install`. Node runs the `.ts` scripts of `/step` directly, which needs a release with type stripping on by default.
- **git**, with `user.name` and `user.email` set, because the setup makes commits.
- **Claude Code**, signed in.
- **The codebase-memory MCP server** (recommended, not required) configured in Claude Code (its
  tools are named `mcp__codebase-memory-mcp__*`). Without an index of the project, `/step` warns and goes on with text search.
- **A checkout of this repository** (agent-pipeline). Below it is `PIPELINE`.

## 1. Set up the toy

Set `PIPELINE` to your checkout and `TOY` to a directory that does not exist yet, then run the
commands in order. The first two lines are the only ones you edit.

```sh
PIPELINE=$HOME/agent-pipeline
TOY=$HOME/toy
cp -r "$PIPELINE/examples/toy" "$TOY"
cd "$TOY"
git init -q -b main
git add -A
git commit -qm "toy seed"
node "$PIPELINE/.claude/tools/install.mjs" init . --source "$PIPELINE"
git add -A
git commit -qm "install the pipeline"
node .claude/tools/backlog-check.mjs --check
node .claude/tools/preflight.mjs --quiet
node --test 'tests/*.test.mjs'
```

What these do: copy the toy out of the framework repo, make it a git repository, install the
framework files into its `.claude/` (hooks, agents, skills, tools), then check the backlog,
the configuration gate that `/step` runs first, and the toy's own tests. Each command should
print no error and exit 0. `install.mjs` also prints the two `settings.json` hook lines it did not
wire (session-digest and read-log, in the `$CLAUDE_PROJECT_DIR` form) and notes that
guard-write-scope.sh is wired per agent; the toy's `.claude/settings.json` already wires both,
and install leaves that file as it is.

Copy the toy as it is. It carries a `.claude/rules/guarded-scope.md` and the empty
`docs/superpowers/plans/`, `docs/superpowers/specs/` and `.claude/tools/tests/` directories
(kept by `.gitkeep` files) because the configuration gate (`preflight.mjs`, which `/step` runs
before anything else) refuses a project without them. Deleting any of them makes the gate fail.

## 2. Run the step in Claude Code

1. Open Claude Code **at the toy's root** (`cd "$TOY" && claude`), not in a worktree and not in a
   subdirectory. Claude Code first asks whether you trust the folder; answer yes (the project's hooks run only once you do).
2. Recommended: index the toy with the codebase-memory MCP: ask Claude to index this repository
   (the `index_repository` tool). `/step` calls `index_status` for the project, named by its
   absolute path with slashes turned into dashes; with no index it warns, recommends indexing and
   goes on, and its planner and reviewer use text search.
3. Run:

   ```text
   /step T1
   ```

   T1 is the toy's one planned item, "slugify trims leading and trailing dashes". Its gap is real:
   `slugify('  Hello World! ')` returns `-hello-world-`, and `docs/spec.md` says a slug has no
   dash at either end.
4. Let it run. `/step` plans the item, builds it in a worktree under `.worktrees/`, has the work
   reviewed, and merges. It stops for you at the owner decisions: anything that spends money, deletes
   data outside its worktree, or contradicts a decided line in the spec, and a plan it proposes
   to split. Read what it asks, answer, and it goes on.

## 3. See the result

Back in a shell at `$TOY`:

```text
git log --oneline -5      # a merge commit from step/T1-... is on main
node --test 'tests/*.test.mjs'        # the new test for the trimmed dashes passes
node .claude/tools/backlog-check.mjs --check   # exit 0
```

The item `.claude/backlog/items/T1-slugify-trims-dashes.md` now reads `status: closed`, and
`.claude/backlog.md` shows it closed. The ledger of the run (plan, reports, reviews) is under
`.superpowers/sdd/`, and its plan under `docs/superpowers/plans/`.

## If something stops

- `preflight.mjs` prints a `✗` line: it names the missing file or setting; fix that, rerun it.
- `/step` says `graph: absent`: it goes on with text search. To use the graph (recommended), do step 2 of section 2 again, from the toy's root, and run `/step` again.
- `/step` says the session is inside a worktree: reopen Claude Code at the toy's root.
