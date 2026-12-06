import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readLedger, lastHistory } from '../../core/lib/view-ledger.mjs'
import { taskRung, stepRung, rollUp, TASK_RUNGS, STEP_RUNGS } from '../lib/unit-ladder.mjs'

const fixture = (name) => readFileSync(new URL('./fixtures/ledgers/' + name, import.meta.url), 'utf8')
const range = (n) => Array.from({ length: n }, (_, i) => i + 1)
const filesFor = (nums) => nums.flatMap((n) => [`task-${n}-brief.md`, `task-${n}-report.md`])
const tasks = (ledger, nums, files, stepStatus) => {
  const units = nums.map((n) => taskRung(n, { ledger, files, stepStatus }))
  return { units, roll: rollUp(units, TASK_RUNGS) }
}

test('old ledger: closed step, every task merged, no new blocks', () => {
  const text = fixture('old-split-during-planning.md')
  const ledger = readLedger(text)
  const { units, roll } = tasks(ledger, range(9), filesFor(range(9)), 'closed')
  assert.ok(units.every((u) => u.state === 'live' && u.rung === 'merged'))
  assert.equal(roll.lowest, 'merged')
  assert.equal(roll.live, 9)
  assert.equal(ledger.summary, null)
  assert.deepEqual(ledger.attempts, [])
  assert.deepEqual(ledger.history, [])
  assert.equal(lastHistory(text), null)
  assert.equal(ledger.cost.size, 9)
  assert.deepEqual(ledger.cost.get(1), { tokens: 97845, seconds: 177 })
  assert.deepEqual(ledger.cost.get(9), { tokens: 77310, seconds: 104 })
  assert.equal(stepRung({ status: 'closed', tasks: roll }).rung, 'merged')
})

test('new ledger: every block reads and the ladder follows the signals', () => {
  const text = fixture('new-all-blocks.md')
  const ledger = readLedger(text)
  const { units, roll } = tasks(ledger, range(5), filesFor(range(5)), 'in-progress')
  assert.deepEqual(units.map((u) => u.rung), ['review clean', 'review clean', null, 'review clean', 'committed'])
  assert.deepEqual(units.map((u) => u.state), ['live', 'live', 'superseded', 'live', 'live'])
  assert.equal(roll.lowest, 'committed')
  assert.equal(roll.live, 4)
  assert.equal(roll.counts['review clean'], 3)
  assert.equal(stepRung({ status: 'in-progress', tasks: roll }).rung, 'planned')
  assert.ok(STEP_RUNGS.includes('planned'))

  assert.equal(ledger.attempts.length, 8)
  assert.equal(ledger.unreadable.attempts, 1)
  assert.equal(ledger.unreadable.history, 0)
  assert.deepEqual(ledger.attempts.filter((a) => a.task === 2).map((a) => [a.kind, a.fault]), [['first', null], ['fix', 'unit']])
  assert.deepEqual(ledger.attempts.find((a) => a.task === 3 && a.try === 2), { task: 3, try: 2, kind: 'fix', fault: 'context', prep: 'stale', why: 'brief was stale' })
  assert.equal(ledger.attempts.find((a) => a.task === 5).prep, 'used')

  assert.deepEqual([...ledger.cost.keys()].sort(), [1, 2, 3, 4, 5])
  assert.deepEqual(ledger.cost.get(1), { tokens: 10000, seconds: 100 })
  assert.deepEqual(ledger.cost.get(5), { tokens: 50000, seconds: 500 })

  assert.equal(ledger.history.length, 3)
  assert.equal(lastHistory(text), '2026-11-25 reviewer approved task 4')
  assert.deepEqual(ledger.summary, { did: 'built the blocks', found: 'one thing', differs: 'nothing', open: 'none', safe: 'yes' })
  assert.deepEqual(ledger.superseded.get(3), [4, 5])
})
