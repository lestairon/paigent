// Tests of the full-check reading (S44 Task 2, S31-D19): the strict "full check:" line keeps
// priority; with none, the last loose full-check mention decides by the exit codes in its scope.
// Fixtures: tests/fixtures/unit/real/s19-* are verbatim copies of S19's review files.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readReview } from '../lib/unit-record.mjs'
import { safeOf, paneRows } from '../lib/unit-pane.mjs'

const dir = new URL('./fixtures/unit/', import.meta.url)
const read = (name) => readFileSync(new URL(name, dir), 'utf8')
const check = (text) => readReview(text).fullCheck

const S19 = ['task-1', 'task-2', 'task-5', 'branch', 'fix-wave-1']

test('every S19 full-check shape reads pass', () => {
  for (const n of S19) assert.equal(check(read('real/s19-' + n + '-review.md')), 'pass', n)
})

test("the S19 step's safe line starts hard: pass", () => {
  const s = safeOf({ review: readReview(read('real/s19-branch-review.md')) })
  assert.equal(s.hard, 'pass')
  const row = paneRows({ kind: 'step', safe: s }).find((r) => r.row === 'safe')
  assert.match(row.lines[0].text, /^hard: pass · /)
})

test('a loose bullet with a non-zero exit reads fail', () => {
  assert.equal(check('# Review\n- Full check: tests exit 1, preflight exit 0.\n'), 'fail')
})

test('a Full check heading whose bullets hold exit 0 and exit 2 reads fail', () => {
  const text = '# Review\n\n## Full check\n- tests: exit 0\n- preflight: exit 2\n\n## Notes\n- exit 0\n'
  assert.equal(check(text), 'fail')
})

test('a heading scope ends at the next heading of any level', () => {
  const text = '## Full check\n- tests: exit 0\n#### Later\n- exit 3\n'
  assert.equal(check(text), 'pass')
})

test('the exit-code forms counted: exit 0, EXIT=0, exit code 0, All three exit 0', () => {
  assert.equal(check('- Full check rerun: EXIT=0'), 'pass')
  assert.equal(check('- Full check: exit code 0'), 'pass')
  assert.equal(check('**Full check**: All three exit 0'), 'pass')
  assert.equal(check('- full_check: exit: 0'), 'pass')
})

test('a mention with no exit code reads not recorded', () => {
  assert.equal(check('- Full check: ran it, all green\n'), 'not recorded')
  assert.equal(check('# Review\n### Full check\n- all green\n- tests pass\n### Other\n'), 'not recorded')
})

test('exitCode 1 is not an exit code of a mention', () => {
  assert.equal(check('- Full check: shell gave exitCode 1'), 'not recorded')
})

test('a strict line that is not EXIT=<n> or not run reads not recorded', () => {
  assert.equal(check('full check: green'), 'not recorded')
  assert.equal(check('full check: not run (docs only)'), 'not run')
  assert.equal(check('- full check: Not run, text only'), 'not run')
})

test('a strict line wins over a later loose mention', () => {
  assert.equal(check('full check: EXIT=1\n\n- Full check rerun: tests exit 0\n'), 'fail')
})

test('the fix-wave fixture without its Full check line reads not recorded', () => {
  const text = read('real/s19-fix-wave-1-review.md')
  const without = text.split('\n').filter((l) => !/^- Full check from WT:/.test(l)).join('\n')
  assert.notEqual(without, text)
  assert.match(without, /exitCode 1/)
  assert.equal(check(without), 'not recorded')
})

test('no mention reads not recorded; no review reads not run', () => {
  assert.equal(check('# Review\nverdict: approved\n'), 'not recorded')
  assert.equal(check(null), 'not run')
})

test('existing fixtures keep their fullCheck', () => {
  assert.equal(check(read('new/branch-review.md')), 'fail')
  assert.equal(check(read('new/task-1-review.md')), 'pass')
  assert.equal(check(read('real/s27-task-1-review.md')), 'pass')
  assert.equal(check(read('real/s27-task-2-review.md')), 'pass')
})

test('safeOf copies not recorded through', () => {
  assert.equal(safeOf({ review: { fullCheck: 'not recorded' } }).hard, 'not recorded')
})
