# Graph-Optional Step Implementation Plan

**Goal:** With no codebase-memory index (or no codebase-memory server), `/step` warns, recommends indexing and proceeds instead of stopping; the planner and reviewer fall back to text search; the ledger records the graph state as one pre-flight row (`graph: absent` or `graph: indexed`); the README and quickstart list codebase-memory as recommended, not required.
**Architecture:** Text only, no new code. SKILL.md section 0 turns its stop into a warning and names the two states (present, absent); every planner and reviewer spawn is told `graph: absent` when it is absent; 2.6 records the state with the existing `backlog-write ledger <dir> preflight` op in the batch that creates the ledger. The planner's and reviewer's `**Graph first.**` paragraphs carry their own fallback (told `graph: absent`, `index_status` not indexed, or a graph call failing), so the spawn hint is a convenience, not the only signal. A new text test pins the wording and fills the ledger row form through `addPreflight`.
**Tech Stack:** Markdown (agent, skill and user docs), `node:test` with Node built-ins.
**Spec:** docs/studies/2026-12-07-harness-portability/study.md §4, §5, §8
**Backlog item:** F41 (F37 › F41)

## Owner decisions
- 2026-12-07 — owner — "let's leave it as optional, but encouraging it": codebase-memory is optional and recommended (item Decisions, study question 6).
- 2026-12-07 — owner — "Just run F41": premise 1.2 overridden (item Decisions).
- 2026-12-07 — ruling (planner) — the ledger records the graph state as a row of the existing `## Pre-flight scan` table (`ledger <dir> preflight --scope step --what "codebase-memory index" --finding "graph: absent"`), written in every step, `graph: indexed` when present, so "not recorded" and "present" are told apart and a later measure can compare the two. No new ledger op or block. Cost if wrong: one sentence in SKILL.md 2.6 and one test.
- 2026-12-07 — ruling (planner) — the graph is absent when `index_status` reports the project not indexed or the call fails (server not configured); both get the same warning. `/step` only recommends `index_repository` and never indexes on its own (it is not in allowed-tools; indexing is the owner's choice). Cost if wrong: one sentence.
- 2026-12-07 — ruling (planner) — agents learn absence two ways: the `graph: absent` line `/step` adds to every planner and reviewer spawn (stated once in section 0, not at each of the nine spawn sites), and their own `**Graph first.**` fallback (`index_status` not indexed, or a graph call failing). The agents' `tools:` lists keep the codebase-memory names; a tool of an unconfigured server is just unavailable. Cost if wrong: one sentence per spawn site later.
- 2026-12-07 — ruling (planner) — the planner's and reviewer's **Batch reads** bullets keep "graph query"; the `**Graph first.**` fallback governs them. The planner's **Forward what you read.** premise check drops "against the graph" for "against the code". Cost if wrong: a wording pass.

## Global Constraints
- Full check before each commit, from the worktree root, must exit 0: `node .claude/tools/backlog-check.mjs --check && node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-12-07-graph-optional-step.md && node --test '.claude/core/tests/*.test.mjs' && node --test '.claude/tools/tests/*.test.mjs'`.
- `node .claude/tools/preflight.mjs --quiet` stays outside the full check (it fails on `main`, F39-D2). Do not backtick a repo path that does not exist in agent or skill text (preflight's `missingPaths`).
- Keep the bold anchors `**You receive**` and `**Graph first.**` in all four agents (`step-read-ahead-text.test.mjs` slices on them), and the headings `## 0. Configuration gate`, `## 1. Premise`, `## 7. Merge`, `## 8. Report`.
- `docs/quickstart.md` keeps exactly one ```sh fence, unchanged (`toy-example.test.mjs` runs it).
- The shipped set stays generic (`shipped-generic.test.mjs`); no item record is edited; no code under `.claude/core/` or `.claude/tools/` changes except the new test file.
- allowed-tools in SKILL.md is unchanged (no `index_repository`).

## Review Focus
- Section 0 no longer stops for a missing index, and treats a failed `index_status` call (server not configured) the same as "not indexed".
- The graph row is written in the same `batch` as `ledger <dir> init` in 2.6 and survives `ledger … rebuild` (the `ORDER` in `.claude/core/lib/backlog-write-ledger.mjs` keeps `Pre-flight scan`; `.claude/core/tests/ledger-rebuild.test.mjs` has a Pre-flight block in its fixture). Confirm rebuild does not drop it.
- The section 7 re-index sentence applies only with the graph present.
- No remaining sentence in the four agents, SKILL.md, README or quickstart says `/step` stops without an index, or that the planner always queried the graph: `git grep -n -e 'not indexed, stop' -e 'stops when the project' -e 'stops if it is not indexed' -e 'queried the codebase-memory' -- .claude/agents .claude/skills README.md docs/quickstart.md` lists nothing.
- Tests that pass with the change undone: each assertion that looks for new wording is paired with one that the old wording is gone.

## Deferred records
- F23-D1 — left — deferred-backfill path expansion, unrelated; meets only by sharing `.claude/tools/tests/`
- F24-D2 — left — shipped-generic.test.mjs is not edited; meets only by sharing `.claude/tools/tests/`
- F25-D1 — left — preflight's guarded-scope requirement is a separate defect; CLAUDE.md is not edited
- F34-D2 — left — study-refs.test.mjs is not edited; meets only by sharing `.claude/tools/tests/`
- F35-D1 — left — preflight-installed.test.mjs temp cleanup, unrelated
- F39-D2 — left — preflight's false findings on main are a separate defect
- F7-D1 — left — research-plan-keys.md intro; meets only by sharing `docs/`

### Context

#### Item F41
~~~text
Decisions:
- 2026-12-07 — owner — owner: "let's leave it as optional, but encouraging it" — codebase-memory optional, recommended (study question 6)
Scope:
Done when: with no codebase-memory index, /step warns and recommends indexing, then proceeds; the planner and reviewer fall back to text search; the ledger records that the graph was absent; the README lists codebase-memory as recommended, not required.
~~~

#### Study (docs/studies/2026-12-07-harness-portability/study.md)
~~~text
§4: The codebase-memory MCP is supported everywhere, since every column has MCP. It is coupled in three places: the spelled tool names (mcp__codebase-memory-mcp__*, which OpenCode spells codebase-memory-mcp_*), /step §1 stopping when the project is not indexed (SKILL.md:17-19), and the planner's and reviewer's "Graph first" paragraphs. Without it, /step does not start today.
§5.1 C6 code search: the graph MCP if present, else grep. This needs a graph-optional mode in the planner and reviewer, and a /step that warns rather than stops.
§5.5 | P3 | Graph-optional /step | with no codebase-memory index, /step warns and proceeds. The planner and reviewer fall back to grep; the ledger records graph: absent | parent U |
§5.6 "Known limits": split "Tied to Claude Code and two add-ons" into three entries: harness (...); superpowers (until P1); codebase-memory (required until P3).
§7: The effect of a graph-optional mode on plan quality and token cost is unmeasured.
§8.6 Codebase-memory: make it optional (P3), or keep it a hard prerequisite on every harness?
~~~
(matrix.md row 12: "Only the planner and the reviewer use it. The saboteur and the implementer read the planner's ### Context." and "A graph-optional mode could fall back to grep (the planner already lists mcp__fff__*, Grep, Glob).")

#### .claude/skills/step/SKILL.md (worktree, at plan time)
~~~text
5: allowed-tools: Read, Edit, Write, Agent, Skill, mcp__codebase-memory-mcp__index_status, Bash(...), ...
10: ## 0. Configuration gate
12: !`node ${CLAUDE_PROJECT_DIR}/.claude/tools/preflight.mjs --quiet --exit-zero`
14: Empty output above means clean. Any `- ✗` error printed there stops the command
15: (report it, offer to fix it) unless it provably cannot touch this step; then name
16: it, say why, and go on. "Probably unrelated" is not that. Then call
17: `mcp__codebase-memory-mcp__index_status` for this repo's project (its absolute path with
18: slashes as dashes, e.g. `home-lestairon-projects-agent-pipeline`)
19: yourself; if the project is not indexed, stop.
20:
21: You orchestrate; you do not write code or re-read what an agent already read.
...
39: - `ledger <dir> init --plan --branch --worktree --created --written` and `preflight --scope --what --finding` (the orchestrator creates the ledger with these two), `cost …`, ... `rebuild`, `history …`, ...;
40: - `batch --json <JSON array of argv arrays>`, several ops in one call, one check and one write.
...
116: ## 1. Premise (read-only, on the current checkout)
...
162: 3. Spawn `planner` with the item path, the owner's request and the digest; for a
...
186: 6. Set the item `in-progress` with `plan:` and `branch: step/<id>-<slug>`, run
187:    `backlog-check.mjs --root <worktree>` (write mode), and commit the plan, the
188:    item, `.claude/backlog.md`, the ledger, if created, and
189:    the context pack, default .superpowers/sdd/context-packs/<id>.md, if 2.3 wrote it. Set them with
190:    `backlog-write` `item`, its commit naming the plan, the ledger and the pack.
191: 7. **Split proposal.** Run `validate-plan.mjs --split <proposal> --root <worktree>`.
...
332-334: The scripts are the project's own, in `.claude/tools/sdd/`: `workspace`, `task-brief` and `review-package` below mean `node ${CLAUDE_PROJECT_DIR}/.claude/tools/sdd/<name>.ts`. Run them with `-C <worktree>`.
342: **Ledger blocks.** In `progress.md` the cost table and the `Task N:` lines stay where they are. After them come `## Attempts`, ...
365: 2. Spawn `reviewer` with the plan path, task number, commit range, the
366:    implementer's report path and the implementer's `## Summary` (...), and the digest. ...
...
612: ## 7. Merge
679: `git worktree remove <path>`, never `--force`. If `index_status` still shows
680: the old commit a minute after the merge, re-index.
...
686: ## 8. Report
~~~
No paragraph names the moment the ledger is created; 2.6 commits "the ledger, if created". The ledger directory is what `workspace <plan>` prints (`.claude/tools/sdd/workspace.ts`, `workspaceFor(cwd, plan)`).

#### Ledger ops (`.claude/core/backlog-write.mjs`, `.claude/core/lib/backlog-write-ledger-init.mjs`)
~~~text
backlog-write.mjs:211  preflight: [{ scope: 'one', what: 'one', finding: 'one' }, 0, (p, f) => addPreflight(p, f)],
backlog-write.mjs      if (sub === 'init' ? text !== null : text === null) return { error: sub === 'init' ? `${path} already exists` : `no ${path}`, file: path }
ledger-init.mjs  export function initLedger(fields) → text: '# SDD ledger — plan: <plan>', '', 'Branch `<branch>`, worktree `<worktree>` (created <created>; plan written <written>).', '', '## Cost', '| step | agent | model | tokens | duration |', '|---|---|---|---|---|', ''
ledger-init.mjs  const PREFLIGHT_HEAD = ['| scope | what was checked | finding |', '|---|---|---|']
ledger-init.mjs  // fields: { scope, what, finding }. The row goes under the last row of the pre-flight table; a missing table is added under its heading, a missing heading where the block order puts it (before ## Attempts).
ledger-init.mjs  export function addPreflight(progress, fields = {}) → { text } | { error }   (each field one non-empty line without |; row `| ${scope} | ${what} | ${finding} |`)
backlog-write-ledger.mjs:13  const ORDER = ['Cost', 'Pre-flight scan', 'Attempts', 'Summary', 'History', 'Measures', 'Carried minors (deferred)']
~~~

#### Agents (worktree, at plan time)
~~~text
planner.md:11-17  tools: mcp__codebase-memory-mcp__{search_graph,trace_path,get_code_snippet,query_graph,get_architecture,search_code,index_status}; also mcp__fff__grep, mcp__fff__find_files, mcp__fff__multi_grep, Read, Write, Edit, Glob, Grep
planner.md:33  **Graph first.** Query the codebase-memory graph before reading a file; read a file only for text the graph does not carry.
planner.md:35  **Forward what you read.** Paste every excerpt you relied on into the plan's `### Context`, so the implementer and reviewer need not re-read those files. Check the item's premise against the graph and the backlog; if the code no longer matches what the item assumes, say so in `premise` and stop before writing tasks.
reviewer.md:12-18  tools: the same seven codebase-memory tools; also Read, Glob, Grep, Bash, Write, Edit (no fff)
reviewer.md:31  **Graph first.** Query the codebase-memory graph before reading a file; read a file only for text the graph does not carry.
implementer.md:18  **Graph first.** You have no graph tools. The planner queried the codebase-memory graph before reading files and forwarded what it found in the plan's `### Context`; read a file only for text `### Context` does not carry.
saboteur.md:16   (the same sentence as implementer.md:18)
~~~
Each `**Graph first.**` paragraph is one line followed by a blank line. `.claude/tools/tests/step-read-ahead-text.test.mjs` slices `section(impl|rev|planner, '**You receive**', '**Graph first.**')` (lines 56, 102, 196, 230).

#### README.md and docs/quickstart.md (worktree, at plan time)
~~~text
README.md:48  - **Prerequisites for `/step`**: Claude Code, signed in; and the codebase-memory MCP server (`/step` stops when the project is not indexed). Node.js 22.18 or later (type stripping on by default, so Node runs the `.ts` scripts of `/step` directly) and git are needed for the tools.
README.md:62  - **The `/step` half of the quickstart is not machine-checked.** A test runs the quickstart's setup commands. Running `/step` itself needs a live Claude Code session with the MCP server, so `node --test` does not cover it.
README.md:66  - **Tied to Claude Code and one add-on.** The adapter assumes Claude Code and the codebase-memory MCP server.
quickstart.md:13  - **The codebase-memory MCP server** configured in Claude Code (its tools are named
quickstart.md:14    `mcp__codebase-memory-mcp__*`). `/step` stops when the project it works in is not indexed.
quickstart.md:55  2. Index the toy with the codebase-memory MCP: ask Claude to index this repository (the
quickstart.md:56     `index_repository` tool). `/step` calls `index_status` for the project, named by its absolute
quickstart.md:57     path with slashes turned into dashes, and stops if it is not indexed.
quickstart.md:89  - `/step` says the project is not indexed: do step 2 of section 2 again, from the toy's root.
~~~
`.claude/tools/tests/readme.test.mjs` checks the five headings, seven principles, relative links and a deny list; `.claude/tools/tests/step-own-scripts-text.test.mjs` reads README and quickstart for plugin words; `.claude/tools/tests/toy-example.test.mjs` runs the quickstart's one sh fence. None names codebase-memory.

### Task 1: /step, planner and reviewer go on without the graph

**Files:**
- Modify: `.claude/skills/step/SKILL.md` (section 0 lines 16-19, 2.6, section 7 lines 679-680)
- Modify: `.claude/agents/planner.md` (`**Graph first.**`, `**Forward what you read.**`)
- Modify: `.claude/agents/reviewer.md` (`**Graph first.**`)
- Modify: `.claude/agents/implementer.md`, `.claude/agents/saboteur.md` (`**Graph first.**`)
- Test: `.claude/tools/tests/graph-optional-text.test.mjs` (create)

**Interfaces:**
- Consumes: `addPreflight(progress, { scope, what, finding })` from `.claude/core/lib/backlog-write-ledger-init.mjs` (unchanged).
- Produces: the spawn line `graph: absent`; the ledger row `| step | codebase-memory index | graph: absent |` or `| step | codebase-memory index | graph: indexed |` in `## Pre-flight scan`.

- [ ] **Step 1: Write the failing test.** Create `.claude/tools/tests/graph-optional-text.test.mjs`:

~~~js
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { addPreflight } from '../../core/lib/backlog-write-ledger-init.mjs'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const read = (p) => readFileSync(join(root, p), 'utf8')
const flat = (t) => t.replace(/\s+/g, ' ')
const between = (t, a, b) => {
  const i = t.indexOf(a)
  if (i === -1) return ''
  const j = t.indexOf(b, i + a.length)
  return t.slice(i, j === -1 ? undefined : j)
}
const skill = read('.claude/skills/step/SKILL.md')
const sec0 = flat(between(skill, '## 0. Configuration gate', '## 1. Premise'))
const item26 = flat(between(skill, '6. Set the item `in-progress`', '7. **Split proposal.**'))
const sec7 = flat(between(skill, '## 7. Merge', '## 8. Report'))
const graphFirst = (p) => flat(between(read(p), '**Graph first.**', '\n\n'))

test('section 0 warns, recommends indexing and goes on when the graph is absent', () => {
  for (const w of ['index_status', 'graph: absent', 'not indexed', 'fails', 'recommended', 'index_repository', 'go on']) assert.ok(sec0.includes(w), w)
  assert.ok(!sec0.includes('if the project is not indexed, stop'), 'old stop')
})

test('section 0 tells every planner and reviewer spawn the graph is absent', () => {
  assert.ok(sec0.includes('every `planner` and `reviewer` spawn'), 'spawn sentence')
})

test('2.6 creates the ledger with the graph row in one batch, and the row form fills', () => {
  for (const w of ['ledger <dir> init', 'batch', '--scope step --what "codebase-memory index" --finding "graph: absent"', '--finding "graph: indexed"']) assert.ok(item26.includes(w), w)
  const base = '# SDD ledger — plan: p\n\n## Cost\n| step | agent | model | tokens | duration |\n|---|---|---|---|---|\n'
  for (const finding of ['graph: absent', 'graph: indexed']) {
    const r = addPreflight(base, { scope: 'step', what: 'codebase-memory index', finding })
    assert.equal(r.error, undefined)
    assert.ok(r.text.includes('| step | codebase-memory index | ' + finding + ' |'), finding)
  }
})

test('section 7 re-indexes only with the graph present', () => {
  assert.ok(sec7.includes('With the graph present'), 'condition')
  assert.ok(sec7.includes('graph: absent'), 'absent case')
})

test('planner and reviewer Graph first fall back to text search', () => {
  for (const p of ['.claude/agents/planner.md', '.claude/agents/reviewer.md']) {
    const g = graphFirst(p)
    for (const w of ['optional but recommended', 'graph: absent', 'index_status', 'fails', 'tools.Grep', 'tools.Glob', 'text search', 'Do not index']) assert.ok(g.includes(w), p + ': ' + w)
    assert.ok(!g.startsWith('**Graph first.** Query the codebase-memory graph before reading a file;'), p + ': old wording')
  }
  assert.ok(graphFirst('.claude/agents/planner.md').includes('tools.mcp__fff__grep'), 'planner fff')
})

test('the planner checks the premise against the code, not only the graph', () => {
  const fwd = flat(between(read('.claude/agents/planner.md'), '**Forward what you read.**', '\n\n'))
  assert.ok(!fwd.includes('against the graph and the backlog'), 'old wording')
  assert.ok(fwd.includes('against the code'), 'new wording')
})

test('implementer and saboteur no longer say the planner always queried the graph', () => {
  for (const p of ['.claude/agents/implementer.md', '.claude/agents/saboteur.md']) {
    const g = graphFirst(p)
    assert.ok(!g.includes('The planner queried the codebase-memory graph before reading files'), p + ': old wording')
    for (const w of ['You have no graph tools', 'text search', '### Context']) assert.ok(g.includes(w), p + ': ' + w)
  }
})
~~~

- [ ] **Step 2: Run it and see it fail.** `node --test .claude/tools/tests/graph-optional-text.test.mjs` — every test but the `addPreflight` half of the third fails on wording.

- [ ] **Step 3: Edit SKILL.md section 0.** Replace lines 16-19 whole (from `it, say why, and go on.` through `yourself; if the project is not indexed, stop.`) with:

~~~text
it, say why, and go on. "Probably unrelated" is not that. Then call
`mcp__codebase-memory-mcp__index_status` for this repo's project (its absolute path with
slashes as dashes, e.g. `home-lestairon-projects-agent-pipeline`)
yourself. The codebase-memory graph is optional but recommended. It is
**present** when that call reports the project indexed, and **absent** when it
reports it not indexed or the call fails (the server is not configured). When it
is absent, do not stop: tell the owner in one line `graph: absent — no codebase-memory index of this project; the planner and reviewer use text search. Indexing is recommended: ask to index this repository (index_repository).`,
then go on. Never index the project yourself. While it is absent, every `planner` and `reviewer` spawn
in this step is also told `graph: absent`, and 2.6 records the state in the ledger.
~~~
(the first three lines are today's lines 16-18, kept as they are.)

- [ ] **Step 4: Edit SKILL.md 2.6.** After its last sentence (`its commit naming the plan, the ledger and the pack.`), add, indented as the item:

~~~text
   When you create the ledger (here, if no earlier step did; `<dir>` is what
   `workspace <plan>` prints), run `ledger <dir> init` and the graph row in one
   `batch`: `ledger <dir> preflight --scope step --what "codebase-memory index" --finding "graph: absent"`,
   or `--finding "graph: indexed"` when section 0 found the graph present.
~~~

- [ ] **Step 5: Edit SKILL.md section 7.** Replace lines 679-680 whole (from `` `git worktree remove <path>` `` through `the old commit a minute after the merge, re-index.`) with:

~~~text
`git worktree remove <path>`, never `--force`. With the graph present (section 0), if
`index_status` still shows the old commit a minute after the merge, re-index; with
`graph: absent` there is nothing to re-index.
~~~

- [ ] **Step 6: Edit the four agents.** planner.md, replace the `**Graph first.**` line with:

~~~text
**Graph first.** The codebase-memory graph is optional but recommended. When it is present, query it before reading a file; read a file only for text the graph does not carry. It is absent when `/step` tells you `graph: absent`, when `index_status` reports the project not indexed, or when a graph call fails (the server is not configured); then use text search (`tools.mcp__fff__grep`, `tools.mcp__fff__multi_grep`, `tools.mcp__fff__find_files`, `tools.Grep`, `tools.Glob`), read what it finds, and write `graph: absent` as the first line of the plan's `### Context`. Do not index the project yourself.
~~~
In planner.md `**Forward what you read.**`, change `Check the item's premise against the graph and the backlog;` to `Check the item's premise against the code (the graph, or text search when it is absent) and the backlog;`.
reviewer.md, replace its `**Graph first.**` line with the same paragraph minus the three fff tools and the `### Context` clause:

~~~text
**Graph first.** The codebase-memory graph is optional but recommended. When it is present, query it before reading a file; read a file only for text the graph does not carry. It is absent when `/step` tells you `graph: absent`, when `index_status` reports the project not indexed, or when a graph call fails (the server is not configured); then use text search (`tools.Grep`, `tools.Glob`) and read what it finds. Do not index the project yourself.
~~~
implementer.md and saboteur.md, replace the `**Graph first.**` line with:

~~~text
**Graph first.** You have no graph tools. The planner searched the code before reading files, through the codebase-memory graph when it is present and text search when it is absent, and forwarded what it found in the plan's `### Context`; read a file only for text `### Context` does not carry.
~~~

- [ ] **Step 7: Run the test and the full check.** `node --test .claude/tools/tests/graph-optional-text.test.mjs` passes; then the full check from Global Constraints exits 0 (the read-ahead tests still slice on `**Graph first.**`).

- [ ] **Step 8: Commit.** `git add .claude/skills/step/SKILL.md .claude/agents/planner.md .claude/agents/reviewer.md .claude/agents/implementer.md .claude/agents/saboteur.md .claude/tools/tests/graph-optional-text.test.mjs && git commit -m "feat(F41): /step warns and goes on without the graph; agents fall back to text search"`

### Task 2: README and quickstart list codebase-memory as recommended

**Apart:** user-facing docs, a different kind from Task 1's pipeline prompts; a reviewer can reject the wording of one and approve the other.

**Files:**
- Modify: `README.md` (lines 48, 62, 66)
- Modify: `docs/quickstart.md` (lines 13-14, 55-57, 89)
- Test: `.claude/tools/tests/graph-optional-text.test.mjs` (append)

**Interfaces:**
- Consumes: the section 0 behaviour Task 1 wrote (warn, recommend, go on).
- Produces: nothing other tasks read.

- [ ] **Step 1: Append the failing tests** to `.claude/tools/tests/graph-optional-text.test.mjs`:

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

test('quickstart makes indexing recommended and says /step goes on without it', () => {
  const t = flat(read('docs/quickstart.md'))
  assert.ok(!t.includes('stops when the project it works in is not indexed'), 'old prerequisite')
  assert.ok(!t.includes('and stops if it is not indexed'), 'old step 2')
  assert.ok(!t.includes('`/step` says the project is not indexed:'), 'old troubleshooting line')
  for (const w of ['recommended, not required', 'Recommended: index the toy', 'goes on', '`/step` says `graph: absent`:']) assert.ok(t.includes(w), w)
})
~~~

- [ ] **Step 2: Run it and see the two new tests fail.** `node --test .claude/tools/tests/graph-optional-text.test.mjs`

- [ ] **Step 3: Edit README.md.** Line 48 becomes:

~~~text
- **Prerequisites for `/step`**: Claude Code, signed in. Node.js 22.18 or later (type stripping on by default, so Node runs the `.ts` scripts of `/step` directly) and git are needed for the tools. The codebase-memory MCP server is recommended, not required: with no index of the project, `/step` warns, recommends indexing and goes on, and the planner and reviewer use text search instead.
~~~
In line 62 change `needs a live Claude Code session with the MCP server,` to `needs a live Claude Code session,`. Line 66 becomes:

~~~text
- **Tied to Claude Code.** The adapter assumes Claude Code. The codebase-memory MCP server is recommended, not required; what going without it costs in plan quality and tokens is not measured.
~~~

- [ ] **Step 4: Edit docs/quickstart.md.** Lines 13-14 become:

~~~text
- **The codebase-memory MCP server** (recommended, not required) configured in Claude Code (its
  tools are named `mcp__codebase-memory-mcp__*`). Without an index of the project, `/step` warns and goes on with text search.
~~~
Lines 55-57 become:

~~~text
2. Recommended: index the toy with the codebase-memory MCP: ask Claude to index this repository
   (the `index_repository` tool). `/step` calls `index_status` for the project, named by its
   absolute path with slashes turned into dashes; with no index it warns, recommends indexing and
   goes on, and its planner and reviewer use text search.
~~~
Line 89 (troubleshooting) becomes:

~~~text
- `/step` says `graph: absent`: it goes on with text search. To use the graph (recommended), do step 2 of section 2 again, from the toy's root, and run `/step` again.
~~~
Leave the sh fence untouched.

- [ ] **Step 5: Run the test and the full check.** `node --test .claude/tools/tests/graph-optional-text.test.mjs` passes; the full check exits 0 (readme, step-own-scripts-text and toy-example tests included).

- [ ] **Step 6: Commit.** `git add README.md docs/quickstart.md .claude/tools/tests/graph-optional-text.test.mjs && git commit -m "docs(F41): codebase-memory is recommended, not required"`
