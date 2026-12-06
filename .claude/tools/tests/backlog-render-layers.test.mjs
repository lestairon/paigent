import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderIndex, renderSummary } from '../../core/lib/backlog-render.mjs'

// S52: the index shows each item's parent and role; the digest names the parent.
const item = (meta, extra = {}) => ({
  file: `${meta.id ?? 'x'}.md`,
  meta: { title: 't', kind: 'step', status: 'planned', order: 1, ...meta },
  evidence: [],
  decisions: [],
  errors: [],
  ...extra,
})
const rowsOf = (items) => renderIndex(items).split('\n').slice(2)
const rowFor = (items, id) => rowsOf(items).find((r) => r.split('|')[1].trim() === id)

test('the index header and separator have seven columns', () => {
  const [header, sep] = renderIndex([]).split('\n')
  assert.equal(header, '| id | kind | parent | role | status | title | plan |')
  assert.equal(sep, '|---|---|---|---|---|---|---|')
})

test('rows carry the parent and the role: umbrella, step, criterion', () => {
  const items = [
    item({ id: 'U', order: 1, status: 'closed', commit: 'abc1234', title: 'umb' }),
    item({ id: 'C1', order: 1, status: 'closed', commit: 'abc1234', parent: 'U', title: 'one' }),
    item({ id: 'C2', order: 2, status: 'planned', parent: 'U', title: 'two', plan: 'docs/p.md' }),
    item({ id: 'S', order: 2, status: 'planned', title: 'plain' }),
    item({ id: 'K', order: 1, kind: 'criterion', status: 'open', title: 'crit' }),
  ]
  assert.equal(rowFor(items, 'U'), '| U | step |  | umbrella | closed | umb |  |')
  assert.equal(rowFor(items, 'C1'), '| C1 | step | U | step | closed | one |  |')
  assert.equal(rowFor(items, 'C2'), '| C2 | step | U | step | planned | two | docs/p.md |')
  assert.equal(rowFor(items, 'S'), '| S | step |  | step | planned | plain |  |')
  assert.equal(rowFor(items, 'K'), '| K | criterion |  | criterion | open | crit |  |')
})

test('a step named as parent only by an item with parse errors is a step', () => {
  const items = [
    item({ id: 'P', order: 1 }),
    item({ id: 'B', order: 2, parent: 'P' }, { errors: [{ rule: 'x', message: 'bad' }] }),
  ]
  assert.equal(rowFor(items, 'P'), '| P | step |  | step | planned | t |  |')
})

test('a step with split parts and no child step is a step', () => {
  const items = [item({ id: 'S5', order: 1, split: 'docs/x-split.md' })]
  assert.equal(rowFor(items, 'S5'), '| S5 | step |  | step | planned | t |  |')
})

test('row order is unchanged by the new columns', () => {
  const items = [
    item({ id: 'S9', order: 75 }),
    item({ id: 'S19', order: 90 }),
    item({ id: 'S20', order: 95, status: 'in-progress' }),
    item({ id: 'S21', order: 1, parent: 'S20' }),
    item({ id: 'S22', order: 2, parent: 'S20' }),
  ]
  assert.deepEqual(rowsOf(items).map((r) => r.split('|')[1].trim()), ['S9', 'S19', 'S20', 'S21', 'S22'])
  assert.equal(rowFor(items, 'S20'), '| S20 | step |  | umbrella | in-progress | t |  |')
  assert.equal(rowFor(items, 'S21'), '| S21 | step | S20 | step | planned | t |  |')
})

const family = () => [
  item({ id: 'S9', order: 75, status: 'in-progress' }),
  item({ id: 'S19', order: 76, status: 'in-progress', parent: 'S9' }),
  item({ id: 'S20', order: 77, status: 'planned', parent: 'S9' }),
]

test('the digest names the parent before the current and next step', () => {
  const out = renderSummary(family(), [], null)
  assert.equal(out[1], 'current: S9 › S19 t [in-progress]')
  assert.equal(out[2], 'next: S9 › S20 t')
})

test('a step with no parent keeps the old digest line; the parent form keeps the last suffix', () => {
  const plain = renderSummary([item({ id: 'S2', order: 2, status: 'in-progress' })], [], null)
  assert.equal(plain[1], 'current: S2 t [in-progress]')
  const out = renderSummary(family(), [], null, (id) => (id === 'S19' ? 'x' : null))
  assert.equal(out[1], 'current: S9 › S19 t [in-progress] · last: x')
  assert.equal(out[2], 'next: S9 › S20 t')
})

test('a parent value with a newline stays on one line', () => {
  const out = renderSummary([item({ id: 'S19', order: 76, status: 'in-progress', parent: 'S9\nX' })], [], null)
  assert.equal(out[1], 'current: S9 X › S19 t [in-progress]')
  assert.equal(out.length, 2)
})
