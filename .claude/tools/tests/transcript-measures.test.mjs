// Fixture tests/fixtures/transcripts/sess-a/subagents/agent-impl1.jsonl (implementer), hand counts:
//   turn A  id m1, two entries (10:00:01 REPL, 10:00:02 Read); usage from the last entry:
//           input 10, cacheRead 0, cacheWrite 1000, output 50 (the first entry has output 5)
//   virtual 10:00:03 Read (isVirtual), 10:00:04 Grep (model <synthetic>): 2 inner calls, credited to A's REPL
//   turn B  id m2, 10:01:00, REPL, no virtual entry after it: input 20, cacheRead 1010, cacheWrite 200, output 30
//   turn C  id m3, 10:02:00, Poll: input 30, cacheRead 1230, cacheWrite 100, output 20
//   totals over A..C: input 60, cacheRead 2240, cacheWrite 1300, output 100
//   modelTurns 3; innerCalls 2; directCalls 1 (A's Read; REPL and Poll excluded); actions 3
//   scripts [inner 2, inner 0]: buckets 0:1, 1:0, 2-3:1, 4+:0
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseTranscript, turnMeasures, inWindow } from '../lib/transcript-measures.mjs'

const text = readFileSync(new URL('./fixtures/transcripts/sess-a/subagents/agent-impl1.jsonl', import.meta.url), 'utf8')
const p = parseTranscript(text)
const empty = (r) => {
  assert.deepEqual(r.turns, [])
  assert.deepEqual(r.virtual, [])
  assert.deepEqual(r.scripts, [])
  assert.deepEqual(r.compacts, [])
  assert.equal(r.firstUserText, '')
  assert.equal(r.version, '')
}

test('split message.id entries form one turn; tools accumulate, usage from the last entry', () => {
  assert.equal(p.turns.length, 3)
  const a = p.turns[0]
  assert.equal(a.id, 'm1')
  assert.deepEqual(a.tools, ['REPL', 'Read'])
  assert.equal(a.usage.output_tokens, 50)
  assert.equal(a.usage.cache_creation_input_tokens, 1000)
  assert.equal(a.ts, Date.parse('2026-11-20T10:00:02.000Z'))
  assert.equal(a.model, 'claude-opus-5-5')
  assert.deepEqual(p.turns.map((t) => t.id), ['m1', 'm2', 'm3'])
})

test('virtual entries (isVirtual or <synthetic>) are not turns', () => {
  assert.deepEqual(p.virtual.map((v) => v.tools), [['Read'], ['Grep']])
  assert.ok(!p.turns.some((t) => t.id === 'v1' || t.id === 'v2'))
})

test('scripts credit virtual entries to the latest REPL', () => {
  assert.deepEqual(p.scripts.map((s) => s.inner), [2, 0])
})

test('version, first user text and skipped lines', () => {
  assert.equal(p.version, '2.1.300')
  assert.ok(p.firstUserText.includes('.worktrees/S99-demo/'))
  assert.deepEqual(p.compacts, [])
})

test('turnMeasures counts turns, actions and script buckets', () => {
  assert.deepEqual(turnMeasures(p, {}), {
    modelTurns: 3, actions: 3, scripts: 2, innerCalls: 2, directCalls: 1,
    buckets: { '0': 1, '1': 0, '2-3': 1, '4+': 0 },
  })
})

test('a window that excludes turn C drops it from modelTurns only', () => {
  const m = turnMeasures(p, { from: '2026-11-20T09:00:00Z', to: Date.parse('2026-11-20T10:01:30Z') })
  assert.equal(m.modelTurns, 2)
  assert.equal(m.innerCalls, 2)
  assert.equal(m.directCalls, 1)
  assert.deepEqual(m.buckets, { '0': 1, '1': 0, '2-3': 1, '4+': 0 })
  const none = turnMeasures(p, { from: new Date('2026-11-21T00:00:00Z') })
  assert.equal(none.modelTurns, 0)
  assert.equal(none.actions, 0)
})

test('inWindow accepts missing, numeric, Date and ISO-string bounds', () => {
  const t = Date.parse('2026-11-20T10:00:00Z')
  assert.equal(inWindow(t, undefined, undefined), true)
  assert.equal(inWindow(t, '2026-11-20T09:00:00Z', new Date('2026-11-20T11:00:00Z')), true)
  assert.equal(inWindow(t, t + 1, null), false)
  assert.equal(inWindow(NaN, '2026-11-20T09:00:00Z'), false)
})

test('empty or bad input gives empty results without throwing', () => {
  for (const x of ['', 'not json', null, undefined, 42, {}]) empty(parseTranscript(x))
  for (const x of [null, undefined, {}, 'x', parseTranscript('')]) {
    assert.deepEqual(turnMeasures(x), {
      modelTurns: 0, actions: 0, scripts: 0, innerCalls: 0, directCalls: 0,
      buckets: { '0': 0, '1': 0, '2-3': 0, '4+': 0 },
    })
  }
})
