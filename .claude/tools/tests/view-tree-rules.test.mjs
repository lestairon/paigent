import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseItem } from '../../core/lib/backlog-parse.mjs'
import { loadItems } from '../../core/lib/backlog-load.mjs'
import { renderIndex } from '../../core/lib/backlog-render.mjs'
import { statusDisplay } from '../lib/view-schema.mjs'
import { buildTree } from '../lib/view-tree.mjs'
import { stepRules } from '../lib/view-rules.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const SCHEMA = JSON.parse(readFileSync(join(HERE, '..', 'backlog-view', 'schema.json'), 'utf8'))
const SPEC = readFileSync(join(HERE, 'fixtures', 'rules', 'spec-good.md'), 'utf8')
const SPEC_PATH = 'docs/spec.md'

const text = ({ id, kind, status, order, title = `${kind} ${id}`, extra = '' }) =>
  '---\n' +
  (id === undefined ? '' : `id: ${id}\n`) +
  `title: "${title}"\nkind: ${kind}\nstatus: ${status}\n` +
  (order === undefined ? '' : `order: ${order}\n`) +
  `${extra}---\n## Evidence\n\n## Decisions\n`
const entry = (fields, file = `.claude/backlog/items/${fields.id}.md`) => ({
  item: parseItem(text(fields), file),
  root: 'main',
  flight: null,
})
const crit = (id, order) => entry({ id, kind: 'criterion', status: 'open', order })
const step = (id, order, extra = '') => entry({ id, kind: 'step', status: 'planned', order, extra })
const ids = (nodes) => nodes.map((n) => n.id)
const find = (roots, id) => {
  for (const n of roots) {
    if (n.id === id) return n
    const hit = find(n.children, id)
    if (hit) return hit
  }
  return null
}
const walk = (roots, fn) => {
  for (const n of roots) {
    fn(n)
    walk(n.children, fn)
  }
}

const PLAN = '/r/docs/superpowers/plans/p.md'
const plans = new Map([['S1', { path: PLAN, tasks: [{ n: 1, title: 'one' }, { n: 2, title: 'two' }] }]])
const items = () => [
  crit('K1', 100),
  step('S1', 1, 'tests: [K1]\nspec: docs/spec.md\n'),
  step('S2', 2, 'tests: [K1]\nspec: docs/spec.md\n'),
  step('S3', 3, 'parent: S2\nspec: docs/spec.md\n'),
  step('S4', 4, 'tests: [K1]\n'),
]
const all = stepRules({ specText: SPEC, specPath: SPEC_PATH, covers: null })
const part = stepRules({ specText: SPEC, specPath: SPEC_PATH, covers: ['2.1'] })
const RULES = new Map([
  ['S1', all],
  ['S3', part],
])
const build = (more = {}, schema = SCHEMA) => buildTree({ schema, items: items(), plans, ledgers: new Map(), ...more })

test('fixtures: stepRules gives data for the whole spec and for the covered part', () => {
  assert.ok(all && part)
  assert.deepEqual(all.groups.map((g) => g.section), ['2.1', '2.2'])
  assert.deepEqual(part.groups.map((g) => g.section), ['2.1'])
})

test('a step with rules: the rules node is the first child, before the plan tasks', () => {
  const { roots, nodes } = build({ rules: RULES })
  const s1 = find(roots, 'S1')
  assert.deepEqual(ids(s1.children), ['S1/rules', 'S1/T1', 'S1/T2'])
  const rules = s1.children[0]
  assert.equal(rules.kind, 'rules')
  assert.deepEqual(ids(rules.children), ['S1/rules/2.1', 'S1/rules/2.2'])
  assert.deepEqual(ids(rules.children[0].children), ['S1/rules/R1', 'S1/rules/R2'])
  for (const id of ['S1/rules', 'S1/rules/2.1', 'S1/rules/2.2', 'S1/rules/R1', 'S1/rules/R2', 'S1/rules/R3']) {
    assert.ok(nodes.has(id), id)
    assert.equal(nodes.get(id).stepId, 'S1')
    assert.equal(nodes.get(id).root, 'main')
    assert.equal(nodes.get(id).spec, SPEC_PATH)
  }
  assert.equal(nodes.get('S1/rules').kind, 'rules')
  assert.equal(nodes.get('S1/rules/2.1').kind, 'rule-group')
  assert.equal(nodes.get('S1/rules/R1').kind, 'rule')
})

test('a child scoped by Covers: S3/rules holds only group 2.1, under the parent step', () => {
  const { roots, nodes } = build({ rules: RULES })
  const s2 = find(roots, 'S2')
  assert.deepEqual(ids(s2.children), ['S3'])
  const s3 = s2.children[0]
  assert.equal(s3.children[0].id, 'S3/rules')
  assert.deepEqual(ids(s3.children[0].children), ['S3/rules/2.1'])
  assert.ok(s3.children[0].badges.some((b) => b.type === 'scope' && b.text === 'scope: §2.1'))
  assert.equal(nodes.has('S3/rules/R3'), false)
  assert.equal(nodes.has('S2/rules'), false)
})

test('a retired rule: S1/rules/R3 has status retired and the retired display', () => {
  const { roots } = build({ rules: RULES })
  const r3 = find(roots, 'S1/rules/R3')
  assert.ok(r3)
  assert.equal(r3.status, 'retired')
  assert.deepEqual(r3.display, statusDisplay(SCHEMA, 'rule', 'retired'))
  assert.equal(find(roots, 'S1/rules/R1').status, 'live')
})

test('a step without rules: S4 is the same node as in a build without rules', () => {
  const plain = build()
  const withRules = build({ rules: RULES })
  assert.deepEqual(find(withRules.roots, 'S4'), find(plain.roots, 'S4'))
  assert.deepEqual(find(withRules.roots, 'S4').children, [])
})

test('additivity: no rules, an empty map and a map of null data give the same tree', () => {
  const base = build()
  const empty = build({ rules: new Map() })
  const nulls = build({ rules: new Map([['S1', null], ['S3', null], ['S4', null]]) })
  for (const other of [empty, nulls]) {
    assert.deepEqual(other.roots, base.roots)
    assert.deepEqual(other.nodes, base.nodes)
    assert.deepEqual(other.keys, base.keys)
    assert.deepEqual(other.aliases, base.aliases)
  }
  const withRules = build({ rules: RULES })
  assert.deepEqual(withRules.keys, base.keys)
  assert.deepEqual(withRules.aliases, base.aliases)
})

test('a schema without the rules key ignores the map', () => {
  const schema = structuredClone(SCHEMA)
  delete schema.rules
  const base = build({}, schema)
  const given = build({ rules: RULES }, schema)
  assert.deepEqual(given.roots, base.roots)
  assert.deepEqual(given.nodes, base.nodes)
  assert.deepEqual(given.keys, base.keys)
  assert.deepEqual(given.aliases, base.aliases)
  assert.equal(find(given.roots, 'S1/rules'), null)
})

test('a duplicate id gets no rules node; only the first item with the id does', () => {
  const copy = entry({ id: 'S1', kind: 'step', status: 'planned', order: 1, extra: 'tests: [K1]\n' }, '.claude/backlog/items/S1-copy.md')
  const { roots, nodes } = buildTree({ schema: SCHEMA, items: [...items(), copy], plans, ledgers: new Map(), rules: RULES })
  const dup = find(roots, 'S1@S1-copy')
  assert.ok(dup)
  assert.equal(dup.children.some((n) => n.kind === 'rules'), false)
  assert.equal(find(roots, 'S1').children[0].id, 'S1/rules')
  assert.equal(nodes.get('S1/rules').stepId, 'S1')
})

test('agreement: every renderIndex row is one tree id with exactly that status, with rules given', () => {
  const root = mkdtempSync(join(tmpdir(), 'view-tree-rules-'))
  try {
    const put = (name, body) => {
      const p = join(root, '.claude', 'backlog', 'items', name)
      mkdirSync(dirname(p), { recursive: true })
      writeFileSync(p, body)
    }
    put('K1.md', text({ id: 'K1', kind: 'criterion', status: 'open', order: 100 }))
    put('K2.md', text({ id: 'K2', kind: 'criterion', status: 'met', order: 110 }))
    put('S1.md', text({ id: 'S1', kind: 'step', status: 'closed', order: 1, extra: 'tests: [K1]\nspec: docs/spec.md\n' }))
    put('S2.md', text({ id: 'S2', kind: 'step', status: 'built', order: 2, extra: 'tests: [K1, K2]\nspec: docs/spec.md\n' }))
    put('S3.md', text({ id: 'S3', kind: 'step', status: 'in-progress', order: 3, extra: 'parent: S2\nspec: docs/spec.md\n' }))
    put('S4.md', text({ id: 'S4', kind: 'step', status: 'planned', order: 4, extra: 'tests: [K2]\n' }))
    const loaded = loadItems(root)
    const { roots } = buildTree({
      schema: SCHEMA,
      items: loaded.map((item) => ({ item, root: 'main', flight: null })),
      plans: new Map(),
      ledgers: new Map(),
      rules: new Map([['S1', all], ['S2', all], ['S3', part]]),
    })
    assert.ok(find(roots, 'S2/rules'))
    const index = new Map(
      renderIndex(loaded)
        .split('\n')
        .slice(2)
        .map((row) => row.split('|').map((c) => c.trim()))
        .map((cells) => [cells[1], cells[5]]),
    )
    const seen = new Map()
    walk(roots, (n) => {
      if (!seen.has(n.id)) seen.set(n.id, new Set())
      seen.get(n.id).add(n.status)
    })
    for (const [id, status] of index) assert.deepEqual(seen.get(id), new Set([status]), id)
    const stepOrCrit = new Set()
    walk(roots, (n) => {
      if (n.kind === 'step' || n.kind === 'criterion') stepOrCrit.add(n.id)
    })
    assert.deepEqual(stepOrCrit, new Set(index.keys()))
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
