// Tests of a review with no full-check mention (S48 Task 2, S44-D14): not recorded, not not run.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readReview } from '../lib/unit-record.mjs'
import { safeOf, paneRows } from '../lib/unit-pane.mjs'

const check = (text) => readReview(text).fullCheck

test('a review with no mention of the full check reads not recorded', () => {
  assert.equal(check('# Review\nverdict: approved\n'), 'not recorded')
})

test('exit codes outside a mention are not read', () => {
  assert.equal(check('# Review\nI ran the check: tests exit 0, backlog-check exit 0\n'), 'not recorded')
})

test('a mention that says not run reads not run', () => {
  assert.equal(check('- Full check: not run (docs only)\n'), 'not run')
  assert.equal(check('## Full check\nNot run: text only.\n'), 'not run')
})

test('exit codes win over a not run in the same scope', () => {
  assert.equal(check('- Full check: tests exit 0, not run before\n'), 'pass')
})

test('no review text reads not run', () => {
  for (const v of [null, undefined, 42, '', '  \n ']) assert.equal(check(v), 'not run', String(v))
})

test('the pane shows hard: not recorded for such a review', () => {
  const safe = safeOf({ review: readReview('# Review\nverdict: approved\n') })
  assert.equal(safe.hard, 'not recorded')
  const row = paneRows({ kind: 'task', safe }).find((r) => r.row === 'safe')
  assert.ok(row.lines[0].text.startsWith('hard: not recorded · '), row.lines[0].text)
})
