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
const build = (items, plans = new Map(), ledgers = new Map()) => buildTree({ schema: SCHEMA, items, plans, ledgers })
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

test('roots: criteria by order, errored criterion without order last, then the unlinked group', () => {
  const bad = entry({ id: 'K0', kind: 'criterion', status: 'open' })
  const { roots } = build([crit('K2', 110), bad, crit('K1', 100), step('S1', 1)])
  assert.deepEqual(ids(roots), ['K1', 'K2', 'K0', 'unlinked'])
  const group = roots[3]
  assert.equal(group.kind, 'group')
  assert.equal(group.title, 'Not linked to a criterion')
  assert.deepEqual(ids(group.children), ['S1'])
})

test('roots: criteria without order sort by id among themselves; no unlinked group when empty', () => {
  const a = entry({ id: 'K9', kind: 'criterion', status: 'open' })
  const b = entry({ id: 'K3', kind: 'criterion', status: 'open' })
  const { roots, nodes } = build([a, crit('K1', 100), b])
  assert.deepEqual(ids(roots), ['K1', 'K3', 'K9'])
  assert.equal(nodes.has('unlinked'), false)
})

test('a step testing two criteria appears under both with the same id and data', () => {
  const { roots, nodes } = build([crit('K1', 100), crit('K2', 110), step('S4', 4, 'closed', ['K1', 'K2'])])
  const under1 = roots[0].children.find((n) => n.id === 'S4')
  const under2 = roots[1].children.find((n) => n.id === 'S4')
  assert.ok(under1 && under2)
  assert.deepEqual(under1, under2)
  assert.equal(nodes.get('S4').kind, 'step')
})

test('steps under a criterion sort by order then id; untested or non-criterion tests go to unlinked', () => {
  const { roots } = build([
    crit('K1', 100),
    step('S3', 5, 'planned', ['K1']),
    step('S2', 5, 'planned', ['K1']),
    step('S1', 9, 'planned', ['K1']),
    step('S0', 1, 'planned', ['K1']),
    step('S8', 8),
    step('S7', 7, 'planned', ['S1']),
  ])
  assert.deepEqual(ids(roots[0].children), ['S0', 'S2', 'S3', 'S1'])
  assert.deepEqual(ids(roots[1].children), ['S7', 'S8'])
})

test('an item of a kind the schema does not declare goes under unlinked with an error badge', () => {
  const odd = entry({ id: 'E1', kind: 'epic', status: 'open', order: 1 })
  const { roots, nodes } = build([crit('K1', 100), odd])
  const group = roots.find((n) => n.id === 'unlinked')
  const node = group.children.find((n) => n.id === 'E1')
  assert.ok(node.badges.some((b) => b.type === 'error' && b.text === 'unknown kind "epic"'))
  assert.equal(nodes.get('E1').kind, 'epic')
})

test('an item with parse errors still appears, with a parse-error badge; no id → file:<basename>', () => {
  const noOrder = entry({ id: 'S5', kind: 'step', status: 'planned', extra: 'tests: [K1]\n' })
  const noId = entry({ kind: 'step', status: 'planned', order: 3 }, '.claude/backlog/items/broken-thing.md')
  const n = noId.item.errors.length
  const { roots, nodes } = build([crit('K1', 100), noOrder, noId])
  const s5 = find(roots, 'S5')
  assert.ok(s5)
  assert.ok(s5.badges.some((b) => b.type === 'error' && b.text === `${noOrder.item.errors.length} parse error(s)`))
  const anon = find(roots, 'file:broken-thing')
  assert.ok(anon)
  assert.ok(anon.badges.some((b) => b.type === 'error' && b.text === `${n} parse error(s)`))
  assert.equal(nodes.get('file:broken-thing').file, '.claude/backlog/items/broken-thing.md')
})

test('duplicate ids: the first keeps the id, the second gets id@basename and an error badge', () => {
  const first = step('S5', 5)
  const second = entry({ id: 'S5', kind: 'step', status: 'built', order: 6 }, '.claude/backlog/items/S5-copy.md')
  const { roots, nodes } = build([first, second])
  const group = roots.find((n) => n.id === 'unlinked')
  assert.deepEqual(ids(group.children), ['S5', 'S5@S5-copy'])
  const dup = group.children[1]
  assert.ok(dup.badges.some((b) => b.type === 'error' && b.text === 'duplicate id S5 (also .claude/backlog/items/S5.md)'))
  assert.equal(nodes.get('S5').file, '.claude/backlog/items/S5.md')
  assert.equal(nodes.get('S5@S5-copy').file, '.claude/backlog/items/S5-copy.md')
  assert.equal(nodes.get('S5').item, first.item)
})

const PLAN = '/r/docs/superpowers/plans/p.md'
const planOf = (id) =>
  new Map([[id, { path: PLAN, tasks: [{ n: 1, title: 'one' }, { n: 2, title: 'two' }, { n: 3, title: 'three' }] }]])
const ledgerOf = (id) =>
  new Map([[id, { done: new Set([1]), cost: new Map([[1, { tokens: 10, seconds: 2 }], [2, null]]) }]])

test('tasks of an open step: ledger status and cost, else unknown', () => {
  const { roots, nodes } = build([step('S7', 7, 'planned')], planOf('S7'), ledgerOf('S7'))
  const s7 = find(roots, 'S7')
  assert.deepEqual(ids(s7.children), ['S7/T1', 'S7/T2', 'S7/T3'])
  const [t1, t2, t3] = s7.children
  assert.equal(t1.kind, 'task')
  assert.equal(t1.title, 'one')
  assert.equal(t1.status, 'done')
  assert.equal(t1.statusFrom, 'ledger')
  assert.deepEqual(t1.cost, { tokens: 10, seconds: 2 })
  assert.equal(t2.status, 'unknown')
  assert.equal(t2.statusFrom, 'none')
  assert.equal(t2.cost, null)
  assert.equal(t3.status, 'unknown')
  assert.equal(t3.statusFrom, 'none')
  assert.equal(t3.cost, null)
  assert.deepEqual(t1.children, [])
  assert.deepEqual(nodes.get('S7/T2'), { id: 'S7/T2', kind: 'task', root: 'main', stepId: 'S7', n: 2, title: 'two', plan: PLAN })
})

test('tasks of a closed step: done from the ledger, else done because the step is closed', () => {
  const { roots } = build([step('S7', 7, 'closed')], planOf('S7'), ledgerOf('S7'))
  const [t1, t2, t3] = find(roots, 'S7').children
  assert.equal(t1.status, 'done')
  assert.equal(t1.statusFrom, 'ledger')
  assert.equal(t2.status, 'done')
  assert.equal(t2.statusFrom, 'step closed')
  assert.equal(t2.cost, null)
  assert.equal(t3.status, 'done')
  assert.equal(t3.statusFrom, 'step closed')
})

test('no ledger is read as an empty ledger', () => {
  const { roots } = build([step('S7', 7, 'built')], planOf('S7'), new Map([['S7', null]]))
  for (const t of find(roots, 'S7').children) {
    assert.equal(t.status, 'unknown')
    assert.equal(t.statusFrom, 'none')
    assert.equal(t.cost, null)
  }
})

test('a step whose plan cannot be read gets an error badge and no children', () => {
  const plans = new Map([['S7', { path: 'docs/superpowers/plans/gone.md', tasks: null }]])
  const { roots } = build([step('S7', 7)], plans)
  const s7 = find(roots, 'S7')
  assert.deepEqual(s7.children, [])
  assert.ok(s7.badges.some((b) => b.type === 'error' && b.text === 'plan not readable: docs/superpowers/plans/gone.md'))
})

test('a flight item carries the flight and warning badges and its root key', () => {
  const flight = entry({ id: 'S9', kind: 'step', status: 'in-progress', order: 9 }, '.claude/backlog/items/S9.md', {
    root: 'wt:S9',
    flight: { path: '/r/.worktrees/S9-x', others: ['/r/.worktrees/S9-y'] },
  })
  const { roots, nodes } = build([flight], planOf('S9'))
  const s9 = find(roots, 'S9')
  assert.deepEqual(s9.badges, [
    { type: 'flight', text: 'in flight · /r/.worktrees/S9-x' },
    { type: 'warning', text: 'also on /r/.worktrees/S9-y' },
  ])
  assert.equal(nodes.get('S9').root, 'wt:S9')
  assert.equal(nodes.get('S9/T1').root, 'wt:S9')
})

test('item nodes carry their status from the item and the info the pane needs', () => {
  const k1 = crit('K1', 100, 'met')
  const { roots, nodes } = build([k1])
  assert.equal(roots[0].status, 'met')
  assert.equal(roots[0].statusFrom, 'item')
  assert.equal(roots[0].cost, null)
  assert.deepEqual(nodes.get('K1'), { id: 'K1', kind: 'criterion', root: 'main', file: k1.item.file, item: k1.item })
  assert.deepEqual(nodes.get('unlinked'), undefined)
})

test("every node's display is statusDisplay of its kind and status", () => {
  const { roots } = build(
    [crit('K1', 100, 'met'), step('S7', 7, 'closed', ['K1']), step('S8', 8, 'weird'), entry({ id: 'E1', kind: 'epic', status: 'x', order: 1 })],
    planOf('S7'),
    ledgerOf('S7'),
  )
  let count = 0
  walk(roots, (n) => {
    count++
    assert.deepEqual(n.display, statusDisplay(SCHEMA, n.kind, n.status), n.id)
  })
  assert.ok(count >= 8)
})

// Spec §7: the tree agrees with renderIndex on every item it shows.
test('agreement: every renderIndex row is one tree id with exactly that status', () => {
  const root = mkdtempSync(join(tmpdir(), 'view-tree-'))
  const put = (name, body) => {
    const p = join(root, '.claude', 'backlog', 'items', name)
    mkdirSync(dirname(p), { recursive: true })
    writeFileSync(p, body)
  }
  put('K1.md', text({ id: 'K1', kind: 'criterion', status: 'open', order: 100 }))
  put('K2.md', text({ id: 'K2', kind: 'criterion', status: 'met', order: 110 }))
  put('S1.md', text({ id: 'S1', kind: 'step', status: 'closed', order: 1, extra: 'tests: [K1]\n' }))
  put('S2.md', text({ id: 'S2', kind: 'step', status: 'built', order: 2, extra: 'tests: [K1, K2]\n' }))
  put('S3.md', text({ id: 'S3', kind: 'step', status: 'in-progress', order: 3 }))
  put('S4.md', text({ id: 'S4', kind: 'step', status: 'planned', order: 4, extra: 'tests: [K2]\n' }))
  put('S5.md', text({ id: 'S5', kind: 'step', status: 'planned' }))

  const items = loadItems(root)
  assert.equal(items.length, 7)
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
      .map((row) => row.split('|').map((c) => c.trim()))
      .map((cells) => [cells[1], cells[5]]),
  )
  assert.equal(index.size, 6)

  const seen = new Map()
  walk(roots, (n) => {
    if (n.kind !== 'step' && n.kind !== 'criterion') return
    if (!seen.has(n.id)) seen.set(n.id, { statuses: new Set(), node: n })
    seen.get(n.id).statuses.add(n.status)
  })
  const validIds = items
    .filter((it) => it.errors.length === 0 && (it.meta.kind === 'step' || it.meta.kind === 'criterion'))
    .map((it) => it.meta.id)
  const treeValid = [...seen.keys()].filter((id) => validIds.includes(id))
  assert.deepEqual(new Set(treeValid), new Set(index.keys()))
  for (const [id, status] of index) assert.deepEqual(seen.get(id).statuses, new Set([status]), id)

  assert.equal(index.has('S5'), false)
  const broken = seen.get('S5')
  assert.ok(broken, 'the broken item is in the tree')
  assert.ok(broken.node.badges.some((b) => b.type === 'error'))
})
