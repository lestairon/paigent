import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderIndex, renderSummary } from '../../core/lib/backlog-render.mjs'

// Every reader sorts by the order key (spec §5.10): the chain of orders from the root.
const item = (meta) => ({
  file: `${meta.id}.md`,
  meta: { title: 't', kind: 'step', status: 'planned', order: 1, ...meta },
  evidence: [],
  decisions: [],
  errors: [],
})
const rows = (items) =>
  renderIndex(items)
    .split('\n')
    .slice(2)
    .map((row) => row.split('|')[1].trim())

const s20Family = () => [
  item({ id: 'S9', order: 75 }),
  item({ id: 'S19', order: 90 }),
  item({ id: 'S20', order: 95, status: 'in-progress' }),
  item({ id: 'S21', order: 1, parent: 'S20' }),
  item({ id: 'S22', order: 2, parent: 'S20' }),
]

test('children numbered by position sort under their parent, not at the top', () => {
  assert.deepEqual(rows(s20Family()), ['S9', 'S19', 'S20', 'S21', 'S22'])
})

test('a child inherits its parent place: 75.1 sorts before 90', () => {
  const items = [
    item({ id: 'S9', order: 75 }),
    item({ id: 'S19', order: 90 }),
    item({ id: 'S40', order: 1, parent: 'S9' }),
    item({ id: 'S41', order: 2, parent: 'S9' }),
  ]
  assert.deepEqual(rows(items), ['S9', 'S40', 'S41', 'S19'])
})

test('the digest picks current and next by the key, skipping a busy parent', () => {
  const out = renderSummary(s20Family(), [], null)
  assert.equal(out[1], 'current: S9 t [planned]')
  assert.equal(out[2], 'next: S19 t')
})

test('siblings compare as numbers: 2 before 10', () => {
  const items = [
    item({ id: 'S20', order: 95 }),
    item({ id: 'S30', order: 10, parent: 'S20' }),
    item({ id: 'S31', order: 2, parent: 'S20' }),
  ]
  assert.deepEqual(rows(items), ['S20', 'S31', 'S30'])
})

test('criteria still follow every step, each group by its key', () => {
  const items = [
    item({ id: 'K2', kind: 'criterion', status: 'open', order: 20 }),
    item({ id: 'K1', kind: 'criterion', status: 'open', order: 10 }),
    item({ id: 'S1', order: 50 }),
  ]
  assert.deepEqual(rows(items), ['S1', 'K1', 'K2'])
})
