import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseTranscript, rewrites, ownUsage, REWRITE_CAUSES } from '../lib/transcript-measures.mjs'

const BASE = Date.parse('2026-11-27T10:00:00Z')

const T1 = { input_tokens: 10, cache_read_input_tokens: 0, cache_creation_input_tokens: 20000, output_tokens: 50 }
const T2 = {
  input_tokens: 10, cache_read_input_tokens: 40500, cache_creation_input_tokens: 800, output_tokens: 90,
  iterations: [
    { type: 'message', input_tokens: 5, cache_read_input_tokens: 20000, cache_creation_input_tokens: 500, output_tokens: 40 },
    { type: 'advisor_message', model: 'claude-opus-5-5', input_tokens: 3, cache_read_input_tokens: 0, cache_creation_input_tokens: 9000, output_tokens: 700 },
    { type: 'message', input_tokens: 5, cache_read_input_tokens: 20500, cache_creation_input_tokens: 300, output_tokens: 50 },
  ],
}
const t3 = (read) => ({ input_tokens: 10, cache_read_input_tokens: read, cache_creation_input_tokens: 200, output_tokens: 30 })

function jsonl(usages) {
  return usages
    .map((usage, i) => JSON.stringify({
      type: 'assistant',
      uuid: 'u' + i,
      timestamp: new Date(BASE + i * 10000).toISOString(),
      message: { id: 'm' + i, model: 'claude-sonnet-5-5', content: [], usage },
    }))
    .join('\n')
}

const total = (r) => REWRITE_CAUSES.reduce((n, c) => n + r[c].events, 0)

test('an advisor turn followed by a normal turn flags no re-write', () => {
  const r = rewrites(parseTranscript(jsonl([T1, T2, t3(21100)])))
  for (const c of REWRITE_CAUSES) assert.deepEqual(r[c], { events: 0, tokens: 0 }, c)
  assert.equal(total(r), 0)
})

test('control: the same file with a real loss flags one prefix-changed event', () => {
  const r = rewrites(parseTranscript(jsonl([T1, T2, t3(15000)])))
  assert.deepEqual(r['prefix changed'], { events: 1, tokens: 200 })
  assert.equal(total(r), 1)
})

test('parseTranscript keeps the raw top-level usage', () => {
  const p = parseTranscript(jsonl([T1, T2, t3(21100)]))
  assert.equal(p.turns[1].usage.cache_read_input_tokens, 40500)
  assert.equal(p.turns[1].usage.iterations.length, 3)
})

test('ownUsage returns its input unchanged without a usable own pass', () => {
  const plain = { input_tokens: 1, cache_read_input_tokens: 2, cache_creation_input_tokens: 3 }
  assert.equal(ownUsage(plain), plain)
  const noMessage = { ...plain, iterations: [{ type: 'advisor_message', input_tokens: 1, cache_read_input_tokens: 1, cache_creation_input_tokens: 1 }] }
  assert.equal(ownUsage(noMessage), noMessage)
  const partial = { ...plain, iterations: [{ type: 'message', input_tokens: 1, cache_read_input_tokens: 1 }] }
  assert.equal(ownUsage(partial), partial)
  const notList = { ...plain, iterations: 'x' }
  assert.equal(ownUsage(notList), notList)
})

test('ownUsage takes the last own pass and is idempotent', () => {
  const o = ownUsage(T2)
  assert.equal(o.input_tokens, 5)
  assert.equal(o.cache_read_input_tokens, 20500)
  assert.equal(o.cache_creation_input_tokens, 300)
  assert.equal(o.output_tokens, 90)
  assert.deepEqual(ownUsage(o), o)
})
