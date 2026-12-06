import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseDeferred } from '../../core/lib/deferred-records.mjs'
import { deferredTree } from '../lib/view-deferred.mjs'
import { paneRows } from '../lib/unit-pane.mjs'

const SPEC = 'docs/spec.md'
const ITEM = [
  '## Deferred',
  '- S9-D1 — a in lib',
  '  - from: `.claude/tools/lib/a.mjs`:3',
  '  - touches: `.claude/tools/lib/a.mjs`',
  '  - state: 2026-11-25 — open',
  '- S9-D2 — b in lib and a section',
  '  - from: `.claude/tools/lib/b.mjs`',
  '  - touches: `.claude/tools/lib/b.mjs`, §5.12',
  '  - state: 2026-11-25 — open',
  '  - left by: 2026-11-26 — S10 — out of scope',
  '- S9-D3 — a rule only',
  '  - from: back-fill — `docs/old.md`',
  '  - touches: unknown',
  '  - rule: no-silent-zero',
  '  - state: 2026-11-25 — open',
  '- S9-D4 — a section only',
  '  - from: `docs/spec.md`',
  '  - touches: §7.5',
  '  - state: 2026-11-25 — open',
  '- S9-D5 — unknown one',
  '  - from: back-fill — `docs/old.md`',
  '  - touches: unknown',
  '  - state: 2026-11-25 — open',
  '- S9-D6 — unknown two',
  '  - from: back-fill — `docs/old.md`:9',
  '  - touches: unknown',
  '  - state: 2026-11-25 — open',
  '- S9-D7 — dismissed',
  '  - from: `.claude/tools/lib/a.mjs`',
  '  - touches: `.claude/tools/lib/a.mjs`',
  '  - state: 2026-11-25 — dismissed (not worth it)',
  '- S9-D8 — taken',
  '  - from: `.claude/tools/lib/a.mjs`',
  '  - touches: `.claude/tools/lib/a.mjs`',
  '  - state: 2026-11-25 — taken by S10',
  '- S9-D9 — c in lib',
  '  - from: `.claude/tools/lib/c.mjs`',
  '  - touches: `.claude/tools/lib/c.mjs`',
  '  - state: 2026-11-25 — open',
  '',
].join('\n')

const FILE = '.claude/backlog/items/S9-x.md'
const records = () => {
  const { records, problems } = parseDeferred(ITEM, { spec: SPEC })
  assert.deepEqual(problems, [])
  return records.map((r) => ({ ...r, root: 'main', file: FILE }))
}
const OPTS = { id: 'deferred', title: 'Deferred' }
const ids = (nodes) => nodes.map((n) => n.id)

test('deferredTree: the node, its open count and its groups in groupRecords order, unknown last', () => {
  const { node } = deferredTree(records(), OPTS)
  assert.equal(node.id, 'deferred')
  assert.equal(node.kind, 'deferred')
  assert.equal(node.title, 'Deferred')
  assert.equal(node.status, null)
  assert.equal(node.cost, null)
  assert.equal(node.statusFrom, 'none')
  assert.deepEqual(node.badges, [{ type: 'count', text: '7 open' }])
  assert.deepEqual(ids(node.children), [
    'deferred/path:.claude/tools/lib/',
    'deferred/section:docs/spec.md#§5.12',
    'deferred/section:docs/spec.md#§7.5',
    'deferred/rule:no-silent-zero',
    'deferred/unknown',
  ])
  assert.deepEqual(node.children.map((g) => g.title), [
    '.claude/tools/lib/', 'docs/spec.md#§5.12', 'docs/spec.md#§7.5', 'rule no-silent-zero', 'touches unknown',
  ])
  for (const g of node.children) assert.equal(g.kind, 'deferred-group')
})

test('deferredTree: records sharing a directory share a group; record nodes and their titles', () => {
  const { node } = deferredTree(records(), OPTS)
  const path = node.children[0]
  assert.deepEqual(ids(path.children), [
    'deferred/path:.claude/tools/lib//S9-D1', 'deferred/path:.claude/tools/lib//S9-D2', 'deferred/path:.claude/tools/lib//S9-D9',
  ])
  const d1 = path.children[0]
  assert.equal(d1.kind, 'record')
  assert.equal(d1.title, 'S9-D1 — a in lib')
  assert.deepEqual(d1.badges, [])
  assert.deepEqual(d1.children, [])
})

test('deferredTree: a record in a path and a section group shows in each, marked in 2 groups', () => {
  const { node } = deferredTree(records(), OPTS)
  const d2 = node.children.flatMap((g) => g.children).filter((r) => r.id.endsWith('/S9-D2'))
  assert.deepEqual(ids(d2), ['deferred/path:.claude/tools/lib//S9-D2', 'deferred/section:docs/spec.md#§5.12/S9-D2'])
  for (const r of d2) assert.deepEqual(r.badges, [{ type: 'multi', text: 'in 2 groups' }])
})

test('deferredTree: a section-only and a rule-only record each sit in one group, unmarked', () => {
  const { node } = deferredTree(records(), OPTS)
  assert.deepEqual(ids(node.children[2].children), ['deferred/section:docs/spec.md#§7.5/S9-D4'])
  assert.deepEqual(ids(node.children[3].children), ['deferred/rule:no-silent-zero/S9-D3'])
  assert.deepEqual(node.children[3].children[0].badges, [])
})

test('deferredTree: touches unknown with no rule go to the touches unknown group; dismissed and taken are absent', () => {
  const { node, infos } = deferredTree(records(), OPTS)
  assert.deepEqual(ids(node.children[4].children), ['deferred/unknown/S9-D5', 'deferred/unknown/S9-D6'])
  const all = [...infos.values()].map((i) => i.recordId).filter(Boolean)
  assert.ok(!all.includes('S9-D7'))
  assert.ok(!all.includes('S9-D8'))
})

test('deferredTree: infos map every node id', () => {
  const { node, infos } = deferredTree(records(), OPTS)
  const every = []
  const walk = (n) => { every.push(n.id); n.children.forEach(walk) }
  walk(node)
  assert.deepEqual([...infos.keys()].sort(), every.sort())
  assert.deepEqual(infos.get('deferred'), { id: 'deferred', kind: 'deferred' })
  assert.deepEqual(infos.get('deferred/unknown'), { id: 'deferred/unknown', kind: 'deferred-group' })
  assert.deepEqual(infos.get('deferred/section:docs/spec.md#§5.12/S9-D2'), {
    id: 'deferred/section:docs/spec.md#§5.12/S9-D2', kind: 'record', root: 'main', recordId: 'S9-D2', item: 'S9',
  })
})

test('deferredTree: no unknown group when every open record has a group key', () => {
  const some = records().filter((r) => !['S9-D5', 'S9-D6'].includes(r.id))
  const { node } = deferredTree(some, OPTS)
  assert.ok(!ids(node.children).includes('deferred/unknown'))
  assert.deepEqual(node.badges, [{ type: 'count', text: '5 open' }])
})

test('deferredTree: null when no record is open', () => {
  const closed = records().filter((r) => r.state.kind !== 'open')
  assert.equal(closed.length, 2)
  assert.equal(deferredTree(closed, OPTS), null)
  assert.equal(deferredTree([], OPTS), null)
})

test('deferredTree: never throws', () => {
  const bad = [
    [undefined, OPTS], [null, OPTS], [42, OPTS], ['text', OPTS], [records(), undefined], [records(), null],
    [records(), { id: '', title: 'x' }], [[null, 3, 'x', {}], OPTS],
    [[{ id: 'X-D1', state: { kind: 'open' }, touches: { paths: [5] } }], OPTS],
    [[{ id: 'X-D1', state: { kind: 'open' }, touches: 'nonsense', rule: 7 }], OPTS],
  ]
  for (const [r, o] of bad) assert.doesNotThrow(() => deferredTree(r, o))
  assert.equal(deferredTree(undefined, OPTS), null)
  assert.equal(deferredTree(records(), undefined), null)
})

test('paneRows: the deferred row lists the item\'s own records in every state, one line each', () => {
  const rows = paneRows({ id: 'S9', kind: 'step', root: 'main', itemPath: FILE, deferred: records() })
  const row = rows.find((r) => r.row === 'deferred')
  assert.deepEqual(row.lines.map((l) => l.text), [
    'S9-D1 — open — a in lib',
    'S9-D2 — open — b in lib and a section',
    'S9-D3 — open — a rule only',
    'S9-D4 — open — a section only',
    'S9-D5 — open — unknown one',
    'S9-D6 — open — unknown two',
    'S9-D7 — dismissed (not worth it) — dismissed',
    'S9-D8 — taken by S10 — taken',
    'S9-D9 — open — c in lib',
  ])
  assert.deepEqual(row.lines[0].link, { root: 'main', path: FILE })
})

test('paneRows: the deferred row stays empty without records and never throws on bad ones', () => {
  for (const deferred of [undefined, null, [], 'x', 3]) {
    const row = paneRows({ id: 'S9', kind: 'step', deferred }).find((r) => r.row === 'deferred')
    assert.deepEqual(row, { row: 'deferred', label: 'deferred', lines: [] })
  }
  const row = paneRows({ id: 'S9', kind: 'step', deferred: [null, 4, { id: 'S9-D1' }, { what: 'x', state: { kind: 'open' } }] }).find((r) => r.row === 'deferred')
  assert.equal(row.row, 'deferred')
  assert.ok(row.lines.every((l) => typeof l.text === 'string'))
})
