import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseItem } from '../../core/lib/backlog-parse.mjs'
import { loadItems } from '../../core/lib/backlog-load.mjs'
import { renderIndex } from '../../core/lib/backlog-render.mjs'
import { statusDisplay } from '../lib/view-schema.mjs'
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
const entry = (fields, file = `.claude/backlog/items/${fields.id}.md`, more = {}) => ({
  item: parseItem(text(fields), file),
  root: 'main',
  flight: null,
  ...more,
})
const crit = (id, order, status = 'open') => entry({ id, kind: 'criterion', status, order })
const step = (id, order, status = 'planned', tests = null, extra = '') =>
  entry({ id, kind: 'step', status, order, extra: (tests ? `tests: [${tests.join(', ')}]\n` : '') + extra })
const build = (items, { plans = new Map(), ledgers = new Map(), proposals } = {}) =>
  buildTree({ schema: SCHEMA, items, plans, ledgers, ...(proposals ? { proposals } : {}) })
const ids = (nodes) => nodes.map((n) => n.id)
const find = (roots, id) => {
  for (const n of roots) {
    if (n.id === id) return n
    const hit = find(n.children, id)
    if (hit) return hit
  }
  return null
}
const findAll = (roots, id, out = []) => {
  for (const n of roots) {
    if (n.id === id) out.push(n)
    findAll(n.children, id, out)
  }
  return out
}
const walk = (roots, fn) => {
  for (const n of roots) {
    fn(n)
    walk(n.children, fn)
  }
}
const texts = (node) => node.badges.map((b) => b.text)
const planOf = (stepId, tasks = [{ n: 1, title: 'one' }, { n: 2, title: 'two' }]) =>
  new Map([[stepId, { path: `docs/superpowers/plans/${stepId}.md`, tasks }]])

test('child steps nest under their parent step, not under the criterion or the unlinked group', () => {
  const { roots } = build([
    crit('K4', 100),
    step('S9', 9, 'in-progress', ['K4']),
    step('S19', 76, 'planned', ['K4'], 'parent: S9\n'),
    step('S20', 77, 'planned', null, 'parent: S9\n'),
  ])
  const k4 = find(roots, 'K4')
  assert.deepEqual(ids(k4.children), ['S9'])
  assert.deepEqual(ids(find(roots, 'S9').children), ['S19', 'S20'])
  assert.deepEqual(ids(roots), ['K4'])
  assert.equal(find(roots, 'S19').badges.length, 0)
})

test('a parent under two criteria shows its children in both places', () => {
  const { roots } = build([
    crit('K1', 100),
    crit('K2', 110),
    step('S9', 9, 'in-progress', ['K1', 'K2']),
    step('S19', 19, 'planned', null, 'parent: S9\n'),
  ])
  assert.deepEqual(ids(find(roots, 'K1').children), ['S9'])
  assert.deepEqual(ids(find(roots, 'K2').children), ['S9'])
  for (const s9 of findAll(roots, 'S9')) assert.deepEqual(ids(s9.children), ['S19'])
  assert.equal(findAll(roots, 'S9').length, 2)
})

test('a parent with a plan lists its task nodes first, then its child steps', () => {
  const { roots } = build(
    [crit('K1', 100), step('S9', 9, 'in-progress', ['K1']), step('S19', 19, 'planned', null, 'parent: S9\n')],
    { plans: planOf('S9') },
  )
  assert.deepEqual(ids(find(roots, 'S9').children), ['S9/T1', 'S9/T2', 'S19'])
})

test('an unknown parent or a parent that is not a step is placed as today with an error badge', () => {
  const { roots } = build([
    crit('K1', 100),
    step('S21', 21, 'planned', ['K1'], 'parent: S99\n'),
    step('S22', 22, 'planned', null, 'parent: S99\n'),
    step('S23', 23, 'planned', ['K1'], 'parent: K1\n'),
  ])
  assert.deepEqual(ids(find(roots, 'K1').children), ['S21', 'S23'])
  assert.deepEqual(ids(find(roots, 'unlinked').children), ['S22'])
  assert.deepEqual(find(roots, 'S21').badges, [{ type: 'error', text: 'unknown parent S99' }])
  assert.deepEqual(find(roots, 'S22').badges, [{ type: 'error', text: 'unknown parent S99' }])
  assert.deepEqual(find(roots, 'S23').badges, [{ type: 'error', text: 'unknown parent K1' }])
})

test('a self-parent and a two-step cycle are placed as today with a parent cycle badge', () => {
  const { roots } = build([
    crit('K1', 100),
    step('S20', 20, 'planned', ['K1'], 'parent: S21\n'),
    step('S21', 21, 'planned', null, 'parent: S20\n'),
    step('S22', 22, 'planned', ['K1'], 'parent: S22\n'),
  ])
  assert.doesNotThrow(() => JSON.stringify(roots))
  assert.deepEqual(ids(find(roots, 'K1').children), ['S20', 'S22'])
  assert.deepEqual(ids(find(roots, 'unlinked').children), ['S21'])
  assert.deepEqual(find(roots, 'S20').badges, [{ type: 'error', text: 'parent cycle: S20 → S21 → S20' }])
  assert.deepEqual(find(roots, 'S21').badges, [{ type: 'error', text: 'parent cycle: S21 → S20 → S21' }])
  assert.deepEqual(find(roots, 'S22').badges, [{ type: 'error', text: 'parent cycle: S22 → S22' }])
  assert.deepEqual(find(roots, 'S20').children, [])
})

const PARTS = (p3Becomes = { kind: 'item', id: 'S19' }) => [
  { n: 1, title: 'First part', dependsOn: [], estimate: 2, becomes: { kind: 'pending' }, outline: ['a', 'b'] },
  { n: 2, title: 'Second part', dependsOn: [1], estimate: null, becomes: { kind: 'dropped', reason: 'later' }, outline: [] },
  { n: 3, title: 'Third part', dependsOn: null, estimate: null, becomes: p3Becomes, outline: [] },
]
const splitItems = () => [
  crit('K1', 100),
  step('S9', 9, 'in-progress', ['K1'], 'split: docs/p-split.md\n'),
  step('S19', 19, 'planned', null, 'parent: S9\n'),
]
const proposalsOf = (parts, version = 2) =>
  new Map([['S9', { path: 'docs/p-split.md', version, parts, changed: new Set([1]) }]])

test('a split step shows its proposed parts and their outlines', () => {
  const { roots, nodes } = build(splitItems(), { proposals: proposalsOf(PARTS()) })
  const s9 = find(roots, 'S9')
  assert.ok(texts(s9).includes('split proposal v2'))
  assert.deepEqual(s9.badges.find((b) => b.text === 'split proposal v2'), { type: 'split', text: 'split proposal v2' })
  assert.deepEqual(ids(s9.children), ['S19', 'S9/P1', 'S9/P2'])
  const p1 = find(roots, 'S9/P1')
  assert.equal(p1.kind, 'part')
  assert.equal(p1.status, 'proposed')
  assert.equal(p1.statusFrom, 'proposal')
  assert.equal(p1.cost, null)
  assert.equal(p1.title, 'First part')
  assert.deepEqual(p1.badges, [
    { type: 'depends', text: 'no dependencies' },
    { type: 'estimate', text: '~2 tasks' },
    { type: 'changed', text: 'changed since v1' },
  ])
  assert.deepEqual(ids(p1.children), ['S9/P1/1', 'S9/P1/2'])
  assert.deepEqual(p1.children.map((c) => [c.kind, c.title, c.status]), [
    ['outline', 'a', 'proposed'],
    ['outline', 'b', 'proposed'],
  ])
  const p2 = find(roots, 'S9/P2')
  assert.equal(p2.status, 'dropped')
  assert.deepEqual(p2.badges, [
    { type: 'depends', text: 'after P1' },
    { type: 'dropped', text: 'later' },
  ])
  assert.equal(find(roots, 'S9/P3'), null)
  assert.deepEqual(nodes.get('S9/P1'), {
    id: 'S9/P1', kind: 'part', root: 'main', stepId: 'S9', n: 1, title: 'First part', proposal: 'docs/p-split.md',
  })
  assert.equal('plan' in nodes.get('S9/P1'), false)
  assert.equal('item' in nodes.get('S9/P1'), false)
  assert.deepEqual(nodes.get('S9/P1/2'), {
    id: 'S9/P1/2', kind: 'outline', root: 'main', stepId: 'S9', n: 1, k: 2, title: 'b', proposal: 'docs/p-split.md',
  })
  assert.equal('plan' in nodes.get('S9/P1/2'), false)
})

test('a part that becomes an item that does not exist is still shown', () => {
  const { roots } = build(splitItems(), { proposals: proposalsOf(PARTS({ kind: 'item', id: 'S55' })) })
  const p3 = find(roots, 'S9/P3')
  assert.ok(p3)
  assert.deepEqual(p3.badges, [])
  assert.equal(p3.status, 'proposed')
})

test('a proposal with no version says "split proposal"', () => {
  const { roots } = build(splitItems(), { proposals: proposalsOf(PARTS(), null) })
  assert.ok(texts(find(roots, 'S9')).includes('split proposal'))
})

test('an unreadable proposal is an error badge and shows no parts', () => {
  const { roots } = build(splitItems(), { proposals: proposalsOf(null) })
  const s9 = find(roots, 'S9')
  assert.deepEqual(s9.badges, [{ type: 'error', text: 'split proposal not readable: docs/p-split.md' }])
  assert.deepEqual(ids(s9.children), ['S19'])
})

test("every node's display is statusDisplay of its kind and status, parts and outlines included", () => {
  const { roots } = build(splitItems(), { plans: planOf('S9'), proposals: proposalsOf(PARTS({ kind: 'item', id: 'S55' })) })
  let count = 0
  walk(roots, (n) => {
    count++
    assert.deepEqual(n.display, statusDisplay(SCHEMA, n.kind, n.status), n.id)
  })
  assert.ok(count >= 9)
})

// Spec §7, with child steps: the tree agrees with renderIndex on every item it shows.
test('agreement: with child steps, every renderIndex row is one tree id with exactly that status', () => {
  const root = mkdtempSync(join(tmpdir(), 'view-tree-split-'))
  const put = (name, body) => {
    const p = join(root, '.claude', 'backlog', 'items', name)
    mkdirSync(dirname(p), { recursive: true })
    writeFileSync(p, body)
  }
  put('K1.md', text({ id: 'K1', kind: 'criterion', status: 'open', order: 100 }))
  put('S1.md', text({ id: 'S1', kind: 'step', status: 'in-progress', order: 1, extra: 'tests: [K1]\nsplit: docs/s1-split.md\n' }))
  put('S2.md', text({ id: 'S2', kind: 'step', status: 'closed', order: 2, extra: 'parent: S1\ntests: [K1]\n' }))
  put('S3.md', text({ id: 'S3', kind: 'step', status: 'in-progress', order: 3, extra: 'parent: S1\ntests: [K1]\n' }))
  put('S4.md', text({ id: 'S4', kind: 'step', status: 'planned', order: 4, extra: 'tests: [K1]\n' }))

  const items = loadItems(root)
  assert.equal(items.length, 5)
  const { roots } = buildTree({
    schema: SCHEMA,
    items: items.map((item) => ({ item, root: 'main', flight: null })),
    plans: new Map(),
    ledgers: new Map(),
  })
  const index = new Map(
    renderIndex(items)
      .split('\n')
      .slice(2)
      .filter((row) => row.trim() !== '')
      .map((row) => row.split('|').map((c) => c.trim()))
      .map((cells) => [cells[1], cells[5]]),
  )
  assert.ok(index.size >= 5)
  const statuses = new Map()
  walk(roots, (n) => {
    if (!statuses.has(n.id)) statuses.set(n.id, new Set())
    statuses.get(n.id).add(n.status)
  })
  for (const [id, status] of index) assert.deepEqual(statuses.get(id), new Set([status]), id)
  assert.deepEqual(ids(find(roots, 'K1').children), ['S1', 'S4'])
  const s1 = ids(find(roots, 'S1').children)
  assert.ok(s1.includes('S2') && s1.includes('S3'), String(s1))
})
