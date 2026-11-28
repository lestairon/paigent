// S49 Task 2: the fields unit-pane lines carry beside their text (spec §3.2, §6.4).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PLAIN, historyOf, ladderOf, paneRows, paneText, plainFacts, plainOf } from '../lib/unit-pane.mjs'

const rowOf = (rows, name) => rows.find((r) => r.row === name)
const zero = { critical: 0, important: 0, minor: 0, unrated: 0 }
const safe = (over) => ({ hard: 'pass', findings: zero, worldFiles: 0, pinned: 'none', ...over })
const factOf = (s, key) => plainFacts(s).find((f) => f.key === key)

test('PLAIN maps every rung, and plainOf keeps what it does not know', () => {
  const pairs = {
    briefed: 'brief written', committed: 'built', 'check passes': 'checks pass', 'review clean': 'reviewed, clean', merged: 'merged',
    planned: 'planned', built: 'built', 'branch review clean': 'branch reviewed, clean', proposed: 'proposed',
  }
  for (const [k, v] of Object.entries(pairs)) assert.equal(plainOf(k), v, k)
  assert.ok(Object.isFrozen(PLAIN))
  assert.equal(plainOf('not recorded'), 'not recorded')
  assert.equal(plainOf('wobbly'), 'wobbly')
  assert.equal(plainOf('toString'), 'toString')
  assert.equal(plainOf(null), 'not recorded')
})

test("plainFacts: the spec's cases", () => {
  const facts = plainFacts({ hard: 'pass', findings: { critical: 0, important: 1, minor: 2, unrated: 0 }, worldFiles: 0, pinned: 'none' })
  assert.deepEqual(facts.map((f) => f.key), ['hard', 'findings', 'world', 'pinned'])
  assert.deepEqual(facts.map((f) => f.plain), ['checks passed', '1 important and 2 minor findings', 'no world code touched', 'no pinned value changed'])
  assert.deepEqual(facts.map((f) => f.value), ['pass', { critical: 0, important: 1, minor: 2, unrated: 0 }, 0, 'none'])
  assert.equal(factOf(safe({ hard: 'not run' }), 'hard').plain, 'checks not run')
  assert.equal(factOf(safe({ hard: 'fail' }), 'hard').plain, 'checks failed')
  assert.equal(factOf(safe({ hard: 'not recorded' }), 'hard').plain, 'checks: not recorded')
})

test('plainFacts: findings never drop a count', () => {
  assert.equal(factOf(safe(), 'findings').plain, 'no findings')
  assert.equal(factOf(safe({ findings: { critical: 1, important: 0, minor: 0, unrated: 0 } }), 'findings').plain, '1 critical finding')
  assert.equal(factOf(safe({ findings: { critical: 1, important: 1, minor: 1, unrated: 2 } }), 'findings').plain, '1 critical, 1 important, 1 minor and 2 unrated findings')
  const unread = factOf(safe({ findings: { critical: 0, important: 0, minor: 1, unrated: 0 }, unread: true }), 'findings')
  assert.equal(unread.plain, '1 minor finding (not all read)')
  assert.equal(unread.unread, true)
  assert.equal(Object.hasOwn(factOf(safe(), 'findings'), 'unread'), false)
  const none = factOf(safe({ findings: null }), 'findings')
  assert.equal(none.plain, 'findings: not recorded')
  assert.equal(none.value, null)
})

test('plainFacts: world and pinned', () => {
  assert.equal(factOf(safe({ worldFiles: 1 }), 'world').plain, '1 world-code file touched')
  assert.equal(factOf(safe({ worldFiles: 3 }), 'world').plain, '3 world-code files touched')
  assert.equal(factOf(safe({ worldFiles: null }), 'world').plain, 'world code: not recorded')
  assert.equal(factOf(safe({ worldFiles: null }), 'world').value, null)
  assert.equal(factOf(safe({ pinned: 'settings.json autoMode count 8' }), 'pinned').plain, 'pinned: settings.json autoMode count 8')
  assert.equal(factOf(safe({ pinned: 'not recorded' }), 'pinned').plain, 'pinned: not recorded')
})

test('the ladder lines carry rung, plain and reached; texts unchanged', () => {
  const task = rowOf(paneRows({ id: 'S1/T1', kind: 'task', ladder: ladderOf({ kind: 'task', rung: 'review clean' }) }, { show: true }), 'ladder')
  assert.deepEqual(task.lines.map((l) => l.text), ['  briefed', '  committed', '  check passes', '▶ review clean', '  merged'])
  assert.deepEqual(task.lines.map((l) => l.rung), ['briefed', 'committed', 'check passes', 'review clean', 'merged'])
  assert.deepEqual(task.lines.map((l) => l.plain), ['brief written', 'built', 'checks pass', 'reviewed, clean', 'merged'])
  assert.deepEqual(task.lines.map((l) => l.reached), [false, false, false, true, false])
  for (const l of task.lines) assert.equal(Object.hasOwn(l, 'count'), false)

  const step = rowOf(paneRows({
    id: 'S1', kind: 'step',
    ladder: ladderOf({ kind: 'step', rung: 'merged', children: [{ kind: 'task', state: 'live', rung: 'merged' }, { kind: 'task', state: 'live', rung: 'review clean' }] }),
  }, { show: true }), 'ladder')
  const clean = step.lines.find((l) => l.rung === 'review clean')
  assert.deepEqual(clean.count, { n: 2, of: 2 })
  assert.equal(clean.reached, true)
  const own = step.lines.find((l) => l.text === 'own: merged')
  assert.equal(own.own, true)
  assert.equal(own.rung, 'merged')
  assert.equal(own.plain, 'merged')

  const unknown = rowOf(paneRows({
    id: 'S2', kind: 'step',
    ladder: ladderOf({ kind: 'step', rung: 'planned', children: [{ kind: 'task', state: 'live', rung: null }] }),
  }, { show: true }), 'ladder')
  const cur = unknown.lines.find((l) => l.text === 'current rung: not recorded')
  assert.ok(cur)
  for (const k of ['rung', 'plain', 'reached', 'own', 'count']) assert.equal(Object.hasOwn(cur, k), false, k)
  const nr = unknown.lines.find((l) => / not recorded$/.test(l.text) && /^\d/.test(l.text))
  if (nr) for (const k of ['rung', 'plain', 'reached', 'own', 'count']) assert.equal(Object.hasOwn(nr, k), false, k)

  const part = rowOf(paneRows({ id: 'P1', kind: 'part', ladder: ladderOf({ kind: 'part' }) }, { show: true }), 'ladder')
  assert.equal(part.lines[0].text, '▶ proposed')
  assert.equal(part.lines[0].rung, 'proposed')
  assert.equal(part.lines[0].plain, 'proposed')
  assert.equal(part.lines[0].reached, true)
})

test('the why line carries its sentence only when recorded', () => {
  const name = rowOf(paneRows({ id: 'S1', kind: 'step', title: 'T', why: 'Do the thing.' }), 'name')
  assert.equal(name.lines[1].sentence, 'Do the thing.')
  assert.equal(name.lines[1].text, 'why: Do the thing.')
  assert.equal(Object.hasOwn(name.lines[0], 'sentence'), false)
  const none = rowOf(paneRows({ id: 'S1', kind: 'step', title: 'T', why: null }), 'name')
  assert.deepEqual(none.lines[1], { text: 'why: not recorded', muted: false, link: null, files: null })
  assert.equal(Object.hasOwn(none.lines[0], 'sentence'), false)
})

test('History lines carry their unit only when the text leads with a task token', () => {
  const history = historyOf({
    ledgerHistory: [
      { date: '2026-11-25', time: '09:00', text: 'T3 fix round: x' },
      { date: '2026-11-25', time: '08:00', text: 'T12 owner stop: y' },
      { date: '2026-11-25', time: '07:00', text: 'branch fix wave 1: z (T3)' },
      { date: '2026-11-25', time: '06:00', text: 'T3x not a token' },
    ],
    attempts: [{ task: 4, try: 1, kind: 'first', why: 'w' }],
  })
  const lines = rowOf(paneRows({ id: 'S1', history }), 'history').lines
  assert.equal(lines.length, 5)
  assert.deepEqual(lines.map((l) => (Object.hasOwn(l, 'unit') ? l.unit : null)), ['T3', 'T12', null, null, 'T4'])
  assert.match(lines[4].text, /^undated T4 try 1/)
})

test('the safe line carries facts; text unchanged', () => {
  const s = { hard: 'pass', findings: { critical: 0, important: 1, minor: 1, unrated: 0 }, worldFiles: 0, pinned: 'none' }
  const line = rowOf(paneRows({ id: 'S1/T1', kind: 'task', safe: s }), 'safe').lines[0]
  assert.equal(line.text, 'hard: pass · findings: 0 critical, 1 important, 1 minor · world code: none · pinned: none')
  assert.equal(line.facts.length, 4)
  assert.deepEqual(line.facts, plainFacts(s))
})

// A guard: it passes before the work and must stay green after it.
test('links and the hidden notice take no field', () => {
  const links = rowOf(paneRows({ id: 'X', links: ['a.md'] }), 'links')
  assert.deepEqual(links.lines[0], { text: 'a.md', muted: false, link: { root: 'main', path: 'a.md' }, files: null })
  const notice = rowOf(paneRows({ id: 'S1', kind: 'step' }, { show: false }), 'summary').lines[0]
  assert.deepEqual(Object.keys(notice).sort(), ['files', 'link', 'muted', 'text'])
})

test('paneText ignores the added fields', () => {
  const rows = paneRows({
    id: 'S1', kind: 'step', key: 'k', title: 'A step', why: 'Do the thing.',
    ladder: ladderOf({ kind: 'step', rung: 'merged', children: [{ kind: 'task', state: 'live', rung: 'merged' }, { kind: 'task', state: 'live', rung: 'review clean' }] }),
    safe: { hard: 'pass', findings: { critical: 0, important: 1, minor: 2, unrated: 0 }, worldFiles: 0, pinned: 'none' },
    history: historyOf({
      ledgerHistory: [{ date: '2026-11-25', time: '09:00', text: 'T3 fix round: x' }],
      attempts: [{ task: 4, try: 1, kind: 'first', why: 'w' }],
    }),
  }, { show: true })
  const lines = rows.flatMap((r) => r.lines)
  assert.ok(lines.some((l) => Object.hasOwn(l, 'sentence')))
  assert.ok(lines.some((l) => Object.hasOwn(l, 'own')))
  assert.ok(lines.some((l) => Object.hasOwn(l, 'facts')))
  assert.ok(lines.some((l) => Object.hasOwn(l, 'unit')))
  const bare = rows.map((r) => ({ ...r, lines: r.lines.map(({ text, muted, link, files }) => ({ text, muted, link, files })) }))
  assert.equal(paneText(rows), paneText(bare))
})
