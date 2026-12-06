import test from 'node:test'
import assert from 'node:assert/strict'
import { orderChains, compareChains, formatChain, byChainThenId, itemChains, orderFindings } from '../../core/lib/backlog-order.mjs'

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

const oi = (id, kind, order, parent, errors = []) => ({ meta: { id, kind, order, parent }, errors })

test('orderFindings: two siblings with the same order are one error', () => {
  const f = orderFindings([oi('S20', 'step', 95), oi('S22', 'step', 2, 'S20'), oi('S21', 'step', 2, 'S20'), oi('S23', 'step', 3, 'S20')])
  assert.deepEqual(f, [{ id: 'S21', rule: 'duplicate-order', message: 'S21 and S22 share order 2 under S20 (key 95.2)' }])
})

test('orderFindings: two top-level steps at the same order are an error', () => {
  const f = orderFindings([oi('S9', 'step', 75), oi('S40', 'step', 75)])
  assert.deepEqual(f, [{ id: 'S40', rule: 'duplicate-order', message: 'S40 and S9 share top-level order 75 (key 75)' }])
})

test('orderFindings: a top-level step and a criterion at the same order are an error', () => {
  const f = orderFindings([oi('S9', 'step', 75), oi('K9', 'criterion', 75)])
  assert.deepEqual(f, [{ id: 'K9', rule: 'duplicate-order', message: 'K9 and S9 share top-level order 75 (key 75)' }])
})

test('orderFindings: a known key warns', () => {
  const f = orderFindings([oi('S9', 'step', 75), oi('K9', 'criterion', 75)], { known: ['75'] })
  assert.deepEqual(f, [
    { id: 'K9', rule: 'duplicate-order', level: 'warning', message: 'existing duplicate, fix when convenient: K9 and S9 share top-level order 75 (key 75)' },
  ])
})

test('orderFindings: equal orders under different parents are fine', () => {
  const f = orderFindings([oi('S1', 'step', 10), oi('S2', 'step', 20), oi('S3', 'step', 1, 'S1'), oi('S4', 'step', 1, 'S2')])
  assert.deepEqual(f, [])
})

test('orderFindings: cousins under parents sharing an order are not siblings', () => {
  const f = orderFindings([oi('S1', 'step', 10), oi('S2', 'step', 10), oi('S3', 'step', 1, 'S1'), oi('S4', 'step', 1, 'S2')])
  assert.deepEqual(f.map((x) => x.message), ['S1 and S2 share top-level order 10 (key 10)'])
})

test('orderFindings: unknown parents, cycles and criterion parents are skipped', () => {
  const f = orderFindings([
    oi('S1', 'step', 5),
    oi('S2', 'step', 5, 'zz'),
    oi('S3', 'step', 6, 'S4'),
    oi('S4', 'step', 7, 'S3'),
    oi('S6', 'step', 6),
    oi('S7', 'step', 7),
    oi('K1', 'criterion', 110),
    oi('S5', 'step', 6, 'K1'),
  ])
  assert.deepEqual(f, [])
})

test('orderFindings: items with parse errors, missing orders and repeated ids are skipped', () => {
  const f = orderFindings([
    oi('S1', 'step', 5),
    oi('S2', 'step', 5, undefined, ['bad']),
    oi('S3', 'step', undefined),
    oi('S4', 'step', undefined),
    oi('S1', 'step', 5),
  ])
  assert.deepEqual(f, [])
})

test('orderFindings: the S20 fixture with children 1 to 11 has none', () => {
  const kids = Array.from({ length: 11 }, (_, i) => oi(`S${21 + i}`, 'step', i + 1, 'S20'))
  assert.deepEqual(orderFindings([oi('S9', 'step', 75), oi('S20', 'step', 95), oi('K1', 'criterion', 110), ...kids]), [])
})
