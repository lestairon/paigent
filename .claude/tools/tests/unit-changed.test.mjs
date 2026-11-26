// Unit tests of the Changed-data readers (S31 Task 3, §7.2): step range, numstat parse,
// task ranges inside the step log, the merge-range guard and per-path sums.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stepRange, parseNumstat, commitsBetween, mergeChecked, changedOf } from '../lib/unit-changed.mjs'

const M = 'aaaaaaa1111111111111111111111111111111111'.slice(0, 40)
const B = 'bbbbbbb2222222222222222222222222222222222'.slice(0, 40)
const C = 'ccccccc3333333333333333333333333333333333'.slice(0, 40)
const P = 'ddddddd4444444444444444444444444444444444'.slice(0, 40)

test('stepRange: closed with commit and branch gives the merge range', () => {
  assert.equal(stepRange({ status: 'closed', commit: M, branch: 'step/S1-x' }, null), M + '^1..' + M)
})
test('stepRange: closed with only commit gives null', () => {
  assert.equal(stepRange({ status: 'closed', commit: 'abc1234' }, null), null)
})
test('stepRange: planned with a flight head gives main..head', () => {
  assert.equal(stepRange({ status: 'planned' }, B), 'main..' + B)
  assert.equal(stepRange({ status: 'in-progress', branch: 'step/S1-x' }, B), 'main..' + B)
})
test('stepRange: planned without a flight head gives null', () => {
  assert.equal(stepRange({ status: 'planned' }, null), null)
  assert.equal(stepRange({ status: 'planned' }, undefined), null)
  assert.equal(stepRange({ status: 'planned' }, 'not a sha'), null)
})
test('stepRange: a non-sha commit gives null', () => {
  assert.equal(stepRange({ status: 'closed', commit: 'HEAD; rm -rf /', branch: 'b' }, null), null)
})

const TEXT = [
  '\x1e' + M + '\t' + P + ' ' + B + '\t2026-11-26\tMerge step/S1-x',
  '',
  '\x1e' + B + '\t' + C + '\t2026-11-25\tsecond: tabs\tin subject',
  '',
  '3\t1\tsrc/a.txt',
  '-\t-\timg/logo.png',
  '2\t0\tdocs/{old => new}/b.md',
  '\x1e' + C + '\t' + P + '\t2026-11-24\tfirst',
  '',
  '5\t2\tsrc/a.txt',
  '1\t1\told.txt => renamed.txt',
  '',
].join('\n')

test('parseNumstat: two commits after a merge, binary and renames', () => {
  const c = parseNumstat(TEXT)
  assert.equal(c.length, 3)
  assert.deepEqual(c[0], { sha: M, parents: [P, B], date: '2026-11-26', subject: 'Merge step/S1-x', files: [] })
  assert.equal(c[1].subject, 'second: tabs\tin subject')
  assert.deepEqual(c[1].parents, [C])
  assert.deepEqual(c[1].files, [
    { path: 'src/a.txt', added: 3, deleted: 1 },
    { path: 'img/logo.png', added: null, deleted: null },
    { path: 'docs/new/b.md', added: 2, deleted: 0 },
  ])
  assert.deepEqual(c[2].files, [
    { path: 'src/a.txt', added: 5, deleted: 2 },
    { path: 'renamed.txt', added: 1, deleted: 1 },
  ])
})
test('parseNumstat: rename with an empty side in braces', () => {
  const c = parseNumstat('\x1e' + C + '\t\t2026-01-01\troot\n\n4\t0\tsrc/{ => sub}/x.js\n1\t0\tsrc/{sub => }/y.js\n')
  assert.deepEqual(c[0].parents, [])
  assert.deepEqual(c[0].files.map((f) => f.path), ['src/sub/x.js', 'src/y.js'])
})

const LOG = parseNumstat(TEXT)
test('commitsBetween: short and full shas', () => {
  assert.deepEqual(commitsBetween(LOG, 'ccccccc', B).map((c) => c.sha), [B])
  assert.deepEqual(commitsBetween(LOG, C, 'bbbbbbb2').map((c) => c.sha), [B])
  assert.deepEqual(commitsBetween(LOG, 'ccccccc', M.slice(0, 7)).map((c) => c.sha), [M, B])
})
test('commitsBetween: a missing base or tip gives null', () => {
  assert.equal(commitsBetween(LOG, 'eeeeeee', B), null)
  assert.equal(commitsBetween(LOG, C, 'eeeeeee'), null)
})
test('commitsBetween: base equal to tip gives an empty list', () => {
  assert.deepEqual(commitsBetween(LOG, B, B.slice(0, 7)), [])
})
test('commitsBetween: a tip older than the base gives null', () => {
  assert.equal(commitsBetween(LOG, B, C), null)
})

test('mergeChecked: a two-parent newest commit is kept', () => {
  assert.equal(mergeChecked(LOG, M), LOG)
  assert.equal(mergeChecked(LOG, M.slice(0, 7)), LOG)
})
test('mergeChecked: a one-parent newest commit gives null', () => {
  assert.equal(mergeChecked(LOG.slice(1), B), null)
})
test('mergeChecked: a different sha gives null', () => {
  assert.equal(mergeChecked(LOG, B), null)
  assert.equal(mergeChecked([], M), null)
})

test('changedOf: sums per path, sorted by path', () => {
  const ch = changedOf(LOG)
  assert.deepEqual(ch.files, [
    { path: 'docs/new/b.md', added: 2, deleted: 0 },
    { path: 'img/logo.png', added: null, deleted: null },
    { path: 'renamed.txt', added: 1, deleted: 1 },
    { path: 'src/a.txt', added: 8, deleted: 3 },
  ])
  assert.equal(ch.added, 11)
  assert.equal(ch.deleted, 4)
  assert.deepEqual(ch.commits.map((c) => c.sha), [M, B, C])
  assert.deepEqual(ch.commits[2], { sha: C, date: '2026-11-24', subject: 'first', files: LOG[2].files })
  assert.equal(changedOf(null), null)
})
test('changedOf: an empty list is no change, with zero counts', () => {
  assert.deepEqual(changedOf([]), { files: [], added: 0, deleted: 0, commits: [] })
})

test('never throws on bad input', () => {
  const bad = [undefined, null, 0, 42, NaN, '', 'junk\x1e\x1e\t\t', {}, [], [null], [{}], [{ sha: 5 }], true]
  for (const x of bad) {
    for (const y of bad) {
      assert.doesNotThrow(() => stepRange(x, y))
      assert.doesNotThrow(() => commitsBetween(x, y, y))
      assert.doesNotThrow(() => mergeChecked(x, y))
    }
    assert.doesNotThrow(() => parseNumstat(x))
    assert.doesNotThrow(() => changedOf(x))
    assert.ok(Array.isArray(parseNumstat(x)))
  }
  assert.deepEqual(parseNumstat('\x1enot-a-header\n1\t2\tx'), [])
  assert.equal(changedOf('text'), null)
})
