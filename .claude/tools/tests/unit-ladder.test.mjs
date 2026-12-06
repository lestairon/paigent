import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TASK_RUNGS, STEP_RUNGS, taskRung, stepRung, rollUp } from '../lib/unit-ladder.mjs'
import { readLedger } from '../../core/lib/view-ledger.mjs'

const led = (text) => readLedger(text)
const live = (rung) => ({ state: 'live', rung })

test('rung lists are the spec 5.4 ladders, frozen', () => {
  assert.deepEqual(TASK_RUNGS, ['briefed', 'committed', 'check passes', 'review clean', 'merged'])
  assert.deepEqual(STEP_RUNGS, ['planned', 'built', 'branch review clean', 'merged'])
  assert.ok(Object.isFrozen(TASK_RUNGS))
  assert.ok(Object.isFrozen(STEP_RUNGS))
})

test('task rung: each signal alone', () => {
  const empty = led('')
  assert.deepEqual(taskRung(1, { ledger: empty, files: ['task-1-brief.md'], stepStatus: 'in-progress' }), live('briefed'))
  assert.deepEqual(taskRung(1, { ledger: empty, files: ['task-1-report.md'], stepStatus: 'in-progress' }), live('committed'))
  assert.deepEqual(taskRung(1, { ledger: led('- Task 1: complete'), files: [], stepStatus: 'in-progress' }), live('review clean'))
  assert.deepEqual(taskRung(1, { ledger: empty, files: [], stepStatus: 'closed' }), live('merged'))
})

test('task rung: signals together give the highest', () => {
  const files = ['task-1-brief.md', 'task-1-report.md']
  assert.deepEqual(taskRung(1, { ledger: led(''), files, stepStatus: 'in-progress' }), live('committed'))
  assert.deepEqual(taskRung(1, { ledger: led('Task 1: complete'), files, stepStatus: 'in-progress' }), live('review clean'))
  assert.deepEqual(taskRung(1, { ledger: led('Task 1: complete'), files, stepStatus: 'closed' }), live('merged'))
})

test('task rung: signals of other tasks do not count', () => {
  const r = taskRung(2, { ledger: led('Task 1: complete\nTask 12: complete'), files: ['task-1-brief.md', 'task-12-report.md'], stepStatus: 'in-progress' })
  assert.deepEqual(r, live(null))
})

test('task rung: no signal gives null', () => {
  assert.deepEqual(taskRung(3, { ledger: led(''), files: [], stepStatus: 'in-progress' }), live(null))
  assert.deepEqual(taskRung(3, { ledger: led('') }), live(null))
})

test('task rung: superseded wins over done and over a closed step', () => {
  const ledger = led('- Task 3: complete\n- Task 3: superseded by 4, 5')
  assert.deepEqual(taskRung(3, { ledger, files: ['task-3-report.md'], stepStatus: 'closed' }), { state: 'superseded', rung: null })
  assert.deepEqual(taskRung(4, { ledger, files: [], stepStatus: 'in-progress' }), live(null))
})

test('task rung: ledger null works and never throws on odd input', () => {
  assert.deepEqual(taskRung(1, { ledger: null, files: ['task-1-brief.md'], stepStatus: 'planned' }), live('briefed'))
  assert.deepEqual(taskRung(1, { ledger: null, files: [], stepStatus: 'closed' }), live('merged'))
  assert.deepEqual(taskRung(1, { ledger: null }), live(null))
  assert.deepEqual(taskRung(1, {}), live(null))
  assert.deepEqual(taskRung(1), live(null))
  assert.deepEqual(taskRung(1, null), live(null))
  assert.deepEqual(taskRung(1, { ledger: {}, files: 'nope' }), live(null))
})

const tasksOf = (...rungs) => rollUp(rungs.map((rung) => ({ rung })), TASK_RUNGS)

test('step rung from status and task roll-up', () => {
  assert.deepEqual(stepRung({ status: 'closed', tasks: null }), live('merged'))
  assert.deepEqual(stepRung({ status: 'built', tasks: null }), live('branch review clean'))
  assert.deepEqual(stepRung({ status: 'in-progress', tasks: tasksOf('review clean', 'review clean') }), live('built'))
  assert.deepEqual(stepRung({ status: 'in-progress', tasks: tasksOf('review clean', 'merged') }), live('built'))
  assert.deepEqual(stepRung({ status: 'in-progress', tasks: tasksOf('review clean', 'committed') }), live('planned'))
  assert.deepEqual(stepRung({ status: 'in-progress', tasks: tasksOf('review clean', null) }), live('planned'))
  assert.deepEqual(stepRung({ status: 'in-progress', tasks: tasksOf() }), live('planned'))
  assert.deepEqual(stepRung({ status: 'in-progress', tasks: null }), live('planned'))
  assert.deepEqual(stepRung({ status: 'planned', tasks: null }), live('planned'))
  assert.deepEqual(stepRung({ status: 'weird', tasks: tasksOf('review clean') }), live(null))
  assert.deepEqual(stepRung({}), live(null))
  assert.deepEqual(stepRung(), live(null))
  assert.deepEqual(stepRung(null), live(null))
})

test('roll-up: lowest live rung with at-or-above counts', () => {
  const r = tasksOf('review clean', 'review clean', 'review clean', 'committed', 'briefed')
  assert.equal(r.lowest, 'briefed')
  assert.equal(r.live, 5)
  assert.equal(r.notRecorded, 0)
  assert.deepEqual(r.counts, { briefed: 5, committed: 4, 'check passes': 3, 'review clean': 3, merged: 0 })
})

test('roll-up: dropped and superseded children change nothing', () => {
  const kids = ['review clean', 'review clean', 'review clean', 'committed', 'briefed'].map((rung) => ({ rung }))
  const base = rollUp(kids, TASK_RUNGS)
  const more = rollUp([...kids, { state: 'dropped', rung: null }, { state: 'superseded', rung: null }, { state: 'dropped', rung: 'merged' }], TASK_RUNGS)
  assert.deepEqual(more, base)
})

test('roll-up: a live child without a rung blocks lowest', () => {
  const r = tasksOf('merged', null)
  assert.equal(r.lowest, null)
  assert.equal(r.live, 2)
  assert.equal(r.notRecorded, 1)
  assert.equal(r.counts.merged, 1)
})

test('roll-up: no children', () => {
  const r = rollUp([], TASK_RUNGS)
  assert.deepEqual(r, { lowest: null, live: 0, notRecorded: 0, counts: { briefed: 0, committed: 0, 'check passes': 0, 'review clean': 0, merged: 0 } })
  assert.deepEqual(rollUp(null, STEP_RUNGS), { lowest: null, live: 0, notRecorded: 0, counts: { planned: 0, built: 0, 'branch review clean': 0, merged: 0 } })
})

test('roll-up: an unknown rung string counts as not recorded', () => {
  const r = tasksOf('review clean', 'shipped')
  assert.equal(r.lowest, null)
  assert.equal(r.notRecorded, 1)
  assert.equal(r.counts.briefed, 1)
  assert.equal(rollUp([{ rung: 'planned' }], TASK_RUNGS).notRecorded, 1)
})

test('roll-up: an umbrella of two steps (merged, planned) has lowest planned', () => {
  const steps = [stepRung({ status: 'closed', tasks: null }), stepRung({ status: 'planned', tasks: null })]
  const r = rollUp(steps, STEP_RUNGS)
  assert.equal(r.lowest, 'planned')
  assert.equal(r.live, 2)
  assert.deepEqual(r.counts, { planned: 2, built: 1, 'branch review clean': 1, merged: 1 })
})
