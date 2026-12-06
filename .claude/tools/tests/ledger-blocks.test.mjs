import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blockSections, readSummary, readAttempts, readHistory, lastHistory, readSuperseded, COST_HEADER } from '../../core/lib/ledger-blocks.mjs'
import { readLedger } from '../../core/lib/view-ledger.mjs'
import { readFileSync } from 'node:fs'

const FULL = ['## Summary', 'did: built it', 'found: a thing', 'differs: none', 'open: nothing', 'safe: yes'].join('\n')

test('all five keys', () => {
  assert.deepEqual(readSummary(FULL), { did: 'built it', found: 'a thing', differs: 'none', open: 'nothing', safe: 'yes' })
})
test('bullets', () => {
  const r = readSummary('## Summary\n- did: x\n* open: none')
  assert.equal(r.did, 'x')
  assert.equal(r.open, 'none')
})
test('missing key is null', () => {
  const r = readSummary('## Summary\ndid: x')
  assert.equal(r.found, null)
  assert.equal(r.safe, null)
})
test('value keeps colons', () => {
  assert.equal(readSummary('## Summary\ndid: a: b: c').did, 'a: b: c')
})
test('last block wins', () => {
  assert.equal(readSummary('## Summary\ndid: old\n\n## Summary\ndid: new').did, 'new')
})
test('key line outside the block is ignored', () => {
  assert.equal(readSummary('did: out\n## Summary\nfound: f').did, null)
  assert.equal(readSummary('## Summary\nfound: f\n## Next\ndid: out').did, null)
})
test('no block is null', () => {
  assert.equal(readSummary('did: x'), null)
  assert.equal(readSummary(''), null)
})
test('blockSections returns two arrays for two blocks', () => {
  const s = blockSections('## Summary\na\n## Summary\nb\nc\n## Other\nz', 'Summary')
  assert.deepEqual(s, [['a'], ['b', 'c']])
})
test('readLedger carries summary', () => {
  assert.equal(readLedger(FULL).summary.did, 'built it')
  assert.equal(readLedger('x').summary, null)
})

const AH = '| task | try | kind | fault | prep | why |'
test('attempts: kinds, nulls, why with pipes', () => {
  const r = readAttempts([AH, '|---|---|---|---|---|---|',
    '| T1 | 1 | first | | | start |',
    '| T1 | 2 | fix | context | stale | a | b |',
    '| T2 | 1 | escalate | - | — | x |',
    '| T2 | 2 | re-specify | input | used | y |',
    '| T3 | 1 | split | unit | discarded | z |',
    'prose'].join('\n'))
  assert.equal(r.unreadable, 0)
  assert.equal(r.rows.length, 5)
  assert.deepEqual(r.rows[0], { task: 1, try: 1, kind: 'first', fault: null, prep: null, why: 'start' })
  assert.deepEqual(r.rows[1], { task: 1, try: 2, kind: 'fix', fault: 'context', prep: 'stale', why: 'a | b' })
  assert.equal(r.rows[2].fault, null)
  assert.equal(r.rows[2].prep, null)
})
test('attempts: unreadable rows counted', () => {
  const r = readAttempts([AH, '| 3 | 1 | first | | | w |', '| T1 | 0 | first | | | w |', '| T1 | x | first | | | w |',
    '| T1 | 1 | retry | | | w |', '| T1 | 1 | fix | bogus | | w |', '| T1 | 1 | fix | | |', '| T1 | 1 | first | | | ok |'].join('\n'))
  assert.equal(r.unreadable, 6)
  assert.equal(r.rows.length, 1)
})
test('attempts: stops at # line; no header no rows', () => {
  const r = readAttempts([AH, '| T1 | 1 | first | | | a |', '## Next', '| T1 | 2 | fix | | | b |'].join('\n'))
  assert.equal(r.rows.length, 1)
  assert.deepEqual(readAttempts('| T1 | 1 | first | | | a |'), { rows: [], unreadable: 0 })
})

const SPEC_HISTORY = [
  '## History',
  '- 2026-11-24 14:05 T3 fix 2: fault context — Context lacked the ledger excerpt (review task-3-review.md)',
  '- 2026-11-24 14:40 plan rev 2: T4 re-specified after the cap — R7 reading changed',
  "- 2026-11-24 15:10 T5 prep discarded: pinned hash moved in T4's fix",
  '* 2026-11-25 catch-up after the stop',
]
test('history: spec lines with times and a date-only line', () => {
  const r = readHistory(SPEC_HISTORY.join('\n'))
  assert.equal(r.unreadable, 0)
  assert.deepEqual(r.lines, [
    { date: '2026-11-24', time: '14:05', text: 'T3 fix 2: fault context — Context lacked the ledger excerpt (review task-3-review.md)' },
    { date: '2026-11-24', time: '14:40', text: 'plan rev 2: T4 re-specified after the cap — R7 reading changed' },
    { date: '2026-11-24', time: '15:10', text: "T5 prep discarded: pinned hash moved in T4's fix" },
    { date: '2026-11-25', time: null, text: 'catch-up after the stop' },
  ])
})
test('history: undated and unbulleted lines are unreadable, blanks skipped', () => {
  const r = readHistory(['## History', '', '- no date here', '2026-11-24 x', '- 2026-11-24 ok', '  '].join('\n'))
  assert.equal(r.unreadable, 2)
  assert.deepEqual(r.lines, [{ date: '2026-11-24', time: null, text: 'ok' }])
})
test('history: lines after the block end are ignored; two blocks concatenate in order', () => {
  const r = readHistory(['- 2026-11-20 before', '## History', '- 2026-11-21 a', '## Next', '- 2026-11-22 out', '## History', '- 2026-11-23 b'].join('\n'))
  assert.equal(r.unreadable, 0)
  assert.deepEqual(r.lines.map((l) => l.text), ['a', 'b'])
})
test('lastHistory: last readable line, null without block or readable line', () => {
  assert.equal(lastHistory(SPEC_HISTORY.join('\n')), '2026-11-25 catch-up after the stop')
  assert.equal(lastHistory(SPEC_HISTORY.slice(0, 4).join('\n')), "2026-11-24 15:10 T5 prep discarded: pinned hash moved in T4's fix")
  assert.equal(lastHistory('- 2026-11-24 x'), null)
  assert.equal(lastHistory('## History\n- nothing dated\n'), null)
  assert.equal(lastHistory(''), null)
})
test('superseded: lists, bullets, not complete, not compound ids', () => {
  const r = readSuperseded(['Task 3: superseded by 6, 7', '- Task 4: superseded by 8', 'Task 5: complete', 'Task 1+2: superseded by 3'].join('\n'))
  assert.deepEqual([...r], [[3, [6, 7]], [4, [8]]])
  assert.equal(readSuperseded('Task 3: complete').size, 0)
})
test('readLedger carries history and superseded', () => {
  const r = readLedger(['## History', '- 2026-11-24 a', 'junk', '', 'Task 2: superseded by 3'].join('\n'))
  assert.deepEqual(r.history, [{ date: '2026-11-24', time: null, text: 'a' }])
  assert.equal(r.unreadable.history, 2)
  assert.deepEqual([...r.superseded], [[2, [3]]])
})

test('COST_HEADER matches the cost header and nothing near it', () => {
  assert.ok(COST_HEADER.test('| step | agent | model | tokens | duration |'))
  assert.ok(COST_HEADER.test('|Step|Agent|Model|Tokens|Duration|'))
  assert.ok(!COST_HEADER.test('| step | agent | model | tokens | duration | extra |'))
  assert.ok(!COST_HEADER.test('| task | try | kind | fault | prep | why |'))
})
test('no second copy of the cost header regex in the readers', () => {
  for (const f of ['../../core/lib/view-ledger', '../lib/ledger-measures']) {
    const src = readFileSync(new URL(`${f}.mjs`, import.meta.url), 'utf8')
    assert.ok(!src.includes('tokens\\s*\\|\\s*duration'), f)
  }
})
