import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkItems } from '../../core/lib/backlog-rules.mjs'

const item = (meta, extra = {}) => ({
  file: `${meta.id ?? 'x'}.md`,
  meta: { title: 't', kind: 'step', status: 'planned', order: 1, ...meta },
  evidence: [],
  decisions: [],
  errors: [],
  ...extra,
})
const facts = ({ missing = [], onMain = [], git = true } = {}) => ({
  exists: (p) => !missing.includes(p),
  onMain: (c) => (git ? onMain.includes(c) : null),
})
const rules = (findings) => findings.map((f) => f.rule)

const umbrella = () => [
  item({ id: 'S9', order: 75, status: 'in-progress', split: 'docs/p-split.md' }),
  item({ id: 'S19', order: 76, status: 'in-progress', parent: 'S9' }),
  item({ id: 'S20', order: 77, status: 'planned', parent: 'S9' }),
]

test('an umbrella in progress with a child in progress is exempt from two-in-progress', () => {
  assert.deepEqual(checkItems(umbrella(), facts()), [])
})

test('an unrelated step in progress still trips two-in-progress, naming the child, not the umbrella', () => {
  const f = checkItems([...umbrella(), item({ id: 'S30', order: 80, status: 'in-progress' })], facts())
  assert.deepEqual(rules(f), ['two-in-progress'])
  assert.match(f[0].message, /S19/)
  assert.match(f[0].message, /S30/)
  assert.doesNotMatch(f[0].message, /S9\b/)
})

test('split naming a missing path is a missing-path finding', () => {
  const f = checkItems([item({ id: 'S9', split: 'docs/gone-split.md' })], facts({ missing: ['docs/gone-split.md'] }))
  assert.deepEqual(rules(f), ['missing-path'])
  assert.match(f[0].message, /docs\/gone-split\.md/)
})

test('a parent that is not an item is bad-parent', () => {
  const f = checkItems([item({ id: 'S20', parent: 'S99' })], facts())
  assert.deepEqual(rules(f), ['bad-parent'])
  assert.equal(f[0].id, 'S20')
})

test('a parent that is a criterion is bad-parent', () => {
  const f = checkItems([item({ id: 'K1', kind: 'criterion', status: 'open' }), item({ id: 'S20', parent: 'K1' })], facts())
  assert.deepEqual(rules(f), ['bad-parent'])
  assert.equal(f[0].id, 'S20')
})

test('a criterion that names a parent is bad-parent', () => {
  const f = checkItems([item({ id: 'S9' }), item({ id: 'K1', kind: 'criterion', status: 'open', parent: 'S9' })], facts())
  assert.deepEqual(rules(f), ['bad-parent'])
  assert.equal(f[0].id, 'K1')
})

test('two steps naming each other as parent are each a parent-cycle', () => {
  const f = checkItems([item({ id: 'S20', parent: 'S21' }), item({ id: 'S21', parent: 'S20' })], facts())
  const cycles = f.filter((x) => x.rule === 'parent-cycle')
  assert.equal(rules(f).filter((r) => r === 'parent-cycle').length, 2)
  assert.deepEqual(cycles.map((x) => x.id).sort(), ['S20', 'S21'])
  assert.ok(cycles.some((x) => x.message.includes('S20 → S21 → S20')))
})

test('a self-parent is a parent-cycle', () => {
  const f = checkItems([item({ id: 'S20', parent: 'S20' })], facts())
  const cycles = f.filter((x) => x.rule === 'parent-cycle')
  assert.equal(cycles.length, 1)
  assert.match(cycles[0].message, /S20 → S20/)
})

test('an umbrella closed while a child is open is umbrella-closed-early', () => {
  const f = checkItems(
    [
      item({ id: 'S9', status: 'closed', commit: 'abc1234' }),
      item({ id: 'S19', status: 'built', parent: 'S9' }),
    ],
    facts({ onMain: ['abc1234'] }),
  )
  assert.ok(rules(f).includes('umbrella-closed-early'))
  const early = f.find((x) => x.rule === 'umbrella-closed-early')
  assert.equal(early.id, 'S9')
  assert.match(early.message, /S19/)
})

test('a closed umbrella whose commit is a child merge has no findings', () => {
  const f = checkItems(
    [
      item({ id: 'S9', status: 'closed', commit: 'abc1234' }),
      item({ id: 'S19', status: 'closed', commit: 'abc1234', parent: 'S9' }),
      item({ id: 'S20', status: 'closed', commit: 'def5678', parent: 'S9' }),
    ],
    facts({ onMain: ['abc1234', 'def5678'] }),
  )
  assert.deepEqual(f, [])
})

test('a closed umbrella whose commit is no child merge is umbrella-commit', () => {
  const f = checkItems(
    [
      item({ id: 'S9', status: 'closed', commit: 'abc1234' }),
      item({ id: 'S19', status: 'closed', commit: 'def5678', parent: 'S9' }),
      item({ id: 'S20', status: 'closed', commit: '0123abc', parent: 'S9' }),
    ],
    facts({ onMain: ['abc1234', 'def5678', '0123abc'] }),
  )
  assert.deepEqual(rules(f), ['umbrella-commit'])
  assert.equal(f[0].id, 'S9')
  assert.match(f[0].message, /S19=def5678/)
})

test('an umbrella still open after every child closed is umbrella-open', () => {
  const f = checkItems(
    [
      item({ id: 'S9', status: 'in-progress' }),
      item({ id: 'S19', status: 'closed', commit: 'def5678', parent: 'S9' }),
      item({ id: 'S20', status: 'closed', commit: '0123abc', parent: 'S9' }),
    ],
    facts({ onMain: ['def5678', '0123abc'] }),
  )
  assert.deepEqual(rules(f), ['umbrella-open'])
  assert.equal(f[0].id, 'S9')
})

test('a step with an existing split and no children has no findings', () => {
  assert.deepEqual(checkItems([item({ id: 'S9', status: 'in-progress', split: 'docs/p-split.md' })], facts()), [])
})
