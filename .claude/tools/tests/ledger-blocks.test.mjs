import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blockSections, readSummary, readAttempts } from '../lib/ledger-blocks.mjs'
import { readLedger } from '../lib/view-ledger.mjs'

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
