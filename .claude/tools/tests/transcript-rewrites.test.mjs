// Fixture tests/fixtures/transcripts/sess-a/subagents/agent-rev1.jsonl (reviewer). Every turn has input 10,
// so ctx = 10 + cacheRead + cacheWrite; lost = max(0, prev.ctx - cacheRead), counted when > 2000;
// tokens = min(lost, cacheWrite). Six turns fire one cause each; a seventh adds the pair that loses
// only 1,500 tokens.
//   T1 11:00:00 opus    read 0     write 20000  ctx 20010
//   T2 11:06:40 opus    read 5000  write 16000  ctx 21010  gap 400 s   lost 15010 -> gap 5m-1h,     tokens 15010
//   compact_boundary 11:08:20
//   T3 12:13:20 opus    read 2000  write 8000   ctx 10010  gap 4000 s  lost 19010 -> compaction,    tokens 8000
//      (the gap alone would be gap>1h; compaction wins)
//   T4 12:13:30 sonnet  read 0     write 12000  ctx 12010  gap 10 s    lost 10010 -> model switch,  tokens 10010
//   T5 13:20:10 sonnet  read 2010  write 15000  ctx 17020  gap 4000 s  lost 10000 -> gap>1h,        tokens 10000
//   T6 13:20:20 sonnet  read 7020  write 3000   ctx 10030  gap 10 s    lost 10000 -> prefix changed, tokens 3000
//   T7 13:20:30 sonnet  read 8530  write 2000   ctx 10540  gap 10 s    lost 1500  -> not counted
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseTranscript, rewrites } from '../lib/transcript-measures.mjs'

const text = readFileSync(new URL('./fixtures/transcripts/sess-a/subagents/agent-rev1.jsonl', import.meta.url), 'utf8')
const p = parseTranscript(text)
const zero = { events: 0, tokens: 0 }
const CAUSES = ['compaction', 'model switch', 'gap>1h', 'gap 5m-1h', 'prefix changed']

test('each cause fires once with min(lost, cacheWrite) tokens', () => {
  assert.equal(p.turns.length, 7)
  assert.deepEqual(rewrites(p), {
    compaction: { events: 1, tokens: 8000 },
    'model switch': { events: 1, tokens: 10010 },
    'gap>1h': { events: 1, tokens: 10000 },
    'gap 5m-1h': { events: 1, tokens: 15010 },
    'prefix changed': { events: 1, tokens: 3000 },
  })
})

test('a loss of 1,500 tokens is not a re-write', () => {
  // the window holds only T7, whose pair loses 1,500
  const r = rewrites(p, { from: '2026-11-20T13:20:25Z' })
  for (const c of CAUSES) assert.deepEqual(r[c], zero, c)
})

test('a pair counts when its later turn lies in the window', () => {
  const r = rewrites(p, { from: '2026-11-20T12:13:21Z' })
  assert.deepEqual(r['gap 5m-1h'], zero)
  assert.deepEqual(r.compaction, zero)
  assert.deepEqual(r['model switch'], { events: 1, tokens: 10010 })
  assert.deepEqual(r['gap>1h'], { events: 1, tokens: 10000 })
  assert.deepEqual(r['prefix changed'], { events: 1, tokens: 3000 })
})

test('one turn, or no input, gives all zeros', () => {
  const one = text.split('\n').slice(0, 2).join('\n')
  for (const x of [parseTranscript(one), parseTranscript(''), null, undefined, {}, { turns: 'x' }]) {
    const r = rewrites(x)
    assert.deepEqual(Object.keys(r), CAUSES)
    for (const c of CAUSES) assert.deepEqual(r[c], zero, c)
  }
})
