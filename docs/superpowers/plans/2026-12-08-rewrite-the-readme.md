# Rewrite the README Implementation Plan

**Goal:** README.md reads as one composed document written for a user: Claude Code and OpenCode described in the same shape under one install block, the known limits cut to those that affect a user, and internal development state moved out (the guarded-scope gate gap becomes its own backlog item, F45).
**Architecture:** Two tasks. Task 1 opens the backlog item F45 for the configuration-gate gap (a new item file plus the regenerated index in `.claude/backlog.md`). Task 2 rewrites `README.md` around every string the existing tests pin, and edits `graph-optional-text.test.mjs` only where it pins the removed "Tied to Claude Code" limit. No pipeline, installer or shipped file changes.
**Tech Stack:** Markdown; Node ESM, `node:test`.
**Spec:** docs/research-plan.md
**Backlog item:** F44

## Owner decisions
- 2026-12-08 — owner — "Just do F44": F44 runs ahead of the queue order (F28, F8, F29 still planned).
- 2026-12-08 — ruling (planner) — **Plan whole, no split.** One responsibility (the README and the record of what leaves it); no outside work needs a part on `main` first; guarded scope is none (`.claude/rules/guarded-scope.md` is absent). The F45 item is a separate task, not a separate step: it is the Scope's own clause ("the gate gap as its own backlog item"). Cost if wrong: a re-plan.
- 2026-12-08 — ruling (planner) — **A third test pins the removed limit; it is edited.** The Scope names `readme.test.mjs` and `harness-contract-text.test.mjs` as the tests that must still pass, but `graph-optional-text.test.mjs` also asserts the README contains `**Tied to Claude Code.**`, the very limit the item's Evidence calls a contradiction. Task 2 changes only that one assertion (to the new OpenCode-pending limit and a negative check on the old label), under the Scope's own principle "edited only where a pinned string moved with its text". `readme.test.mjs` and `harness-contract-text.test.mjs` need no edit: the composed README keeps every string they pin. Cost if wrong: one assertion line.
- 2026-12-08 — ruling (planner) — **Internal state is dropped from the README, not moved to a new docs file.** "Local only" and "`main` is the pinned release" are already in CLAUDE.md (the developer's page); the spec-rule auto-load caveat is recorded in the F40 plan's owner decisions (`docs/superpowers/plans/2026-12-07-configurable-artifact-paths.md`); the gate gap goes to F45 (Task 1). The README keeps one user-facing sentence that `.claude/paths.json` sets the artifact directories, because `artifact-paths-text.test.mjs` requires README.md to name `.claude/paths.json` and the setting itself is a user feature. Cost if wrong: a later docs page holds the dropped lines.
- 2026-12-08 — ruling (planner) — **Known limits are exactly the Scope's list:** needs Claude Code or OpenCode; Node 22.18 or later; MCP server optional (what going without it costs is not measured); no measured benefit claimed; OpenCode live run pending. The current "The `/step` half of the quickstart is not machine-checked" limit is about this repo's test coverage, not a user's run, and is dropped. Cost if wrong: one bullet added back.

## Global Constraints
- Full check before each commit, from the worktree root, must exit 0: `node .claude/tools/backlog-check.mjs --check && node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-12-08-rewrite-the-readme.md && node --test '.claude/core/tests/*.test.mjs' && node --test '.claude/tools/tests/*.test.mjs'`. `preflight.mjs` is not in the chain: it exits 1 on `main` (F39-D2, F39 ruling), the defect F45 records.
- Do not change what the pipeline or the installer does: no edit to `.claude/framework.json`, any shipped file, `CLAUDE.md`, `docs/quickstart.md`, `docs/harness-contract.md`, `docs/opencode-trial.md` or `examples/toy/`. The F38 live quickstart run is out of scope.
- Test edits: only the one assertion in `.claude/tools/tests/graph-optional-text.test.mjs` named in Task 2. `readme.test.mjs` and `harness-contract-text.test.mjs` stay unedited.
- The README names no project-specific term (the deny pattern in `readme.test.mjs`, and `agent-world`), and never `superpowers plugin` or `plugins/cache`.
- The README claims no measured benefit and quotes no study number.

## Review Focus
- The README reads as one document written for a user, not a patched file: Claude Code and OpenCode appear in the same shape (the same sub-points, in the same order) under the Harnesses section, and one install block covers both. No sentence contradicts another (in particular, nothing says the pipeline is tied to Claude Code while the support line names OpenCode).
- Known limits are exactly the five in the Scope, each stated for a user.
- None of the internal state is left: "Local only", "no remote", "`main` is the pinned release", the guarded-scope gate gap, the spec rule's auto-load. Principle 5 (pinned self, a design principle) stays.
- Every fact in the README is still true against the repo (the Context excerpts carry the current README, the quickstart prerequisites and CLAUDE.md's install line); nothing is invented about OpenCode beyond what the current README and quickstart say.
- F45 is a well-formed item that says what the gap is and cites F25-D1 and F39-D2, and `backlog-check --check` is clean with the regenerated index.
- The only test edit is the one assertion named in Task 2.

## Deferred records
- F23-D1 — left — deferred-backfill core-path cleanup; this step edits one assertion in graph-optional-text.test.mjs and meets it only by sharing `.claude/tools/tests/`
- F24-D2 — left — shipped-generic.test.mjs is not edited; meets only by sharing `.claude/tools/tests/`
- F34-D2 — left — a dead variable in study-refs.test.mjs, not edited; meets only by sharing `.claude/tools/tests/`
- F35-D1 — left — preflight-installed.test.mjs temp cleanup, not edited; meets only by sharing `.claude/tools/tests/`
- F25-D1 — left — the preflight guarded-scope requirement moves to the new item F45 (Task 1), which does the fix; this step removes it from the README only
- F39-D2 — left — preflight's false findings on main are cited by F45 (Task 1) and fixed there, not here

### Context

**Item F44** (`.claude/backlog/items/F44-rewrite-the-readme.md`):
~~~text
## Evidence
- 2026-12-08 — owner feedback after F43: the README reads as a patched file (OpenCode appended to Try it, Harnesses and Known limits; "Tied to Claude Code" contradicts "Supported harnesses: Claude Code, OpenCode"), and internal development state does not belong on a reader's first page

## Scope
Done when: README.md reads as one composed document written for a user, with Claude Code and OpenCode described in the same shape under one install block; the limits it lists are only those that affect a user (needs Claude Code or OpenCode, Node 22.18 or later, MCP server optional, no measured benefit claimed, OpenCode live run pending); internal development state (local only, main as pinned release, the guarded-scope gate gap, paths.json auto-load detail) leaves the README, the gate gap as its own backlog item and the rest in docs/ or dropped; readme.test.mjs and harness-contract-text.test.mjs still pass, edited only where a pinned string moved with its text.
Not in scope: changing what the pipeline or installer does; the F38 live quickstart run.
~~~
Item frontmatter form (F44): `id`, `title` (double-quoted), `kind: step`, `status: planned`, `order`, `spec: docs/research-plan.md`, `depends` (inline list, omitted when none); body `## Evidence`, `## Decisions` (empty), `## Scope` with `Done when:` and `Not in scope:`. Highest `order:` in use is 87 (F44); ids run F1 to F44, so F45 is free.

**Current README.md (whole, the text Task 2 rewrites):**
~~~~markdown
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
- On OpenCode, the same quickstart runs with the adapter that `install.mjs --harness opencode` generates: see [its OpenCode section](docs/quickstart.md#2b-or-run-the-step-in-opencode).

The quickstart's commands live there and are not repeated here.

## Harnesses

The pipeline has three layers.

- **The core** is the backlog checker and writer, the plan validator and their libraries, in `.claude/core/`. They are Node scripts that use built-ins only (no `npm install`) and are run from a shell, for example `node .claude/tools/backlog-check.mjs --check`. Nothing in them needs a particular coding agent, so this layer is the portable part.
- **The contract**, [docs/harness-contract.md](docs/harness-contract.md), states what any harness must provide to run the pipeline (C1–C8: spawn, write scope, tool scope, session digest, read log, code search, shell, prompt dialect).
- **The adapter** ties the core to one harness: hooks, agents, the `/step` skill and the scripts in `.claude/tools/`. Each harness needs its own.

Supported harnesses: Claude Code, OpenCode (generated by `install.mjs --harness opencode`; its live run is logged in [docs/opencode-trial.md](docs/opencode-trial.md)).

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
node .claude/tools/install.mjs init <target> [--source <dir>] [--ref <ref>] [--force] [--harness opencode] [--model <tier>=<provider/model>]
node .claude/tools/install.mjs sync <target> [--ref <ref>] [--harness opencode] [--model <tier>=<provider/model>]
```

`init` copies the framework files (listed in `.claude/framework.json`) from a git ref and writes `.claude/framework.lock.json`; `sync` updates and removes files by that lock. Neither touches the backlog. Without `--harness`, neither touches anything outside `.claude/`.

The OpenCode adapter is generated by `--harness opencode` (or by `sync` when the lock records it) from the same files:

- **Agents** in `.opencode/agents/`: one per role and model tier (`planner-opus`, `planner-sonnet`, … `saboteur-sonnet`), because OpenCode sets the model in the agent file only. `--model opus=<provider/model>` or `--model sonnet=<provider/model>` overrides a tier, and the lock keeps the override for `sync`.
- **Write and tool scope** are each agent's `permissions` list, with the plans and ledger directories read from `.claude/paths.json`; no hook is needed.
- **The `/step` command** (`.opencode/commands/step.md`) runs the configuration gate and the digest, then loads the same `step` skill through a table of Claude Code idioms and their OpenCode equivalents.
- **The plugin** (`.opencode/plugins/pipeline.js`) writes the read log and adds the backlog digest once per session.
- **Prompt fragments** are the `harness:opencode` blocks in `.claude/adapters/opencode/fragments/`: plain tool calls, no scripts.
- **MCP servers are yours** to configure in `opencode.json`; install does not write it.

## Known limits

- **Local only.** There is no remote repository and no release process yet.
- **`main` is the pinned release.** Pinning (principle 5) is real for a step's own worktree, but there is no versioned, pinned install yet; until there is, the `main` branch of this checkout is the release that the hooks run.
- **The `/step` half of the quickstart is not machine-checked.** A test runs the quickstart's setup commands. Running `/step` itself needs a live Claude Code session, so `node --test` does not cover it.
- **Guarded scope is called optional but the installed gate asks for it.** The project instructions say the guarded-scope rules file is optional, yet the configuration gate that `/step` runs first refuses a project without `.claude/rules/guarded-scope.md` (with a non-empty list of paths) and the `docs/superpowers/plans`, `docs/superpowers/specs` and `.claude/tools/tests` directories. This is a known gap, recorded and not fixed.
- **Artifact directories are configurable, the spec rule's auto-load is not.** `.claude/paths.json` (keys `plans`, `specs`, `ledger`, each optional; defaults docs/superpowers/plans, docs/superpowers/specs, .superpowers/sdd) sets where plans, specs and the ledger live. The spec rule (`.claude/rules/spec-rules.md`) still auto-loads by the default specs glob, so a project that moves its specs loses only that auto-load.
- **Tied to Claude Code.** The adapter assumes Claude Code. The OpenCode adapter is generated and tested file by file, but no live OpenCode run has been made yet; [docs/opencode-trial.md](docs/opencode-trial.md) is where it will be logged. The codebase-memory MCP server is recommended, not required; what going without it costs in plan quality and tokens is not measured.
- **No measured benefit is claimed.** This README argues a design; it does not show that the design beats the alternatives.

## Licence

MIT. The full text is in the `LICENSE` file at the root of the repository.
~~~~

**What the README tests pin** (none of them may fail; the strings below must be in the composed README):

`.claude/tools/tests/readme.test.mjs` (unedited):
~~~js
const DENY = /\bcargo\b|wasm32|\bRust\b|pure-crates|prompts\.md|\bSpark\b|world-core|economy|paid[- ]run|crates\//;
const HEADINGS = ['Thesis', 'Principles', 'Harnesses', 'Known limits', 'Licence'];
// each '## ' + h is a whole line
// 'Principles holds exactly seven numbered items' (lines /^\d+\. /, in order 1..7)
// 'every relative link target exists' (outside fences; at least 2 relative links)
assert.match(text, /\]\(docs\/quickstart\.md\)/);
assert.match(text, /\]\(examples\/toy\/?\)/);
// no line matches DENY or /agent-world/
// the licence named under ## Licence (MIT) equals LICENSE's first line
~~~

`.claude/tools/tests/harness-contract-text.test.mjs` (unedited; `section` returns the lines up to the next `## `, outside fences, or null when the heading is missing, and the Try it check calls `.join` on it):
~~~js
assert.ok(lines.includes('## Harnesses'), 'missing ## Harnesses')
assert.ok(!lines.includes('## What is specific to Claude Code'), 'old heading still present')
const s = section(lines, '## Harnesses', /^## /)
for (const w of ['](docs/harness-contract.md)', 'close-measures.mjs', 'step-measures.mjs', '~/.claude/projects', 'read-log.sh', 'REPL', 'OpenCode', 'not recorded']) {
  assert.ok(t.includes(w), 'Harnesses lacks: ' + w)
}
assert.ok(s.some((l) => l.startsWith('- **Prerequisites for')), 'Prerequisites bullet missing')
...
const tryIt = section(readme, '## Try it', /^## /).join('\n')
assert.ok(tryIt.includes('OpenCode'), 'Try it lacks OpenCode')
assert.ok(tryIt.includes('--harness opencode') || /\]\(docs\/quickstart\.md#[^)]*opencode[^)]*\)/.test(tryIt), ...)
const harnesses = section(readme, '## Harnesses', /^## /).join('\n')
assert.ok(harnesses.includes('Supported harnesses: Claude Code, OpenCode'), 'Harnesses lacks the support line')
~~~

`.claude/tools/tests/graph-optional-text.test.mjs` (the one assertion Task 2 edits is the last line here):
~~~js
test('README lists codebase-memory as recommended, not required', () => {
  const readme = read('README.md')
  const t = flat(readme)
  assert.ok(!t.includes('stops when the project is not indexed'), 'old prerequisite')
  assert.ok(!t.includes('Tied to Claude Code and one add-on'), 'old limit')
  const pre = readme.split('\n').find((l) => l.startsWith('- **Prerequisites for `/step`**'))
  assert.ok(pre, 'prerequisites line')
  for (const w of ['codebase-memory', 'recommended, not required', 'text search']) assert.ok(pre.includes(w), w)
  assert.ok(t.includes('**Tied to Claude Code.**'), 'new limit')
})
~~~
(`flat` collapses whitespace runs to one space.)

`.claude/tools/tests/artifact-paths-text.test.mjs` (unedited):
~~~js
test('the text names .claude/paths.json', () => {
  for (const f of ['.claude/agents/planner.md', '.claude/agents/reviewer.md', '.claude/agents/implementer.md', '.claude/skills/step/SKILL.md', 'README.md', 'CLAUDE.md'])
    assert.ok(read(f).includes('.claude/paths.json'), f)
})
~~~

`.claude/tools/tests/step-own-scripts-text.test.mjs` (unedited):
~~~js
for (const f of ['README.md', 'docs/quickstart.md']) {
  assert.ok(!t.includes('superpowers plugin'), f + ' superpowers plugin');
  assert.ok(!t.includes('plugins/cache'), f + ' plugins/cache');
}
~~~

**docs/quickstart.md** headings: `## Prerequisites`, `## 1. Set up the toy`, `## 2. Run the step in Claude Code`, `## 2b. Or run the step in OpenCode` (anchor `#2b-or-run-the-step-in-opencode`), `## 3. See the result`, `## If something stops`. Its prerequisites:
~~~text
- **Node.js** 22.18 or later (built on v24). The tools and the toy's tests use built-ins only; no `npm install`. Node runs the `.ts` scripts of `/step` directly, which needs a release with type stripping on by default.
- **git**, with `user.name` and `user.email` set, because the setup makes commits.
- **Claude Code**, signed in. Or, instead, **OpenCode** with a signed-in model provider (section 2b).
- **The codebase-memory MCP server** (recommended, not required) configured in Claude Code (its
  tools are named `mcp__codebase-memory-mcp__*`), or in OpenCode's `opencode.json` (named `codebase-memory-mcp_*`). Without an index of the project, `/step` warns and goes on with text search.
~~~
`docs/` holds `quickstart.md`, `harness-contract.md`, `opencode-trial.md`, `research-plan.md`, `research-plan-keys.md`.

**CLAUDE.md lines that already carry the internal state the README drops:**
~~~text
The development pipeline extracted from agent-world on 2026-12-06 (tag
framework-extraction-point there). Local only for now: no remote.
- Pinned self: hooks run from this main checkout, and steps change files in
  worktrees, so a change in progress never runs the pipeline it changes. Until
  F3 gives a real pinned install, `main` is the pinned release.
- Artifact paths: an optional project file .claude/paths.json (`{ "plans", "specs", "ledger" }`, each optional) sets the plans, specs and ledger directories, defaults docs/superpowers/plans, docs/superpowers/specs, .superpowers/sdd; ...
~~~
F40 plan owner decision (keeps the auto-load caveat on record): "`.claude/rules/spec-rules.md` keeps its `paths:` glob `docs/superpowers/specs/**` ... A project with other specs paths loses the rule's auto-load only; recorded as a known limit in README."

**The gate gap, as already recorded:**
~~~text
- F25-D1 — installed preflight requires .claude/rules/guarded-scope.md with a non-empty paths list and the docs/superpowers/plans, docs/superpowers/specs and .claude/tools/tests dirs, though CLAUDE.md calls guarded scope optional; the toy carries them as a workaround
  - touches: `.claude/tools/preflight.mjs`, `CLAUDE.md`
  - left by: 2026-12-06 — F35 — the guarded-scope.md and directory requirement is the rule-file and missing-path checks in `lib/preflight-rules.mjs`, not agent selection; the install test seeds from `examples/toy/`, which carries the workaround; proposed for a new item with the CLAUDE.md false positives
  - left by: 2026-12-07 — F40 — the guarded-scope requirement and `.claude/tools/tests` dir stay; this step only makes the plans/specs requirement follow the config
- F39-D2 — preflight.mjs exits 1 on main: false missing-path on optional guarded-scope.md, install-only framework.lock.json and a brace pattern in CLAUDE.md
  - touches: `.claude/tools/preflight.mjs`
~~~
F35 Decisions: "no backlog item opened inside F35 for the missing-path false positives (brace-glob shim path, .claude/framework.lock.json in the source repo) or the guarded-scope requirement (F25-D1); the step reports them to the owner". F44's Scope now asks for that item.

`backlog-check.mjs` usage: `backlog-check.mjs [--check | --summary] [--root <dir>]`; with no flag it rewrites the index region of `.claude/backlog.md`, then reports as `--check`. `--check` fails when the index is stale.

### Task 1: Open F45 for the configuration-gate gap
**Files:**
- Create: `.claude/backlog/items/F45-configuration-gate-requires-optional-guarded.md`
- Modify: `.claude/backlog.md` (index region, regenerated by `backlog-check.mjs`)
- Test: `.claude/backlog.md` (checked by `backlog-check --check`)

**Interfaces:**
- Consumes: F25-D1 and F39-D2 as quoted in Context; F44's item form.
- Produces: item F45, `status: planned`, listed in the index; Task 2's README no longer needs to state the gap.

- [ ] **Step 1: Write the item file** with frontmatter `id: F45`, `title: "Configuration gate requires the optional guarded scope"`, `kind: step`, `status: planned`, `order: 88`, `spec: docs/research-plan.md` (no `parent`, no `depends`). Body: `## Evidence` with one line `` - 2026-12-08 — moved out of the README by F44: the configuration gate (`preflight.mjs`, rule-file and missing-path checks in `lib/preflight-rules.mjs`) refuses a project without `.claude/rules/guarded-scope.md` (with a non-empty paths list) and the plans, specs and `.claude/tools/tests` directories, though CLAUDE.md calls guarded scope optional; recorded as F25-D1 and F39-D2 (preflight also exits 1 on main for install-only `.claude/framework.lock.json` and a brace pattern in CLAUDE.md) ``; an empty `## Decisions`; `## Scope` with `Done when: the configuration gate passes a project that has no .claude/rules/guarded-scope.md (guarded scope then none) and does not require directories the project has not configured; preflight.mjs exits 0 on main; F25-D1 and F39-D2 are taken.` and `Not in scope: what guarded scope does when the file is present.`
- [ ] **Step 2: Regenerate the index**: run `node .claude/tools/backlog-check.mjs` (no flag) from the worktree root; `.claude/backlog.md` gains the F45 row.
- [ ] **Step 3: Run** `node .claude/tools/backlog-check.mjs --check`; it exits 0 with no finding.
- [ ] **Step 4: Run the full check** from Global Constraints; it exits 0.
- [ ] **Step 5: Commit** — `backlog(F45): configuration gate requires the optional guarded scope (from F44)`.

### Task 2: Compose the README
**Files:**
- Modify: `README.md`
- Modify: `.claude/tools/tests/graph-optional-text.test.mjs` (one assertion)
- Test: `.claude/tools/tests/readme.test.mjs`, `.claude/tools/tests/harness-contract-text.test.mjs`, `.claude/tools/tests/graph-optional-text.test.mjs`, `.claude/tools/tests/artifact-paths-text.test.mjs`, `.claude/tools/tests/step-own-scripts-text.test.mjs`

**Interfaces:**
- Consumes: the current README and the pinned strings (Context); quickstart prerequisites and anchor; CLAUDE.md's install line.
- Produces: a README with sections in this order: `## Thesis`, `## Principles`, `## Try it`, `## Harnesses`, `## Known limits`, `## Licence` (an `## Install` section between Harnesses and Known limits is allowed if it reads better; the install block may also sit inside Harnesses).

- [ ] **Step 1: Edit the pinning assertion first** in `graph-optional-text.test.mjs`: replace `assert.ok(t.includes('**Tied to Claude Code.**'), 'new limit')` with two lines, `assert.ok(!t.includes('Tied to Claude Code'), 'contradicting limit')` and `assert.ok(t.includes('**OpenCode live run pending.**'), 'OpenCode limit')`. Leave every other line of the file as it is. Run `node --test .claude/tools/tests/graph-optional-text.test.mjs` and see the README test fail on the current README (red).
- [ ] **Step 2: Rewrite README.md as one document.** Keep the title and the opening two lines, `## Thesis` (its text may be tightened, the idea unchanged) and `## Principles` (the same seven items in the same order; they are owner-approved). Then:
  - **`## Try it`**: one short paragraph: the quickstart ([`docs/quickstart.md`](docs/quickstart.md)) takes the sample project [`examples/toy/`](examples/toy/) from a bare copy to one backlog item merged with `/step`, on Claude Code or on OpenCode (link [its OpenCode section](docs/quickstart.md#2b-or-run-the-step-in-opencode)); the commands live there and are not repeated.
  - **`## Harnesses`**: the three layers (core, contract with the [docs/harness-contract.md](docs/harness-contract.md) link, adapter) as now; the line `Supported harnesses: Claude Code, OpenCode.`; then the two adapters in the same shape, each a short list with the same labels in the same order: **Agents** (Claude Code: four subagents in `.claude/agents/`; OpenCode: one per role and model tier in `.opencode/agents/`, `--model <tier>=<provider/model>`), **Write and tool scope** (Claude Code: `guard-write-scope.sh` in the planner's and reviewer's frontmatter; OpenCode: each agent's `permissions` list), **`/step`** (the skill; the `.opencode/commands/step.md` command loading the same skill), **Session digest and read log** (`session-digest.sh` and `read-log.sh` hooks, wired by you in `settings.json`, see the toy's; the plugin `.opencode/plugins/pipeline.js`), **Prompt fragments** (the `harness:claude-code` blocks assume Claude Code's REPL tool scripting model; the `harness:opencode` blocks are plain tool calls), **Measures** (`close-measures.mjs` and `step-measures.mjs` read Claude Code transcripts under `~/.claude/projects/`; on OpenCode they are not recorded), **MCP servers** (configured in Claude Code, or in `opencode.json`; install writes neither). Then one bullet that starts exactly `` - **Prerequisites for `/step`** `` and covers both harnesses on one line: Claude Code signed in, or OpenCode with a signed-in model provider; Node.js 22.18 or later and git; the codebase-memory MCP server recommended, not required (without an index, `/step` warns and the planner and reviewer use text search). It must be the only line starting `` - **Prerequisites for `/step`** `` and sit inside Harnesses.
  - **One install block** (inside Harnesses or in `## Install`): the fenced `init` and `sync` commands exactly as now, then one paragraph for both harnesses: `init` copies the framework files (`.claude/framework.json`) from a git ref and writes `.claude/framework.lock.json`, `sync` updates by that lock; without `--harness` nothing outside `.claude/` is touched, with `--harness opencode` the OpenCode agents, command and plugin are generated too and kept by `sync`; neither touches the backlog or `settings.json`; and one sentence that an optional `.claude/paths.json` (keys `plans`, `specs`, `ledger`) sets where plans, specs and the ledger live.
  - **`## Known limits`**: exactly five bold-labelled bullets, user-facing: **Needs Claude Code or OpenCode.** (no other harness has an adapter; the contract says what one needs); **Node.js 22.18 or later.** (why: type stripping for the `.ts` scripts); **The MCP server is optional.** (recommended, not required; what going without it costs in plan quality and tokens is not measured); **No measured benefit is claimed.** (as now); **OpenCode live run pending.** (the adapter is generated and tested file by file, but no full live run has been made; [docs/opencode-trial.md](docs/opencode-trial.md) is where it will be logged).
  - **`## Licence`**: as now (MIT).
  Remove: "Local only", "no remote", "no release process", "`main` is the pinned release", the guarded-scope gate gap, the spec rule's auto-load caveat, "Tied to Claude Code", and the "not machine-checked" limit. Do not write `## What is specific to Claude Code`, `stops when the project is not indexed`, `Tied to Claude Code and one add-on`, `superpowers plugin`, `plugins/cache`, `agent-world`, or anything matching the deny pattern. Every relative link must resolve.
- [ ] **Step 3: Run the README tests**: `node --test .claude/tools/tests/readme.test.mjs .claude/tools/tests/harness-contract-text.test.mjs .claude/tools/tests/graph-optional-text.test.mjs .claude/tools/tests/artifact-paths-text.test.mjs .claude/tools/tests/step-own-scripts-text.test.mjs`; all pass. Then `grep -n -i -E 'local only|pinned release|known gap|refuses a project without|auto-load|Tied to Claude' README.md` prints nothing.
- [ ] **Step 4: Run the full check** from Global Constraints; it exits 0.
- [ ] **Step 5: Commit** — `docs(F44): README as one composed document; Claude Code and OpenCode in one shape, user-facing limits only`.
