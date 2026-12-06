import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseItem } from '../../core/lib/backlog-parse.mjs'
import { buildTree } from '../lib/view-tree.mjs'

// The view tree sorts by the order key (spec §5.10), as the index does.
const SCHEMA = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-view', 'schema.json'), 'utf8'),
)

const text = ({ id, kind, status, order, title = `${kind} ${id}`, extra = '' }) =>
  '---\n' +
  (id === undefined ? '' : `id: ${id}\n`) +
  `title: "${title}"\nkind: ${kind}\nstatus: ${status}\n` +
  (order === undefined ? '' : `order: ${order}\n`) +
  `${extra}---\n## Evidence\n\n## Decisions\n`
const entry = (fields) => ({
  item: parseItem(text(fields), `.claude/backlog/items/${fields.id}.md`),
  root: 'main',
  flight: null,
})
const crit = (id, order, status = 'open') => entry({ id, kind: 'criterion', status, order })
const step = (id, order, status = 'planned', tests = null, extra = '') =>
  entry({ id, kind: 'step', status, order, extra: (tests ? `tests: [${tests.join(', ')}]\n` : '') + extra })
const build = (items) => buildTree({ schema: SCHEMA, items, plans: new Map(), ledgers: new Map() })
const ids = (nodes) => nodes.map((n) => n.id)
const find = (roots, id) => {
  for (const n of roots) {
    if (n.id === id) return n
    const hit = find(n.children, id)
    if (hit) return hit
  }
  return null
}

test('children with orders 2 and 1 under one parent appear 1, 2', () => {
  const { roots } = build([
    crit('K1', 100),
    step('S20', 95, 'in-progress', ['K1']),
    step('S21', 2, 'planned', null, 'parent: S20\n'),
    step('S22', 1, 'planned', null, 'parent: S20\n'),
  ])
  assert.deepEqual(ids(find(roots, 'S20').children), ['S22', 'S21'])
})

test('siblings compare as numbers: 2 before 10', () => {
  const { roots } = build([
    crit('K1', 100),
    step('S20', 95, 'in-progress', ['K1']),
    step('S21', 10, 'planned', null, 'parent: S20\n'),
    step('S22', 2, 'planned', null, 'parent: S20\n'),
  ])
  assert.deepEqual(ids(find(roots, 'S20').children), ['S22', 'S21'])
})

test('a child whose parent is unknown sorts by its own order among the unlinked', () => {
  const { roots } = build([
    crit('K1', 100),
    step('S5', 5),
    step('S30', 3, 'planned', null, 'parent: S99\n'),
    step('S7', 7),
  ])
  assert.deepEqual(ids(find(roots, 'unlinked').children), ['S30', 'S5', 'S7'])
})

test('a missing order still sorts last', () => {
  const { roots } = build([crit('K1', 100), step('S8', undefined), step('S9', 200), step('S1', 1)])
  assert.deepEqual(ids(find(roots, 'unlinked').children), ['S1', 'S9', 'S8'])
})
