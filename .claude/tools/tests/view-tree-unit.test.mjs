import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseItem } from '../../core/lib/backlog-parse.mjs'
import { buildTree } from '../lib/view-tree.mjs'

const SCHEMA = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-view', 'schema.json'), 'utf8'),
)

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
const crit = (id, order, status = 'open') => entry({ id, kind: 'criterion', status, order })
const step = (id, order, status = 'planned', tests = null, extra = '') =>
  entry({ id, kind: 'step', status, order, extra: (tests ? `tests: [${tests.join(', ')}]\n` : '') + extra })
const build = (items, { proposals } = {}) =>
  buildTree({ schema: SCHEMA, items, plans: new Map(), ledgers: new Map(), ...(proposals ? { proposals } : {}) })

const PARTS = [
  { n: 1, title: 'First part', dependsOn: [], estimate: 2, becomes: { kind: 'item', id: 'S9' }, outline: ['a'] },
  { n: 2, title: 'Second part', dependsOn: [1], estimate: null, becomes: { kind: 'pending' }, outline: [] },
]
const splitItems = () => [
  crit('K1', 100),
  step('S8', 8, 'in-progress', ['K1'], 'split: docs/p-split.md\n'),
  step('S9', 1, 'planned', null, 'parent: S8\n'),
  step('S10', 10, 'planned', ['K1']),
  step('S11', undefined, 'planned', ['K1']),
]
const proposals = () => new Map([['S8', { path: 'docs/p-split.md', version: 1, parts: PARTS, changed: new Set() }]])

test('a part that becomes an existing item is an alias of it; a proposed part is not', () => {
  const { aliases, nodes } = build(splitItems(), { proposals: proposals() })
  assert.ok(aliases instanceof Map)
  assert.equal(aliases.get('S8/P1'), 'S9')
  assert.equal(aliases.has('S8/P2'), false)
  assert.equal(nodes.has('S8/P1'), false)
  assert.equal(nodes.has('S8/P2'), true)
})

test('order keys: a child is the parent order and its own joined by a dot; a top-level step its order; none gives ?', () => {
  const { keys } = build(splitItems(), { proposals: proposals() })
  assert.ok(keys instanceof Map)
  assert.equal(keys.get('S9'), '8.1')
  assert.equal(keys.get('S8'), '8')
  assert.equal(keys.get('S10'), '10')
  assert.equal(keys.get('S11'), '?')
  assert.equal(keys.get('K1'), '100')
})

test('without proposals the alias map is empty and roots and nodes are as before', () => {
  const plain = build(splitItems())
  assert.equal(plain.aliases.size, 0)
  assert.deepEqual(Object.keys(plain).sort(), ['aliases', 'keys', 'nodes', 'roots'])
  assert.equal(plain.keys.get('S9'), '8.1')
})
