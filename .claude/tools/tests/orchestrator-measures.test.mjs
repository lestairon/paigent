// Orchestrator measures: definitions of plan 2026-11-25-orchestrator-cost-and-review-gaps, Context 'Orchestrator measures' (S32).
// Fixture tests/fixtures/orchestrator/sess-o.jsonl. Window 2026-11-20. Every turn has input 10, so
// ctx = 10 + cacheRead + cacheWrite. "Chars" are what the entry adds; tokens = chars / 3.6.
//   turn   content                       ctx     wait-only  other
//   msg-1  REPL, code calls tools.Agent  40,000  no         thinking 100; result 15 chars (its toolUseResult is not counted)
//   msg-2  Poll                          41,000  yes        result 3,600 chars
//   -      task-notification t1                             7,200 chars; repeated (same task id) and enqueued: not counted
//   msg-3  text + advisor, 3 entries     50,000  no         advisor result 360 chars as JSON
//   msg-4  REPL, code runs spawn-wait    51,000  yes        result 15 chars
//   msg-5  text + Poll                   52,000  no         result 345 chars, as text parts
//   msg-6  blank text ('\n\n') + Poll      53,000  yes        result 345 chars
//   msg-7  thinking only                 54,000  yes        thinking 200
//   -      virtual Poll and its result                      not a turn; 700 chars not counted
//   -      owner string 360 chars, queued prompt 360 chars
//   msg-8  Bash, the same line twice     60,000  no         read 44,000, write 15,990: lost 10,000 after 120 s;
//                                                           its 500 char result is not counted
//   msg-9  Poll, on 2026-11-21           90,000  (outside the window; thinking 999)
// returns: 7200 / 3.6 = 2000. printed: 15 + 3600 + 15 + 345 + 345 = 4320 -> 1200. owner: 720 -> 200.
// own: the three non-blank-input JSONs, three '{}', msg-3's text, msg-5's text (19) and the 2 blank
//   chars = 720 -> 200. growth: 60,000 - 40,000 = 20,000.
// unattributed: 20000 - (2000 + 1200 + 100 + 200 + 200) = 16300.
// wait reads: 41000 + 51000 + 53000 + 54000 = 199000.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseSession, orchestratorMeasures } from '../lib/orchestrator-measures.mjs'

const text = readFileSync(new URL('./fixtures/orchestrator/sess-o.jsonl', import.meta.url), 'utf8')
const day = { from: '2026-11-20T00:00:00Z', to: '2026-11-20T23:59:59.999Z' }
const noRewrites = {
  compaction: { events: 0, tokens: 0 },
  'model switch': { events: 0, tokens: 0 },
  'gap>1h': { events: 0, tokens: 0 },
  'gap 5m-1h': { events: 0, tokens: 0 },
  'prefix changed': { events: 0, tokens: 0 },
}
const expected = {
  sessions: 1,
  turns: 8,
  waitOnly: 4,
  waitReads: 199000,
  returns: 1,
  returnTokens: 2000,
  printedTokens: 1200,
  advisor: { calls: 1, ctxMin: 50000, ctxMax: 50000, resultTokens: 100 },
  ownTokens: 200,
  ownerTokens: 200,
  thinking: 300,
  contextStart: 40000,
  contextClose: 60000,
  growth: 20000,
  unattributed: 16300,
  rewrites: { ...noRewrites, 'prefix changed': { events: 1, tokens: 10000 } },
}
const zero = {
  sessions: 0,
  turns: 0,
  waitOnly: 0,
  waitReads: 0,
  returns: 0,
  returnTokens: 0,
  printedTokens: 0,
  advisor: { calls: 0, ctxMin: null, ctxMax: null, resultTokens: 0 },
  ownTokens: 0,
  ownerTokens: 0,
  thinking: 0,
  contextStart: null,
  contextClose: null,
  growth: null,
  unattributed: null,
  rewrites: noRewrites,
}

const lines = (...entries) => entries.map((e) => JSON.stringify(e)).join('\n')
const turn = (id, minute, content) => ({
  type: 'assistant',
  uuid: 'u-' + id,
  timestamp: `2026-11-20T11:${minute}:00Z`,
  message: { id, model: 'm', usage: { input_tokens: 100 }, content },
})

test('the fixture gives every measure for its window', () => {
  assert.deepEqual(orchestratorMeasures([parseSession(text)], day), expected)
})

test('a compaction inside the window leaves growth and unattributed unknown', () => {
  const compact = lines({ type: 'system', subtype: 'compact_boundary', uuid: 'u-c', timestamp: '2026-11-20T10:04:45Z' })
  const m = orchestratorMeasures([parseSession(text + compact + '\n')], day)
  assert.equal(m.growth, null)
  assert.equal(m.unattributed, null)
  assert.equal(m.contextStart, 40000)
  assert.equal(m.contextClose, 60000)
  assert.equal(m.turns, 8)
})

test('a session passed twice counts its entries once', () => {
  const s = parseSession(text)
  assert.deepEqual(orchestratorMeasures([s, s], day), { ...expected, sessions: 2 })
  assert.deepEqual(orchestratorMeasures([s, parseSession(text)], day), { ...expected, sessions: 2 })
})

test('a resumed session adds only its new turns and their re-writes', () => {
  const later = lines({
    type: 'assistant',
    uuid: 'u-later',
    timestamp: '2026-11-20T10:08:00Z',
    message: {
      id: 'msg-later',
      model: 'claude-sonnet-5-5',
      usage: { input_tokens: 10, cache_read_input_tokens: 55000, cache_creation_input_tokens: 5990 },
      content: [],
    },
  })
  const m = orchestratorMeasures([parseSession(text), parseSession(text + later)], day)
  assert.equal(m.turns, 9)
  assert.equal(m.waitOnly, 5)
  assert.equal(m.contextClose, 61000)
  assert.deepEqual(m.rewrites['prefix changed'], { events: 2, tokens: 15000 })
})

test('spawn-wait beside an Agent call, and any server tool use, are not waits', () => {
  const s = parseSession(lines(
    turn('a', '00', [{ type: 'tool_use', id: 't-a', name: 'REPL', input: { code: 'tools.Agent(x); spawn-wait.mjs' } }]),
    turn('b', '01', [{ type: 'server_tool_use', id: 't-b', name: 'web_search', input: {} }]),
    turn('c', '02', [{ type: 'tool_use', id: 't-c', name: 'Read', input: {} }]),
  ))
  const m = orchestratorMeasures([s])
  assert.equal(m.turns, 3)
  assert.equal(m.waitOnly, 0)
  assert.equal(m.advisor.calls, 0)
})

test('notifications without a task id are each kept', () => {
  const note = (uuid) => ({
    type: 'attachment',
    uuid,
    timestamp: '2026-11-20T11:00:00Z',
    attachment: { type: 'queued_command', commandMode: 'task-notification', prompt: 'z'.repeat(36) },
  })
  const s = parseSession(lines(note('n-1'), note('n-2')))
  const m = orchestratorMeasures([s, s])
  assert.equal(m.returns, 2)
  assert.equal(m.returnTokens, 20)
})

test('empty and malformed input gives zeros and nulls', () => {
  for (const bad of [undefined, '', 'not json\n{', [], 'null\n5\n[]']) {
    assert.deepEqual(orchestratorMeasures([parseSession(bad)], day), zero)
  }
  for (const bad of [undefined, '', 'not json', [], [null, 5, {}]]) {
    assert.deepEqual(orchestratorMeasures(bad, day), zero)
    assert.deepEqual(orchestratorMeasures(bad), zero)
  }
  const odd = lines(
    { type: 'assistant', message: null },
    { type: 'assistant', uuid: 'x', message: { content: [null, 5, { type: 'tool_use' }] } },
    { type: 'user', message: { content: [null] } },
    { type: 'attachment' },
  )
  assert.equal(orchestratorMeasures([parseSession(odd)]).turns, 1)
})

test('the result carries no transcript text and no code', () => {
  const out = JSON.stringify(orchestratorMeasures([parseSession(text)], day))
  for (const secret of ['CANARY-7f3a', 'tools.Agent', 'spawn-wait', 'git status']) {
    assert.ok(text.includes(secret), secret + ' is in the fixture')
    assert.ok(!out.includes(secret), secret + ' is absent from the result')
  }
})
