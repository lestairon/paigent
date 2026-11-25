import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ledgerMeasures } from '../lib/ledger-measures.mjs'

const dir = new URL('./fixtures/step-ledger/', import.meta.url)
const rd = (n) => readFileSync(new URL(n, dir), 'utf8')
const input = () => ({
  progress: rd('progress.md'),
  reviews: ['task-1-review.md', 'task-2-review.md', 'branch-review.md'].map(rd),
  reports: ['task-1-report.md', 'task-2-report.md'].map(rd),
})

test('attempts counts', () => {
  const a = ledgerMeasures(input()).attempts
  assert.equal(a.rows, 4)
  assert.equal(a.unreadable, 1)
  assert.equal(a.tasks, 3)
  assert.equal(a.byKind.first, 3)
  assert.equal(a.byKind.fix, 1)
  assert.equal(a.faults.context, 1)
  assert.equal(a.firstPassClean, 2)
  assert.equal(a.prep.used, 1)
  assert.equal(a.prep.stale, 1)
  assert.equal(a.prep.discarded, 0)
})

test('findings, concerns, summary', () => {
  const m = ledgerMeasures(input())
  assert.deepEqual(m.findings, { tagged: 2, withRuleId: 1, ruleNone: 1, checkHard: 1, checkSoft: 1 })
  assert.deepEqual(m.concerns, { reports: 2, withConcerns: 1 })
  assert.deepEqual(m.summary, { present: false })
})

test('nulls not zeros', () => {
  const m = ledgerMeasures({ progress: '# x', reviews: [rd('branch-review.md')], reports: [] })
  assert.equal(m.attempts, null)
  assert.equal(m.findings, null)
})

test('never throws', () => {
  assert.doesNotThrow(() => ledgerMeasures({}))
  assert.doesNotThrow(() => ledgerMeasures())
})
