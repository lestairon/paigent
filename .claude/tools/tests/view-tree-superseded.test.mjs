import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseItem } from '../../core/lib/backlog-parse.mjs'
import { buildTree } from '../lib/view-tree.mjs'

// Helpers copied from view-tree.test.mjs.
const SCHEMA = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-view', 'schema.json'), 'utf8'),
)
const text = ({ id, kind, status, order, title = `${kind} ${id}`, extra = '' }) =>
  '---\n' +
  (id === undefined ? '' : `id: ${id}\n`) +
  `title: "${title}"\nkind: ${kind}\nstatus: ${status}\n` +
  (order === undefined ? '' : `order: ${order}\n`) +
  `${extra}---\n## Evidence\n\n## Decisions\n`
const entry = (fields, file = `.claude/backlog/items/${fields.id}.md`, more = {}) => ({
  item: parseItem(text(fields), file),
  root: 'main',
  flight: null,
  ...more,
})
const step = (id, order, status = 'planned', tests = null, extra = '') =>
  entry({ id, kind: 'step', status, order, extra: (tests ? `tests: [${tests.join(', ')}]\n` : '') + extra })
const build = (items, plans = new Map(), ledgers = new Map()) => buildTree({ schema: SCHEMA, items, plans, ledgers })
const find = (roots, id) => {
  for (const n of roots) {
    if (n.id === id) return n
    const hit = find(n.children, id)
    if (hit) return hit
  }
  return null
}

const PLAN = '/r/docs/superpowers/plans/p.md'
const planOf = (id) =>
  new Map([[id, { path: PLAN, tasks: [{ n: 1, title: 'one' }, { n: 2, title: 'two' }, { n: 3, title: 'three' }] }]])

test('a superseded task is done from superseded; its replacement stays unknown', () => {
  const ledger = { done: new Set([1]), cost: new Map(), superseded: new Map([[2, [3]]]) }
  const { roots } = build([step('S7', 7, 'planned')], planOf('S7'), new Map([['S7', ledger]]))
  const [t1, t2, t3] = find(roots, 'S7').children
  assert.equal(t1.statusFrom, 'ledger')
  assert.equal(t2.status, 'done')
  assert.equal(t2.statusFrom, 'superseded')
  assert.equal(t3.status, 'unknown')
  assert.equal(t3.statusFrom, 'none')
})

test('done wins over superseded; superseded wins over step closed', () => {
  const ledger = { done: new Set([1]), cost: new Map(), superseded: new Map([[1, [3]], [2, [3]]]) }
  const { roots } = build([step('S7', 7, 'closed')], planOf('S7'), new Map([['S7', ledger]]))
  const [t1, t2, t3] = find(roots, 'S7').children
  assert.equal(t1.statusFrom, 'ledger')
  assert.equal(t2.statusFrom, 'superseded')
  assert.equal(t3.statusFrom, 'step closed')
})

test('an old-shape ledger without superseded still builds', () => {
  const ledger = { done: new Set([1]), cost: new Map() }
  const { roots } = build([step('S7', 7, 'planned')], planOf('S7'), new Map([['S7', ledger]]))
  const [t1, t2] = find(roots, 'S7').children
  assert.equal(t1.status, 'done')
  assert.equal(t2.status, 'unknown')
})
