import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groupSpawns, stepExcess, firstTurnUsd, parity, TRIGGER4_LIMIT } from './s50-cache.mjs'

const MIN = 60 * 1000
const T0 = Date.UTC(2026, 10, 29, 12, 0, 0)
// A synthetic spawn: start and end in minutes after T0, no transcript text.
const sp = (o) => ({ step: 'S40', agent: 'implementer', model: 'opus', first_in: 0, first_rd: 0, first_w: 0, ...o, first_ms: T0 + o.a * MIN, last_ms: T0 + o.b * MIN })
const cost = { 'implementer opus': { other_type_usd: 0.05 }, 'reviewer opus': { other_type_usd: 0.05 }, 'implementer sonnet': { other_type_usd: 0.025 }, 'reviewer sonnet': { other_type_usd: 0.025 } }
// opus first turn writes cost 5 dollars per million tokens
const writes = (usd, model = 'opus') => Math.round(usd / (model === 'opus' ? 5 : 2.5) * 1e6)

test('groupSpawns: a spawn whose only neighbour within 5 minutes is another model is other model only', () => {
  const g = groupSpawns([sp({ a: 0, b: 10, model: 'sonnet', agent: 'reviewer' }), sp({ a: 12, b: 20 })])
  assert.equal(g[1].group, 'other model only')
  assert.equal(g[0].group, 'none within 5m')
})
test('groupSpawns: a neighbour that ended more than 5 minutes before the start is ignored', () => {
  const g = groupSpawns([sp({ a: 0, b: 10, model: 'sonnet' }), sp({ a: 15.5, b: 20 })])
  assert.equal(g[1].group, 'none within 5m')
})
test('groupSpawns: a neighbour that ended exactly 5 minutes before still counts', () => {
  const g = groupSpawns([sp({ a: 0, b: 10, model: 'sonnet' }), sp({ a: 15, b: 20 })])
  assert.equal(g[1].group, 'other model only')
})
test('groupSpawns: same model other type wins over other model', () => {
  const g = groupSpawns([sp({ a: 0, b: 10, model: 'sonnet' }), sp({ a: 1, b: 11, agent: 'reviewer' }), sp({ a: 12, b: 20 })])
  assert.equal(g[2].group, 'same model other type')
})
test('groupSpawns: same model and type wins over everything', () => {
  const g = groupSpawns([sp({ a: 0, b: 10, model: 'sonnet' }), sp({ a: 1, b: 11, agent: 'reviewer' }), sp({ a: 2, b: 12 }), sp({ a: 13, b: 20 })])
  assert.equal(g[3].group, 'same model+type')
})
test('groupSpawns: a later spawn is no neighbour, the input is not changed, the order is kept', () => {
  const input = [sp({ a: 0, b: 10 }), sp({ a: 1, b: 2, model: 'sonnet' })]
  const g = groupSpawns(input)
  assert.equal(g[0].group, 'none within 5m')
  assert.equal(g[1].group, 'other model only')
  assert.equal('group' in input[0], false)
  assert.equal(g[1].model, 'sonnet')
})
test('firstTurnUsd prices input, 5-minute write and read per model', () => {
  assert.equal(firstTurnUsd({ model: 'opus', first_in: 1e6, first_w: 1e6, first_rd: 1e6 }), 4 + 5 + 0.2)
  assert.equal(firstTurnUsd({ model: 'sonnet', first_in: 1e6, first_w: 1e6, first_rd: 1e6 }), 2 + 2.5 + 0.1)
})
test('stepExcess sums first-turn dollars minus the median, leaves out planners and same-model groups', () => {
  const spawns = groupSpawns([
    sp({ a: 0, b: 10, model: 'sonnet', agent: 'reviewer', step: 'S51' }),
    sp({ a: 12, b: 20, first_w: writes(0.2) }), // other model only: 0.2 - 0.05
    sp({ a: 40, b: 45, model: 'sonnet', agent: 'reviewer', step: 'S51' }),
    sp({ a: 47, b: 55, agent: 'planner', first_w: writes(0.9) }), // other model only, but a planner: left out of the sum
    sp({ a: 100, b: 110, first_w: writes(0.9) }), // none within 5m: left out
    sp({ a: 111, b: 120, first_w: writes(0.9) }), // same model+type: left out
  ])
  const r = stepExcess(spawns, cost)
  assert.equal(r.S40.found, 4)
  assert.equal(r.S40.cold, 2)
  assert.equal(r.S40.counted, 1)
  assert.ok(Math.abs(r.S40.excess - 0.15) < 1e-9)
  assert.equal(r.S40.fired, false)
  assert.equal(r.S51.found, 2)
  assert.equal(r.S51.excess, 0)
})
test('stepExcess leaves out same model other type too', () => {
  const r = stepExcess(groupSpawns([
    sp({ a: 0, b: 10, agent: 'reviewer', step: 'S99' }),
    sp({ a: 12, b: 20, step: 'S99', first_w: writes(0.9) }),
  ]), cost).S99
  assert.equal(r.found, 2)
  assert.equal(r.cold, 0)
  assert.equal(r.excess, 0)
})
test('parity counts matched, differing and missing rows on session and start', () => {
  const g = groupSpawns([sp({ a: 0, b: 10, session: 'aaaaaaaa' }), sp({ a: 12, b: 20, session: 'aaaaaaaa', model: 'sonnet' })])
  const iso = (a) => new Date(T0 + a * MIN).toISOString()
  const rows = [
    { session: 'aaaaaaaa', start: iso(0), group: 'none within 5m' },
    { session: 'aaaaaaaa', start: iso(12), group: 'same model+type' },
    { session: 'bbbbbbbb', start: iso(0), group: 'none within 5m' },
  ]
  assert.deepEqual(parity(g, rows), { rows: 3, matched: 1, differ: 1, missing: 1 })
})
test('stepExcess: 0.51 fires, 0.50 and less do not', () => {
  const make = (usd) => stepExcess(groupSpawns([
    sp({ a: 0, b: 10, model: 'sonnet', step: 'S99' }),
    sp({ a: 12, b: 20, step: 'S99', first_w: writes(usd + 0.05) }),
  ]), cost).S99
  assert.equal(TRIGGER4_LIMIT, 0.5)
  assert.equal(make(0.51).fired, true)
  assert.equal(make(0.5).fired, false)
  assert.equal(make(0.49).fired, false)
})
test('stepExcess: a model other than opus or sonnet adds no excess', () => {
  const r = stepExcess(groupSpawns([
    sp({ a: 0, b: 10, model: 'sonnet', step: 'S99' }),
    sp({ a: 12, b: 20, model: 'haiku', step: 'S99', first_in: 5e6 }),
  ]), cost)
  assert.equal(r.S99.excess, 0)
})
test('stepExcess: a spawn that no step claims is grouped but reported under no step', () => {
  const r = stepExcess(groupSpawns([sp({ a: 0, b: 1, step: '' })]), cost)
  assert.deepEqual(Object.keys(r), [])
})
