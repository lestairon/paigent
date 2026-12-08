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
    for (const w of ['optional but recommended', 'graph: absent', 'index_status', 'fails', 'Grep', 'Glob', 'text search', 'Do not index']) assert.ok(g.includes(w), p + ': ' + w)
    assert.ok(!g.startsWith('**Graph first.** Query the codebase-memory graph before reading a file;'), p + ': old wording')
  }
  assert.ok(graphFirst('.claude/agents/planner.md').includes('`multi_grep`'), 'planner fff')
  for (const p of ['.claude/agents/planner.md', '.claude/agents/reviewer.md']) assert.ok(!graphFirst(p).includes('tools.'), p + ': REPL tool names')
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

test('README lists codebase-memory as recommended, not required', () => {
  const readme = read('README.md')
  const t = flat(readme)
  assert.ok(!t.includes('stops when the project is not indexed'), 'old prerequisite')
  assert.ok(!t.includes('Tied to Claude Code and one add-on'), 'old limit')
  const pre = readme.split('\n').find((l) => l.startsWith('- **Prerequisites for `/step`**'))
  assert.ok(pre, 'prerequisites line')
  for (const w of ['codebase-memory', 'recommended, not required', 'text search']) assert.ok(pre.includes(w), w)
  assert.ok(!t.includes('Tied to Claude Code'), 'contradicting limit')
  assert.ok(t.includes('**OpenCode live run pending.**'), 'OpenCode limit')
})

test('quickstart makes indexing recommended and says /step goes on without it', () => {
  const t = flat(read('docs/quickstart.md'))
  assert.ok(!t.includes('stops when the project it works in is not indexed'), 'old prerequisite')
  assert.ok(!t.includes('and stops if it is not indexed'), 'old step 2')
  assert.ok(!t.includes('`/step` says the project is not indexed:'), 'old troubleshooting line')
  for (const w of ['recommended, not required', 'Recommended: index the toy', 'goes on', '`/step` says `graph: absent`:']) assert.ok(t.includes(w), w)
})
