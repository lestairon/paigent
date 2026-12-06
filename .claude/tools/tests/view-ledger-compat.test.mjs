import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readLedger } from '../../core/lib/view-ledger.mjs'

// Pins how real old ledgers read today; these must hold after every reader change.
const fixture = (name) => readFileSync(new URL('./fixtures/ledgers/' + name, import.meta.url), 'utf8')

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

test('old split-during-planning ledger', () => {
  const r = readLedger(fixture('old-split-during-planning.md'))
  assert.deepEqual([...r.done].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9])
  assert.equal(r.cost.size, 9)
  assert.deepEqual([...r.cost].sort((a, b) => a[0] - b[0]), [
  [1, { tokens: 97845, seconds: 177 }],
  [2, { tokens: 115484, seconds: 223 }],
  [3, { tokens: 68978, seconds: 51 }],
  [4, { tokens: 61931, seconds: 39 }],
  [5, { tokens: 106421, seconds: 178 }],
  [6, { tokens: 102217, seconds: 139 }],
  [7, { tokens: 56871, seconds: 37 }],
  [8, { tokens: 76808, seconds: 84 }],
  [9, { tokens: 77310, seconds: 104 }],
  ])
})

test('old order-as-position ledger reads no done and no cost', () => {
  const r = readLedger(fixture('old-order-as-position.md'))
  assert.equal(r.done.size, 0)
  assert.equal(r.cost.size, 0)
})

test('S16 excerpt', () => {
  const r = readLedger(S16)
  assert.deepEqual([...r.done].sort(), [1, 2])
  assert.deepEqual(r.cost.get(1), { tokens: 113406, seconds: 1047 })
  assert.deepEqual(r.cost.get(2), { tokens: 165079, seconds: 1813 })
  assert.equal(r.cost.has(3), false)
  assert.equal(r.cost.size, 2)
})

test('an Attempts header ends the cost table', () => {
  const cost = ['| step | agent | model | tokens | duration |', '|---|---|---|---|---|', '| T1 | implementer | opus | 100 | 10 s |']
  const base = readLedger(cost.join('\n'))
  const r = readLedger([...cost, '| task | try | kind | fault | prep | why |', '| T1 | 1 | fix | — | | why |'].join('\n'))
  assert.deepEqual(r.cost.get(1), base.cost.get(1))
  assert.equal(r.attempts.length, 1)
  assert.equal(r.unreadable.attempts, 0)
})
test('pinned fixtures have no attempts', () => {
  for (const f of ['old-split-during-planning.md', 'old-order-as-position.md']) assert.deepEqual(readLedger(fixture(f)).attempts, [])
  assert.deepEqual(readLedger(S16).attempts, [])
})

test('pinned fixtures have no history, superseded or summary', () => {
  for (const r of [readLedger(fixture('old-split-during-planning.md')), readLedger(fixture('old-order-as-position.md')), readLedger(S16)]) {
    assert.deepEqual(r.history, [])
    assert.equal(r.superseded.size, 0)
    assert.equal(r.summary, null)
  }
})
test('a cost row after a ## History heading is not cost and is unreadable history', () => {
  const r = readLedger(['| step | agent | model | tokens | duration |', '|---|---|---|---|---|', '## History', '| T1 | implementer | opus | 100 | 10 s |'].join('\n'))
  assert.equal(r.cost.size, 0)
  assert.deepEqual(r.history, [])
  assert.equal(r.unreadable.history, 1)
})
