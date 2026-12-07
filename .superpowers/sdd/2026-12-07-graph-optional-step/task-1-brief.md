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

