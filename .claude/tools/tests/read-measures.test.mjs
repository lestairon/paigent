import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { readMeasures } from '../lib/read-measures.mjs'

const text = readFileSync(fileURLToPath(new URL('./fixtures/reads/reads.jsonl', import.meta.url)), 'utf8')
const from = Date.parse('2026-11-20T00:00:00.000Z')
const to = Date.parse('2026-11-20T23:59:59.999Z')

test('totals for the 2026-11-20 window', () => {
  assert.deepEqual(readMeasures(text, { from, to, sessions: null }), {
    reads: 6,
    tokens: 3810,
    byType: {
      implementer: { reads: 2, tokens: 1500 },
      reviewer: { reads: 2, tokens: 210 },
      main: { reads: 2, tokens: 2100 },
    },
    toolCode: { reads: 2, tokens: 1500 },
    snippets: { reads: 1, tokens: 100 },
    partial: 1,
  })
})

test('session filter keeps only s1', () => {
  assert.deepEqual(readMeasures(text, { from, to, sessions: ['s1'] }), {
    reads: 4,
    tokens: 1710,
    byType: {
      implementer: { reads: 2, tokens: 1500 },
      reviewer: { reads: 2, tokens: 210 },
    },
    toolCode: { reads: 2, tokens: 1500 },
    snippets: { reads: 0, tokens: 0 },
    partial: 1,
  })
})

test('the 2026-11-22 row is outside the window and counted in its own', () => {
  const d = (s) => Date.parse(s)
  const r = readMeasures(text, { from: d('2026-11-22T00:00:00.000Z'), to: d('2026-11-22T23:59:59.999Z'), sessions: null })
  assert.equal(r.reads, 1)
  assert.equal(r.tokens, 27778)
  assert.deepEqual(r.toolCode, { reads: 1, tokens: 27778 })
})

test('null for an empty text and for a window with no rows', () => {
  assert.equal(readMeasures('', { from, to, sessions: null }), null)
  const d = Date.parse('2026-12-01T00:00:00.000Z')
  assert.equal(readMeasures(text, { from: d, to: d + 1000, sessions: null }), null)
  assert.equal(readMeasures(text, { from, to, sessions: ['nobody'] }), null)
})

test('never throws on junk', () => {
  for (const t of [undefined, 42, '{']) assert.equal(readMeasures(t, { from, to, sessions: null }), null)
  assert.deepEqual(readMeasures(text), readMeasures(text, {}))
})
