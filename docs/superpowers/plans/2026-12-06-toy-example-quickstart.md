# Toy Example Repo and Quickstart Implementation Plan

For agentic workers: REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans

**Goal:** A small sample project ships in this repo at `examples/toy/` with one planned backlog item, and `docs/quickstart.md` takes a newcomer from an empty directory to that item merged with `/step` in about five minutes; the mechanical half of the quickstart (copy, git init, install, hook wiring, `--check`, preflight, the toy's own tests) is checked by an automated test, and the agent half (`/step` from planned to merged) by one recorded live run at close-out.
**Architecture:** `examples/toy/` is a seed tree, not a git repo: a tiny Node module with a failing-free test, a one-section spec, `CLAUDE.md`, `.claude/settings.json` wiring the three framework hooks, and `.claude/backlog/` holding one planned step item. The quickstart copies it out, runs `git init`, then `node <pipeline>/.claude/tools/install.mjs init . --source <pipeline>`. `.claude/tools/tests/toy-example.test.mjs` replays exactly the quickstart's shell block in a temp dir and asserts each command exits 0. Nothing in the shipped set (`.claude/framework.json`) changes.
**Tech Stack:** Node ESM, `node:test`, `node:child_process` execFileSync for git and node; Markdown.
**Spec:** docs/research-plan.md
**Backlog item:** F25 (F21 › F25)

## Owner decisions
- 2026-12-06 — ruling (planner) — the quickstart lives in `docs/quickstart.md` now; F26 (README) links or embeds it and does not rewrite its commands. Why: F26 depends on F25 and the README is F26's work, but F25's Done when needs a text to check. Cost if wrong: F26 moves the text into README.md and repoints the test's path (one constant).
- 2026-12-06 — ruling (planner) — "what the quickstart is checked against": (a) `toy-example.test.mjs` runs the quickstart's one `sh` fenced block, command by command, in a temp copy and requires exit 0 for each, so the doc and the test cannot drift; (b) the `/step` half needs a live Claude Code session and cannot run in `node --test`; it is checked by one run at close-out: a fresh session in a fresh copy, given only `docs/quickstart.md`, runs `/step` on the toy item to a merge on the toy's `main`; the result and every friction point go on F25 as evidence. F27 later repeats it with an outsider. Cost if wrong: the live run finds a gap and the step fixes the doc or the toy before close.
- 2026-12-06 — ruling (planner) — the toy is a seed directory inside this repo, not a separate repo. Why: local only, no remote (CLAUDE.md); a nested `.git` cannot be committed. Cost if wrong: B6 publishing moves it to its own repo.

## Global Constraints
- Full check before each commit, from the worktree root, must exit 0: `node .claude/tools/backlog-check.mjs --check && node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-12-06-toy-example-quickstart.md && node --test '.claude/core/tests/*.test.mjs' && node --test '.claude/tools/tests/*.test.mjs'`.
- No change to `.claude/framework.json`, to any shipped file, or to existing tests. Files outside `.claude/` are not in the shipped set, so `shipped-generic.test.mjs` does not scan `examples/`; still, the toy names no project-specific term (no Rust, cargo, agent-world, economy).
- The toy uses Node built-ins only (no npm install, no package dependencies); its test runs as `node --test`.
- Tests build throwaway dirs with `mkdtempSync(join(tmpdir(), …))` and run git with `-c user.name=t -c user.email=t@t -c maintenance.auto=false -c gc.auto=0` (form used by the install tests).
- The toy's backlog must pass the installed `backlog-check.mjs --check` run from inside the toy copy; the implementer checks the id prefix and the backlog.md index format against `.claude/core/` (the checker), not by guess, and copies an index row shape from this repo's `.claude/backlog.md`.

## Review Focus
- The test runs the commands parsed out of `docs/quickstart.md` (the single ```sh block), not a hand-copied list: editing the doc changes what is tested.
- After install, `.claude/settings.json` in the toy wires all three hooks install.mjs names (`session-digest.sh`, `read-log.sh`, `guard-write-scope.sh`) and install leaves it byte-identical.
- The toy item is small enough that `/step` plans it as one or two tasks, and its Done when is checkable by the toy's own test.
- Prerequisites the quickstart lists match what `/step` section 0 needs (Claude Code, Node, git, the superpowers plugin, the codebase-memory MCP index of the toy) — nothing assumed silently.

## Deferred records
- F24-D2 — left — an unused import in shipped-generic.test.mjs; this step only adds a new file in `.claude/tools/tests/`
- F34-D2 — left — a dead variable in study-refs.test.mjs; this step only adds a new file in `.claude/tools/tests/`
- F23-D1 — left — the deferred-backfill core-path expansion is core cleanup; this step only adds a new test file in `.claude/tools/tests/`
- F7-D1 — left — the intro of docs/research-plan-keys.md omitting A1 is a research-doc fix; this step only adds `docs/quickstart.md` beside it

### Context
Item F25: parent F21, depends [F24] (closed), spec docs/research-plan.md. "Done when: A small sample project where one item goes from planned to merged using the README alone". Spec row B3: "| B3 | step | Toy example repo and a 5-minute quickstart | A small sample project where one item goes from planned to merged using the README alone | B2 |". B4 (F26) "Write the README | The thesis, the seven principles, what is specific to Claude Code, the known limits, and a licence" depends on B3. B5 (F27, criterion): "One outside person, or a fresh session given only the README, completes B3's quickstart; the friction points are logged". The spec has no `#### Rules` block, so no rule trace. Open deferred records (F23-D1, F24-D1, F24-D2, F34-D1, F34-D2, F7-D1) touch `.claude/tools/lib/…`, `.claude/tools/backlog-view/routes.mjs`, `.claude/tools/tests/shipped-generic.test.mjs`, `.claude/tools/tests/study-refs.test.mjs`, `.claude/tools/tests/deferred-backfill.test.mjs`, `scripts/study-refs.mjs`, `docs/research-plan-keys.md`; none equals or shares a directory with this plan's Files (new test `.claude/tools/tests/toy-example.test.mjs` shares `.claude/tools/tests/` with F24-D2/F34-D2 by directory). F24-D2 and F34-D2 therefore meet and are left.

Install CLI (`.claude/tools/install.mjs`): usage `install.mjs init <target> [--source <dir>] [--ref <ref>] [--force]`; source defaults to the repo holding install.mjs, ref to HEAD; init refuses if `.claude/framework.lock.json` exists; it prints `init: <commit> (<ref>): N written, 0 deleted` then "settings.json is not touched; wire the framework hooks in .claude/settings.json:" and one line per hook: `"command": "bash .claude/hooks/<h>"` for `HOOKS = ['session-digest.sh', 'read-log.sh', 'guard-write-scope.sh']`. Manifest `.claude/framework.json`: include tools/, core/, agents/, skills/, rules/spec-rules.md, hooks/guard-write-scope.sh, hooks/read-log.sh, hooks/session-digest.sh; exclude tools/tests/, core/tests/.

This repo's `.claude/settings.json` wiring (shape to copy into the toy): SessionStart matcher "startup|resume|clear" → `bash "$CLAUDE_PROJECT_DIR/.claude/hooks/session-digest.sh"` (timeout 10); PostToolUse matcher "Read|mcp__codebase-memory-mcp__get_code_snippet" → `bash "$CLAUDE_PROJECT_DIR/.claude/hooks/read-log.sh"` (timeout 5); permissions allow `Bash(node .claude/tools/backlog-check.mjs:*)`, `Bash(node .claude/tools/preflight.mjs:*)`, `Bash(node .claude/tools/validate-plan.mjs *)`, `Bash(node .claude/tools/run-marker.mjs:*)`. The toy also wires guard-write-scope.sh (find its event and matcher in the hook's header comment).

`/step` section 0 (`.claude/skills/step/SKILL.md`): runs `node ${CLAUDE_PROJECT_DIR}/.claude/tools/preflight.mjs --quiet --exit-zero` (any error stops), then `mcp__codebase-memory-mcp__index_status` for the project; "if the project is not indexed, stop". It also lists `~/.claude/plugins/cache/*/superpowers/*/skills/subagent-driven-development/scripts`, so the superpowers plugin is a prerequisite. Backlog index `.claude/backlog.md` row shape: `| id | kind | parent | role | status | title | plan |` between `<!-- backlog:index:begin -->` markers.

### Task 1: The toy seed project
**Files:**
- Create: `examples/toy/CLAUDE.md`, `examples/toy/src/slug.mjs`, `examples/toy/tests/slug.test.mjs`, `examples/toy/docs/spec.md`, `examples/toy/.claude/settings.json`, `examples/toy/.claude/backlog.md`, `examples/toy/.claude/backlog/items/<id>-<slug>.md`, `examples/toy/.gitignore` (`.worktrees/`, `.claude/.cache/`)
- Test: `.claude/tools/tests/toy-example.test.mjs`

**Interfaces:**
- Consumes: `install.mjs init`, `backlog-check.mjs --check`, `preflight.mjs` from the installed copy.
- Produces: a seed tree whose one planned item (e.g. "slugify trims leading and trailing dashes", Done when: `node --test tests/` covers it) `/step` can take to merge.

- [ ] **Step 1:** Write `toy-example.test.mjs` with a hard-coded command list for now: copy `examples/toy` to a temp dir (`cpSync` recursive), `git init -b main`, add, commit, `node <repo>/.claude/tools/install.mjs init . --source <repo>` (source = this worktree, ref HEAD of it), commit, then `node .claude/tools/backlog-check.mjs --check`, `node .claude/tools/preflight.mjs --quiet`, `node --test tests/`; assert each exits 0 and that settings.json is byte-identical before and after init. Run: fails (no toy).
- [ ] **Step 2:** Write the toy files; `src/slug.mjs` passes its present test; the planned item names a gap the test does not yet cover. Toy `CLAUDE.md` states the test command and the backlog check.
- [ ] **Step 3:** Run the test and the full check; fix until green (preflight findings that the toy cannot satisfy are fixed in the toy, never by editing preflight).
- [ ] **Step 4: Commit** — `F25: toy example seed project and its install smoke test`

### Task 2: The quickstart and the doc-driven check
**Files:**
- Create: `docs/quickstart.md`
- Modify: `.claude/tools/tests/toy-example.test.mjs`, `CLAUDE.md` (one line pointing to `examples/toy/` and `docs/quickstart.md`)
- Test: `.claude/tools/tests/toy-example.test.mjs`

**Apart:** Task 1 is the toy and its install; this task is the prose a reader follows and a test change that makes the doc the source of the commands, judged on its own.

**Interfaces:**
- Consumes: Task 1's toy and test.
- Produces: `docs/quickstart.md` with prerequisites (Node, git, Claude Code, the superpowers plugin, codebase-memory MCP), exactly one ```sh block holding the setup commands with `PIPELINE` as the path variable, then the in-session part: open Claude Code in the toy, index it, run `/step <id>`, approve at the owner stops, see the merge on `main` and the item closed.

- [ ] **Step 1:** Change the test to read `docs/quickstart.md`, extract the single `sh` block (fail if zero or more than one), substitute `PIPELINE` with the worktree path and the target dir with the temp dir, and run each non-comment line with `bash -c` in sequence; keep the settings.json and toy-test assertions. Run: fails (no doc).
- [ ] **Step 2:** Write `docs/quickstart.md`; add the CLAUDE.md line.
- [ ] **Step 3:** Run the test and the full check.
- [ ] **Step 4:** Live run (orchestrator, before close-out): fresh Claude Code session in a fresh copy made by the doc's own commands, given only `docs/quickstart.md`, `/step` on the toy item to a merge; record outcome and friction points for F25 evidence; fix doc or toy for each blocker and re-run the check.
- [ ] **Step 5: Commit** — `F25: 5-minute quickstart; the smoke test runs its commands`
