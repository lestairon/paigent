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
import { parseSession, stepStart, orchestratorMeasures } from '../lib/orchestrator-measures.mjs'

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
const over = (...sessions) => sessions.map((session) => ({ session, window: day }))
const open = (...sessions) => sessions.map((session) => ({ session }))
const turn = (id, minute, content) => ({
  type: 'assistant',
  uuid: 'u-' + id,
  timestamp: `2026-11-20T11:${minute}:00Z`,
  message: { id, model: 'm', usage: { input_tokens: 100 }, content },
})

test('the fixture gives every measure for its window', () => {
  assert.deepEqual(orchestratorMeasures(over(parseSession(text))), expected)
})

test('a compaction inside the window leaves growth and unattributed unknown', () => {
  const compact = lines({ type: 'system', subtype: 'compact_boundary', uuid: 'u-c', timestamp: '2026-11-20T10:04:45Z' })
  const m = orchestratorMeasures(over(parseSession(text + compact + '\n')))
  assert.equal(m.growth, null)
  assert.equal(m.unattributed, null)
  assert.equal(m.contextStart, 40000)
  assert.equal(m.contextClose, 60000)
  assert.equal(m.turns, 8)
})

test('a session passed twice counts its entries once', () => {
  const s = parseSession(text)
  assert.deepEqual(orchestratorMeasures(over(s, s)), expected)
  assert.deepEqual(orchestratorMeasures(over(s, parseSession(text))), expected)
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
  const m = orchestratorMeasures(over(parseSession(text), parseSession(text + later)))
  assert.equal(m.sessions, 2)
  assert.equal(m.turns, 9)
  assert.equal(m.growth, 21000)
  assert.equal(m.unattributed, 17300)
  assert.equal(m.waitOnly, 5)
  assert.equal(m.contextClose, 61000)
  assert.deepEqual(m.rewrites['prefix changed'], { events: 2, tokens: 15000 })
})

// One assistant entry on 2026-11-20 at hh:mm with its cache read and write (input 0).
const at = (id, time, read, write = 0, content = []) => ({
  type: 'assistant',
  uuid: 'u-' + id,
  timestamp: `2026-11-20T${time}:00Z`,
  message: { id, model: 'm', usage: { cache_read_input_tokens: read, cache_creation_input_tokens: write }, content },
})
const between = (from, to) => ({ from: `2026-11-20T${from}:00Z`, to: `2026-11-20T${to}:00Z` })
const big = 'z'.repeat(360000) // 100,000 tokens

// Two disjoint sessions. Each has one turn inside the other's window only, which neither counts.
//   A, window 08:00-10:00: growth 200,000 - 40,000 = 160,000; return 100,000; unattributed 60,000.
//   B, window 12:00-14:00: growth 150,000 - 30,000 = 120,000; owner 100,000; unattributed 20,000.
const sessionA = parseSession(lines(
  at('a-1', '08:10', 40000),
  {
    type: 'attachment',
    uuid: 'u-a-note',
    timestamp: '2026-11-20T08:20:00Z',
    attachment: { type: 'queued_command', commandMode: 'task-notification', prompt: big },
  },
  at('a-2', '08:50', 200000),
  at('a-out', '13:00', 900000),
))
const bLines = [
  at('b-out', '09:00', 5000),
  at('b-1', '12:10', 30000),
  { type: 'user', uuid: 'u-b-owner', timestamp: '2026-11-20T12:20:00Z', message: { content: big } },
  at('b-2', '12:50', 150000),
]
const sessionB = parseSession(lines(...bLines))
const entryA = { session: sessionA, window: between('08:00', '10:00') }
const entryB = { session: sessionB, window: between('12:00', '14:00') }
const grown = (m) => [m.sessions, m.turns, m.contextStart, m.contextClose, m.growth, m.unattributed]

test('several sessions sum their own growth and unattributed, each in its own window', () => {
  assert.deepEqual(grown(orchestratorMeasures([entryA])), [1, 2, 40000, 200000, 160000, 60000])
  assert.deepEqual(grown(orchestratorMeasures([entryB])), [1, 2, 30000, 150000, 120000, 20000])
  for (const entries of [[entryA, entryB], [entryB, entryA]]) {
    const m = orchestratorMeasures(entries)
    assert.deepEqual(grown(m), [2, 4, 40000, 150000, 280000, 80000])
    assert.equal(m.returnTokens, 100000)
    assert.equal(m.ownerTokens, 100000)
  }
})

test('only a counted session\'s compaction in its own window leaves growth unknown', () => {
  const boundary = (time) => ({ type: 'system', subtype: 'compact_boundary', uuid: 'u-c', timestamp: `2026-11-20T${time}:00Z` })
  const compacted = (time) => parseSession(lines(...bLines, boundary(time)))
  const inside = orchestratorMeasures([entryA, { ...entryB, session: compacted('12:30') }])
  assert.deepEqual(grown(inside), [2, 4, 40000, 150000, null, null])
  const outside = orchestratorMeasures([entryA, { ...entryB, session: compacted('09:30') }])
  assert.equal(outside.growth, 280000)
  const repeat = { session: parseSession(lines(...bLines, boundary('15:00'))), window: between('12:00', '16:00') }
  assert.equal(orchestratorMeasures([entryA, entryB, repeat]).growth, 280000)
})

// The 08:00-10:00 window sorts first and counts b-out, so entryB's growth starts there.
test('a turn an earlier entry left outside its window counts for a later one', () => {
  const early = { session: sessionB, window: between('08:00', '10:00') }
  for (const entries of [[entryB, early], [early, entryB]]) {
    assert.deepEqual(grown(orchestratorMeasures(entries)), [2, 3, 5000, 150000, 145000, 45000])
  }
})

// A is a1 40,000 and a2 41,000. B repeats them, adds a 100,000-token owner message, then b1 141,000
// and b2 142,000. A: growth 1,000, all unattributed. B, from a2: growth 101,000, unattributed 1,000.
test('a resumed chain grows from the counted predecessor, in either order', () => {
  const first = [at('r-a1', '10:00', 40000), at('r-a2', '10:01', 41000)]
  const resumed = [
    ...first,
    { type: 'user', uuid: 'u-r-owner', timestamp: '2026-11-20T10:02:00Z', message: { content: big } },
    at('r-b1', '10:03', 141000),
    at('r-b2', '10:04', 142000),
  ]
  const [a, b] = over(parseSession(lines(...first)), parseSession(lines(...resumed)))
  const forward = orchestratorMeasures([a, b])
  assert.deepEqual(grown(forward), [2, 4, 40000, 142000, 102000, 2000])
  assert.deepEqual(orchestratorMeasures([b, a]), forward)
})

test('adjoining windows over one session grow from its start to its close', () => {
  const session = parseSession(lines(at('w-1', '10:00', 40000), at('w-2', '11:00', 60000)))
  const head = { session, window: between('09:00', '10:30') }
  const tail = { session, window: between('10:30', '12:00') }
  for (const entries of [[head, tail], [tail, head]]) {
    assert.deepEqual(grown(orchestratorMeasures(entries)), [2, 2, 40000, 60000, 20000, 20000])
  }
})

test('a counted session with no new turn with usage leaves growth and unattributed unknown', () => {
  const bare = (id, time) => ({
    type: 'assistant',
    uuid: 'u-' + id,
    timestamp: `2026-11-20T${time}:00Z`,
    message: { id, model: 'm', content: [] },
  })
  const alone = { session: parseSession(lines(bare('n-1', '15:00'))), window: day }
  // The same after a counted predecessor: A's turns, then one turn without usage.
  const first = at('p-1', '15:10', 1000)
  const earlier = { session: parseSession(lines(first)), window: day }
  const later = { session: parseSession(lines(first, bare('p-2', '15:20'))), window: day }
  for (const entries of [[entryA, alone], [alone, entryA], [earlier, later], [later, earlier]]) {
    const m = orchestratorMeasures(entries)
    assert.deepEqual([m.sessions, m.growth, m.unattributed], [2, null, null])
  }
})

test('a first in-window turn is compared with its predecessor outside the window', () => {
  const run = (code) => [{ type: 'tool_use', id: 't-run', name: 'REPL', input: { code } }]
  const session = parseSession(lines(
    at('c-0', '09:00', 100000),
    at('c-1', '09:10', 20000, 85000, run('git worktree add .worktrees/S99-demo')),
    at('c-2', '09:11', 105000, 1000),
  ))
  const window = { from: stepStart(session, '.worktrees/S99-demo'), to: day.to }
  assert.equal(window.from, Date.parse('2026-11-20T09:10:00Z'))
  const m = orchestratorMeasures([{ session, window }])
  assert.deepEqual(m.rewrites, { ...noRewrites, 'gap 5m-1h': { events: 1, tokens: 80000 } })
  assert.deepEqual(grown(m).slice(0, 5), [1, 2, 105000, 106000, 1000])
})

test('a step starts at the first turn whose own REPL code contains the match', () => {
  const use = (name, input) => [{ type: 'tool_use', id: 't-' + name, name, input }]
  const session = parseSession(lines(
    turn('s-bash', '00', use('Bash', { command: 'S99-demo', code: 'S99-demo' })),
    turn('s-text', '01', [{ type: 'text', text: 'S99-demo' }]),
    { ...turn('s-virtual', '02', use('REPL', { code: 'S99-demo' })), isVirtual: true },
    turn('s-first', '03', use('REPL', { code: 'run("S99-demo")' })),
    turn('s-later', '04', use('REPL', { code: 'run("S99-demo")' })),
  ))
  assert.equal(stepStart(session, 'S99-demo'), Date.parse('2026-11-20T11:03:00Z'))
  assert.equal(stepStart({ turns: [...session.turns].reverse() }, 'S99-demo'), Date.parse('2026-11-20T11:03:00Z'))
  for (const match of ['S98-other', '', undefined, null, 5]) assert.equal(stepStart(session, match), null)
  for (const bad of [undefined, null, 5, {}, { turns: [null, { tools: [null] }, { tools: 'x' }] }]) {
    assert.equal(stepStart(bad, 'S99-demo'), null)
  }
})

test('spawn-wait beside an Agent call, and any server tool use, are not waits', () => {
  const s = parseSession(lines(
    turn('a', '00', [{ type: 'tool_use', id: 't-a', name: 'REPL', input: { code: 'tools.Agent(x); spawn-wait.mjs' } }]),
    turn('b', '01', [{ type: 'server_tool_use', id: 't-b', name: 'web_search', input: {} }]),
    turn('c', '02', [{ type: 'tool_use', id: 't-c', name: 'Read', input: {} }]),
  ))
  const m = orchestratorMeasures(open(s))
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
  const m = orchestratorMeasures(open(s, s))
  assert.equal(m.returns, 2)
  assert.equal(m.returnTokens, 20)
})

test('empty and malformed input gives zeros and nulls', () => {
  for (const bad of [undefined, '', 'not json\n{', [], 'null\n5\n[]']) {
    assert.deepEqual(orchestratorMeasures(over(parseSession(bad))), zero)
  }
  const junk = [[{}], [{ session: null }], [{ window: day }], [{ session: 5, window: 'x' }]]
  for (const bad of [undefined, '', 'not json', [], [null, 5, {}], ...junk]) {
    assert.deepEqual(orchestratorMeasures(bad), zero)
  }
  const odd = lines(
    { type: 'assistant', message: null },
    { type: 'assistant', uuid: 'x', message: { content: [null, 5, { type: 'tool_use' }] } },
    { type: 'user', message: { content: [null] } },
    { type: 'attachment' },
  )
  assert.equal(orchestratorMeasures(open(parseSession(odd))).turns, 1)
})

test('the result carries no transcript text and no code', () => {
  const out = JSON.stringify(orchestratorMeasures(over(parseSession(text))))
  for (const secret of ['CANARY-7f3a', 'tools.Agent', 'spawn-wait', 'git status']) {
    assert.ok(text.includes(secret), secret + ' is in the fixture')
    assert.ok(!out.includes(secret), secret + ' is absent from the result')
  }
})

// A turn with an advisor call, as recorded in S25: usage.iterations holds the turn's own passes
// (type 'message') and the advisor's pass (type 'advisor_message'), and the top-level input
// figures sum the own passes: read 1,000 + 109,000 = 110,000, write 500 + 1,000 = 1,500.
const passes = (...list) => list.map(([type, read, write]) => ({
  type,
  input_tokens: 2,
  cache_read_input_tokens: read,
  cache_creation_input_tokens: write,
  ...(type === 'advisor_message' ? { model: 'claude-opus-5-5' } : {}),
}))
const advised = (id, time, iterations) => ({
  type: 'assistant',
  uuid: 'u-' + id,
  timestamp: `2026-11-20T${time}:00Z`,
  message: {
    id,
    model: 'm',
    usage: { input_tokens: 4, cache_read_input_tokens: 110000, cache_creation_input_tokens: 1500, iterations },
    content: [{ type: 'text', text: 'CANARY-7f3a' }, { type: 'server_tool_use', id: 's-' + id, name: 'advisor', input: {} }],
  },
})

test('a turn with iterations takes its context from its last own pass, for ctx and re-writes', () => {
  const three = passes(['message', 1000, 500], ['advisor_message', 0, 0], ['message', 109000, 1000])
  const raw = lines(at('p-0', '09:00', 100000), advised('p-1', '09:01', three), at('p-2', '09:02', 110002, 1000))
  const m = orchestratorMeasures(over(parseSession(raw)))
  assert.deepEqual([m.advisor.calls, m.advisor.ctxMin, m.advisor.ctxMax], [1, 110002, 110002])
  assert.deepEqual(m.rewrites, noRewrites)
  assert.deepEqual([m.contextStart, m.contextClose, m.growth], [100000, 111002, 11002])
  assert.ok(raw.includes('CANARY-7f3a'))
  assert.ok(!JSON.stringify(m).includes('CANARY-7f3a'), 'the canary is absent from the result')
  // The same turn read from its top level only (no iterations), where two passes of 110,000 each
  // sum to a read of 220,000: the next turn's read of 110,002 falls 111,502 short, a re-write.
  const summed = { ...advised('p-1', '09:01', []) }
  summed.message = { ...summed.message, usage: { ...summed.message.usage, cache_read_input_tokens: 220000 } }
  const top = orchestratorMeasures(over(parseSession(lines(at('p-0', '09:00', 100000), summed, at('p-2', '09:02', 110002, 1000)))))
  assert.deepEqual([top.advisor.ctxMax, top.rewrites['prefix changed'].events], [221504, 1])
})

test('the last own pass with all three figures is used; with none, the top level', () => {
  const ctxOf = (iterations) => parseSession(lines(advised('q', '09:00', iterations))).turns[0].ctx
  const lastAdvisor = passes(['message', 1000, 500], ['advisor_message', 90000, 0])
  assert.equal(ctxOf(lastAdvisor), 1502)
  const lastIncomplete = [...passes(['message', 1000, 500]), { type: 'message', input_tokens: 2, cache_read_input_tokens: 9 }]
  assert.equal(ctxOf(lastIncomplete), 1502)
  const textFigure = [{ type: 'message', input_tokens: 2, cache_read_input_tokens: '9', cache_creation_input_tokens: 1 }]
  for (const none of [[], passes(['advisor_message', 5, 5]), textFigure, [null, 5, 'x'], 'x', { type: 'message' }, null]) {
    assert.equal(ctxOf(none), 111504)
  }
})
