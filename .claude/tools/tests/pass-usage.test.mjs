import { test } from 'node:test'
import assert from 'node:assert/strict'
import { passUsage, shortModel, finalText, PRICES } from '../lib/pass-usage.mjs'

const BASE = Date.parse('2026-11-27T10:00:00Z')
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, `${a} vs ${b}`)
const iso = (i) => new Date(BASE + i * 10000).toISOString()

function entry(i, id, usage, extra = {}, model = 'claude-opus-5-5') {
  return JSON.stringify({
    type: 'assistant', uuid: 'u' + i, timestamp: iso(i),
    message: { id, model, content: [], usage },
    ...extra,
  })
}

const U1 = {
  input_tokens: 10, cache_read_input_tokens: 0, cache_creation_input_tokens: 1000, output_tokens: 50,
  cache_creation: { ephemeral_5m_input_tokens: 1000, ephemeral_1h_input_tokens: 0 },
}
const U2 = {
  input_tokens: 20, cache_read_input_tokens: 1010, cache_creation_input_tokens: 200, output_tokens: 30,
  cache_creation: { ephemeral_5m_input_tokens: 0, ephemeral_1h_input_tokens: 200 },
}
const T2 = {
  input_tokens: 10, cache_read_input_tokens: 40500, cache_creation_input_tokens: 800, output_tokens: 90,
  iterations: [
    { type: 'message', input_tokens: 5, cache_read_input_tokens: 20000, cache_creation_input_tokens: 500, output_tokens: 40 },
    { type: 'advisor_message', model: 'claude-opus-5-5', input_tokens: 3, cache_read_input_tokens: 0, cache_creation_input_tokens: 9000, output_tokens: 700 },
    { type: 'message', input_tokens: 5, cache_read_input_tokens: 20500, cache_creation_input_tokens: 300, output_tokens: 50 },
  ],
}

test('a file with no iterations sums the top-level usage by type', () => {
  const r = passUsage([entry(0, 'a', U1), entry(1, 'b', U2)].join('\n'))
  assert.equal(r.turns, 2)
  assert.equal(r.input, 30)
  assert.equal(r.cacheRead, 1010)
  assert.equal(r.cacheWrite, 1200)
  assert.equal(r.cacheWrite5m, 1000)
  assert.equal(r.cacheWrite1h, 200)
  assert.equal(r.output, 80)
  assert.equal(r.total, 2320)
  assert.equal(r.total, r.input + r.cacheWrite + r.cacheRead + r.output)
  near(r.usd, (30 * 4 + 1000 * 5 + 200 * 8 + 1010 * 0.2 + 80 * 20) / 1e6)
  assert.equal(r.advisor.passes, 0)
  assert.equal(r.unpriced, 0)
  assert.deepEqual(r.models, { 'claude-opus-5-5': 2 })
  assert.equal(r.first, BASE)
  assert.equal(r.last, BASE + 10000)
  assert.equal(r.wallS, 10)
})

test('an advisor turn adds only its advisor pass to the top-level figures', () => {
  const r = passUsage(entry(0, 'a', T2))
  assert.equal(r.turns, 1)
  assert.equal(r.input, 13)
  assert.equal(r.cacheRead, 40500)
  assert.equal(r.cacheWrite, 9800)
  assert.equal(r.output, 790)
  const { usd: advUsd, ...advTokens } = r.advisor
  assert.deepEqual(advTokens, { passes: 1, input: 3, cacheWrite: 9000, cacheRead: 0, output: 700, total: 9703 })
  near(advUsd, (3 * 4 + 9000 * 5 + 700 * 20) / 1e6)
  near(r.usd, (13 * 4 + 9800 * 5 + 40500 * 0.2 + 790 * 20) / 1e6)
})

test('two entries of one message id count once, the last usage wins', () => {
  const r = passUsage([entry(0, 'a', U1), entry(1, 'a', U2)].join('\n'))
  assert.equal(r.turns, 1)
  assert.equal(r.input, 20)
  assert.equal(r.output, 30)
})

test('an entry without a message id falls back to its uuid', () => {
  const l = JSON.stringify({ type: 'assistant', uuid: 'x', timestamp: iso(0), message: { model: 'claude-opus-5-5', usage: U1 } })
  const m = JSON.stringify({ type: 'assistant', uuid: 'y', timestamp: iso(1), message: { model: 'claude-opus-5-5', usage: U2 } })
  assert.equal(passUsage([l, m].join('\n')).turns, 2)
})

test('virtual and synthetic entries count nothing; a non-JSON line is skipped', () => {
  const text = [
    entry(0, 'a', U1),
    entry(1, 'v', U2, { isVirtual: true }),
    entry(2, 's', U2, {}, '<synthetic>'),
    'not json',
    '42',
  ].join('\n')
  const r = passUsage(text)
  assert.equal(r.turns, 1)
  assert.equal(r.input, 10)
})

test('an entry without usage is not a turn', () => {
  const l = JSON.stringify({ type: 'assistant', uuid: 'x', timestamp: iso(0), message: { id: 'a', model: 'claude-opus-5-5', content: [] } })
  assert.equal(passUsage(l).turns, 0)
})

test('a model not in PRICES is unpriced and adds nothing to usd', () => {
  const r = passUsage([entry(0, 'a', U1, {}, 'claude-unknown-9'), entry(1, 'b', U2)].join('\n'))
  assert.equal(PRICES['claude-unknown-9'], undefined)
  assert.equal(r.unpriced, 10 + 1000 + 50)
  near(r.usd, (20 * 4 + 200 * 8 + 1010 * 0.2 + 30 * 20) / 1e6)
  assert.equal(r.input, 30)
  assert.equal(r.turns, 2)
})

test('a window keeps only the turns inside it; wallS spans the in-window lines', () => {
  const text = [0, 1, 2, 3].map((i) => entry(i, 'm' + i, U1)).join('\n')
  const r = passUsage(text, { from: BASE + 10000, to: BASE + 20000 })
  assert.equal(r.turns, 2)
  assert.equal(r.input, 20)
  assert.equal(r.first, BASE + 10000)
  assert.equal(r.last, BASE + 20000)
  assert.equal(r.wallS, 10)
})

test('first and last read lines of any type; version is the first version field', () => {
  const user = JSON.stringify({ type: 'user', timestamp: iso(0), version: '2.9.9', message: { content: 'hi' } })
  const r = passUsage([user, entry(3, 'a', U1)].join('\n'))
  assert.equal(r.first, BASE)
  assert.equal(r.last, BASE + 30000)
  assert.equal(r.wallS, 30)
  assert.equal(r.version, '2.9.9')
  assert.equal(passUsage(entry(0, 'a', U1)).version, '')
})

test('a shared seen Set counts a repeated message id once across texts', () => {
  const a = [entry(0, 'a', U1), entry(1, 'b', U2)].join('\n')
  const b = [entry(2, 'b', U2), entry(3, 'c', U1)].join('\n')
  const free = passUsage(b)
  const seen = new Set()
  const first = passUsage(a, {}, seen)
  const second = passUsage(b, {}, seen)
  assert.equal(first.turns, 2)
  assert.equal(second.turns, free.turns - 1)
  assert.deepEqual([...seen].sort(), ['a', 'b', 'c'])
})

test('an out-of-window turn is not added to seen', () => {
  const seen = new Set()
  passUsage([entry(0, 'a', U1), entry(5, 'b', U1)].join('\n'), { to: BASE + 10000 }, seen)
  assert.deepEqual([...seen], ['a'])
})

test('bad input gives the zero result', () => {
  for (const bad of [null, '', 42, undefined, {}]) {
    const r = passUsage(bad)
    assert.equal(r.turns, 0)
    assert.equal(r.total, 0)
    assert.equal(r.usd, 0)
    assert.equal(r.unpriced, 0)
    assert.equal(r.first, null)
    assert.equal(r.last, null)
    assert.equal(r.wallS, 0)
    assert.equal(r.version, '')
    assert.deepEqual(r.models, {})
    assert.equal(r.advisor.passes, 0)
    assert.equal(r.advisor.usd, 0)
  }
})

test('shortModel drops the claude prefix and the version', () => {
  assert.equal(shortModel('claude-opus-5-5'), 'opus')
  assert.equal(shortModel('claude-sonnet-5-5'), 'sonnet')
  assert.equal(shortModel(null), '')
})

test('finalText returns the text of the last assistant entry that has any', () => {
  const a = (i, content, extra = {}) => JSON.stringify({
    type: 'assistant', uuid: 'u' + i, timestamp: iso(i), message: { id: 'm' + i, model: 'claude-opus-5-5', content }, ...extra,
  })
  const text = [
    a(0, [{ type: 'text', text: 'first' }]),
    a(1, [{ type: 'text', text: 'one' }, { type: 'tool_use', name: 'REPL' }, { type: 'text', text: 'two' }]),
    a(2, [{ type: 'tool_use', name: 'REPL' }]),
    a(3, [{ type: 'text', text: 'virtual' }], { isVirtual: true }),
  ].join('\n')
  assert.equal(finalText(text), 'one\ntwo')
  assert.equal(finalText(null), '')
  assert.equal(finalText('nothing'), '')
})
