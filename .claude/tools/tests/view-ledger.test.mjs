import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ledgerCandidates, readLedger } from '../../core/lib/view-ledger.mjs'

const S16 = [
  '## Pre-flight scan (2026-11-23, controller)',
  '| Pair / task | Produces -> consumes | Finding |',
  '|---|---|---|',
  '| T1 -> T3 | profile bench/runs/2026-11-k3-shock-s2 -> smoke run | consistent (stop 6,060, storm 3,660+600) |',
  '| T1 self | control profile conditional on OPEN (a) | Ruling: ... |',
  '',
  '## Cost table',
  '| step | agent | model | tokens | duration |',
  '|---|---|---|---|---|',
  '| plan | planner | opus | 117,726 | 773 s (resumed once) |',
  '- Task 1 dispatched: implementer opus (agent a3650b7b), BASE dd4e66f',
  '| T1 | implementer | opus | 68,022 | 946 s |',
  '| T1 | reviewer | opus | 45,384 | 101 s |',
  '- Task 1: complete (commits dd4e66f..27fa97d, review clean; minors: ...)',
  '| T2 | implementer | opus | 101,447 | 929 s |',
  '| T2 | reviewer | opus | 63,632 | 884 s |',
  '- Task 2: complete (commits 27fa97d..0fd7b32, review clean; ...)',
  '| branch | reviewer | opus | 90,367 | 216 s |',
  '| fix wave | implementer | sonnet | 29,224 | 22 s |',
].join('\n')

test('S16 excerpt', () => {
  const r = readLedger(S16)
  assert.deepEqual([...r.done].sort(), [1, 2])
  assert.deepEqual(r.cost.get(1), { tokens: 113406, seconds: 1047 })
  assert.deepEqual(r.cost.get(2), { tokens: 165079, seconds: 1813 })
  assert.equal(r.cost.has(3), false)
  assert.equal(r.cost.size, 2)
})

test('S15 inline cost is unknown', () => {
  const r = readLedger('Task 1: complete (commits 985d1c1..fdc152c, review clean) | impl opus 98k 1917s | rev opus 69k 858s')
  assert.ok(r.done.has(1))
  assert.equal(r.cost.has(1), false)
})

test('S5 lines', () => {
  const r = readLedger('Task 1+2: DONE_WITH_CONCERNS — b2d6b7a\nTask 1+2 review: Approved\nTask 1: complete\nTask 2: complete')
  assert.deepEqual([...r.done].sort(), [1, 2])
  assert.equal(readLedger('Task 1+2: DONE_WITH_CONCERNS').done.size, 0)
})

test('spike lines', () => {
  const r = readLedger('| T1 ids ↔ T3 ledger ↔ T5 state_hash | Account | DEFECT |\nTask 5: complete (commits b8908bc..bacd609)\nTask 6a: complete (x) — 6b pending')
  assert.deepEqual([...r.done], [5])
  assert.equal(r.cost.size, 0)
})

test('unreadable cell makes the task unknown; star bullet', () => {
  const head = '| step | agent | model | tokens | duration |\n|---|---|---|---|---|\n'
  const r = readLedger(head + '| T3 | implementer | opus | ? | 10 s |\n| T3 | reviewer | opus | 5 | 10 s |\n* Task 4: complete')
  assert.equal(r.cost.get(3), null)
  assert.ok(r.done.has(4))
  const r2 = readLedger(head + '| T3 | reviewer | opus | 5 | 10 s |\n| T3 | implementer | opus | ? | 10 s |')
  assert.equal(r2.cost.get(3), null)
})

test('cost table ends at the next heading; second table is read', () => {
  const head = '| step | agent | model | tokens | duration |\n|---|---|---|---|---|\n'
  const r = readLedger(head + '| T1 | a | m | 1 | 2 s |\n## Notes\n| T9 | a | m | 1 | 2 s |\n' + head + '| T1 | a | m | 3 | 4 s |')
  assert.equal(r.cost.has(9), false)
  assert.deepEqual(r.cost.get(1), { tokens: 4, seconds: 6 })
})

test('short T row makes the task unknown; suffixed duration reads seconds', () => {
  const head = '| step | agent | model | tokens | duration |\n|---|---|---|---|---|\n'
  assert.equal(readLedger(head + '| T1 | a | m | 1 | 2 s |\n| T1 | a | m |').cost.get(1), null)
  assert.deepEqual(readLedger(head + '| T2 | a | m | 7 | 773 s (resumed once) |').cost.get(2), { tokens: 7, seconds: 773 })
})

test('empty text', () => {
  const r = readLedger('')
  assert.equal(r.done.size, 0)
  assert.equal(r.cost.size, 0)
})

const P = 'docs/superpowers/plans/2026-11-02-v0-store-server-console.md'
test('ledgerCandidates: basename dir first, then plan-path matches', () => {
  const dirs = [
    { name: 'v0-d', planPath: null, hasProgress: false },
    { name: 'v0-c', planPath: P, hasProgress: true },
    { name: '2026-11-02-v0-store-server-console', planPath: P, hasProgress: false },
  ]
  assert.deepEqual(ledgerCandidates(P, dirs), { candidates: ['2026-11-02-v0-store-server-console', 'v0-c'], progress: 'v0-c' })
})

test('ledgerCandidates: absolute plan-path; none', () => {
  const dirs = [{ name: 'k3', planPath: '/home/x/.worktrees/S16/docs/superpowers/plans/2026-11-23-k3-shock-rerun.md', hasProgress: true }]
  assert.deepEqual(ledgerCandidates('docs/superpowers/plans/2026-11-23-k3-shock-rerun.md', dirs), { candidates: ['k3'], progress: 'k3' })
  assert.deepEqual(ledgerCandidates('docs/superpowers/plans/none.md', dirs), { candidates: [], progress: null })
})


const COST = "| step | agent | model | tokens | duration |\n|---|---|---|---|---|\n"

test('cost: every T<n> row counts for task n (S31 T7, six passes)', () => {
  const rows = [
    '| T7 | implementer | opus | 184551 | 816s |',
    '| T7 review | reviewer | opus | 89012 | 441s |',
    '| T7 fix | implementer | sonnet | 85672 | 166s |',
    '| T7 re-review | reviewer | sonnet | 100917 | 392s |',
    '| T7 fix 2 (report only) | implementer | sonnet | 59658 | 79s |',
    '| T7 re-review 2 | reviewer | sonnet | 47869 | 106s |',
  ]
  const r = readLedger(COST + rows.join('\n'))
  assert.deepEqual(r.cost.get(7), { tokens: 567679, seconds: 2000 })
  assert.equal(r.unreadable.cost, 0)
})

test('cost: a dash row is skipped and counted, never making the task unknown', () => {
  const r = readLedger(COST + '| T1 | a | m | 10 | 1 s |\n| T1 fix (cut off) | a | m | — | — |\n| T1 fix | a | m | 5 | 2 s |\n')
  assert.deepEqual(r.cost.get(1), { tokens: 15, seconds: 3 })
  assert.equal(r.unreadable.cost, 1)
  const only = readLedger(COST + '| T8 (stopped) | a | m | – | - |\n')
  assert.equal(only.cost.has(8), false)
  assert.equal(only.unreadable.cost, 1)
})

test('cost: an unreadable row makes the task unknown; later rows of it are counted', () => {
  const one = readLedger(COST + '| T2 review | a | m | ? | 1 s |\n')
  assert.equal(one.cost.get(2), null)
  assert.equal(one.unreadable.cost, 1)
  const two = readLedger(COST + '| T2 review | a | m | ? | 1 s |\n| T2 fix | a | m | 5 | 1 s |\n')
  assert.equal(two.cost.get(2), null)
  assert.equal(two.unreadable.cost, 2)
})

test('cost: other step cells are not counted', () => {
  const rows = ['| T7,T9 | a | m | 1 | 1 s |', '| Task 1 review | a | m | 1 | 1 s |', '| task 1 | a | m | 1 | 1 s |', '| T1x | a | m | 1 | 1 s |']
  const r = readLedger(COST + rows.join('\n'))
  assert.equal(r.cost.size, 0)
  assert.equal(r.unreadable.cost, 0)
})

test('cost: an empty ledger has no unreadable cost rows', () => {
  assert.equal(readLedger('').unreadable.cost, 0)
})

test('cost: duration forms read as seconds', () => {
  const cases = [['3m56s', 236], ['1h2m3s', 3723], ['2m', 120], ['1,234 s', 1234], ['773 s (resumed once)', 773], ['56s', 56], ['1h', 3600], ['1h5m', 3900], ['12,345s', 12345], ['1.5 s', 1.5]]
  for (const [d, s] of cases) {
    const r = readLedger(COST + '| T1 | a | m | 10 | ' + d + ' |\n')
    assert.deepEqual(r.cost.get(1), { tokens: 10, seconds: s }, d)
    assert.equal(r.unreadable.cost, 0, d)
  }
})

test('cost: other duration forms make the task unknown and are counted', () => {
  for (const d of ['3 min', '3:56', '236', 'm56s', '1h3s', '1,23 s', 's']) {
    const r = readLedger(COST + '| T1 | a | m | 10 | ' + d + ' |\n')
    assert.equal(r.cost.get(1), null, d)
    assert.equal(r.unreadable.cost, 1, d)
  }
})
