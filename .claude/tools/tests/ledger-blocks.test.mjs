import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blockSections, readSummary } from '../lib/ledger-blocks.mjs'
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
