import test from 'node:test'
import assert from 'node:assert/strict'
import { orderChains, compareChains, formatChain, byChainThenId, itemChains } from '../lib/backlog-order.mjs'

test('chains: top, child, grandchild', () => {
  const m = orderChains([
    { id: 'A', order: 75, parent: null },
    { id: 'B', order: 3, parent: 'A' },
    { id: 'C', order: 1, parent: 'B' },
    { id: 'D', order: 95, parent: null },
  ])
  assert.deepEqual(m.get('A'), { chain: [75], rooted: true })
  assert.equal(formatChain(m.get('C').chain), '75.3.1')
  assert.equal(formatChain([Infinity]), '?')
})

test('compare', () => {
  assert.ok(compareChains([75, 3], [90]) < 0)
  assert.ok(compareChains([95], [95, 1]) < 0)
  assert.ok(compareChains([95, 2], [95, 10]) < 0)
  assert.ok(compareChains([Infinity], [140]) > 0)
  assert.equal(compareChains([Infinity], [Infinity]), 0)
})

test('missing order is Infinity', () => {
  assert.deepEqual(orderChains([{ id: 'A', order: undefined, parent: null }]).get('A').chain, [Infinity])
})

test('loops, self-parent, unknown parent', () => {
  const m = orderChains([
    { id: 'A', order: 1, parent: 'B' },
    { id: 'B', order: 2, parent: 'A' },
    { id: 'S', order: 3, parent: 'S' },
    { id: 'U', order: 4, parent: 'zz' },
  ])
  assert.deepEqual(m.get('A'), { chain: [1], rooted: false })
  assert.deepEqual(m.get('B'), { chain: [2], rooted: false })
  assert.deepEqual(m.get('S'), { chain: [3], rooted: false })
  assert.equal(m.get('U').rooted, false)
})

test('itemChains applies backlog rules', () => {
  const it = (id, kind, order, parent, errors = []) => ({ meta: { id, kind, order, parent }, errors })
  const m = itemChains([
    it('S1', 'step', 10),
    it('S2', 'step', 2, 'S1'),
    it('K1', 'criterion', 5, 'S1'),
    it('S3', 'step', 6, 'K1'),
    it('BAD', 'step', 7, 'S1', ['x']),
  ])
  assert.deepEqual(m.get('S2'), { chain: [10, 2], rooted: true })
  assert.deepEqual(m.get('K1'), { chain: [5], rooted: false })
  assert.deepEqual(m.get('S3'), { chain: [6], rooted: false })
  assert.equal(m.has('BAD'), false)
})

test('byChainThenId breaks ties by id', () => {
  const m = orderChains([
    { id: 'b', order: 1, parent: null },
    { id: 'a', order: 1, parent: null },
  ])
  assert.deepEqual(['b', 'a'].sort(byChainThenId(m, (x) => x)), ['a', 'b'])
})
