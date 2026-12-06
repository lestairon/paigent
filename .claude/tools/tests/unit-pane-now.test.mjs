// S49 Task 3: Now's blocks from a step's plan tasks and ledger (spec §6.1, R4).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readLedger } from '../../core/lib/view-ledger.mjs'
import { nowOf } from '../lib/unit-pane.mjs'

const TASKS = [
  { n: 1, title: 'One' }, { n: 2, title: 'Two' }, { n: 3, title: 'Three' },
  { n: 4, title: 'Four' }, { n: 5, title: 'Five' }, { n: 6, title: 'Six' },
]
const COST = '| step | agent | model | tokens | duration |\n|---|---|---|---|---|\n'
const ledgerOf = (lines) => readLedger(lines.join('\n') + '\n')
const step = (over) => ({ id: 'S1', title: 'A step', status: 'in-progress', split: null, tasks: TASKS, ledger: null, names: [], ...over })
const one = (over) => nowOf([step(over)]).steps[0]
const SUPERSEDED = ['Task 2: superseded by 5, 6', 'Task 1: complete', 'Task 3: complete']
const ALL_DONE = ['Task 2: superseded by 5, 6', 'Task 1: complete', 'Task 3: complete', 'Task 4: complete', 'Task 5: complete', 'Task 6: complete']

test('Task k of M counts live tasks: a superseded task is not counted, its replacements are', () => {
  const b = one({ ledger: ledgerOf(SUPERSEDED), names: ['task-4-brief.md'] })
  assert.deepEqual(b.task, { k: 3, of: 5, n: 4, title: 'Four' })
  assert.deepEqual(b.state, { rung: 'briefed', plain: 'brief written' })
  assert.deepEqual(b.progress, [
    { n: 1, state: 'done' }, { n: 3, state: 'done' }, { n: 4, state: 'current' }, { n: 5, state: 'todo' }, { n: 6, state: 'todo' },
  ])
  assert.equal(b.id, 'S1')
  assert.equal(b.title, 'A step')
})

test('a task with a report and no complete line reads built, not yet review clean', () => {
  const b = one({ ledger: ledgerOf(SUPERSEDED), names: ['task-4-brief.md', 'task-4-report.md'] })
  assert.deepEqual(b.state, { rung: 'committed', plain: 'built, not yet review clean' })
})

test('a current task with no brief has no recorded state', () => {
  const b = one({ ledger: ledgerOf(SUPERSEDED), names: [] })
  assert.equal(b.state, null)
  assert.deepEqual(b.task, { k: 3, of: 5, n: 4, title: 'Four' })
})

test('all tasks complete: the step rung takes the state', () => {
  const b = one({ ledger: ledgerOf(ALL_DONE) })
  assert.deepEqual(b.task, { allDone: true, of: 5 })
  assert.deepEqual(b.state, { rung: 'built', plain: 'built' })
  assert.deepEqual(b.progress.map((p) => p.state), ['done', 'done', 'done', 'done', 'done'])
  const built = one({ ledger: ledgerOf(ALL_DONE), status: 'built' })
  assert.equal(built.state.plain, 'branch reviewed, clean')
})

test('no plan: task, state and progress are not recorded', () => {
  for (const tasks of [null, []]) {
    const b = one({ tasks, ledger: ledgerOf(SUPERSEDED) })
    assert.equal(b.task, null)
    assert.equal(b.state, null)
    assert.equal(b.progress, null)
  }
})

test('waiting: an owner stop with nothing after it', () => {
  const stop = '- 2026-11-25 23:06 T3 owner stop: the owner interrupted (progress.md)'
  const b = one({ ledger: ledgerOf(['## History', '- 2026-11-25 22:00 T3 started', stop]) })
  assert.deepEqual(b.waiting, { kind: 'owner stop', text: 'T3 owner stop: the owner interrupted (progress.md)', date: '2026-11-25', time: '23:06' })
  const later = one({ ledger: ledgerOf(['## History', stop, '- 2026-11-25 23:30 T3 fix round: resumed (progress.md)']) })
  assert.equal(later.waiting, null)
})

test('waiting: a split under review', () => {
  assert.deepEqual(one({ split: 'docs/x-split.md', status: 'planned' }).waiting, { kind: 'split', text: 'a split proposal waits for your review' })
  assert.equal(one({ split: 'docs/x-split.md', status: 'in-progress' }).waiting, null)
  assert.equal(one({ split: '', status: 'planned' }).waiting, null)
})

test('spent: summed, not recorded, and unreadable rows counted', () => {
  const rows = ['| T1 | implementer | opus | 1,000 | 10 s |', '| T2 | reviewer | opus | 500 | 1m5s |']
  const bad = '| T3 | reviewer | sonnet | not reported | 411 s |'
  assert.deepEqual(one({ ledger: ledgerOf([COST + rows.join('\n')]) }).spent, { tokens: 1500, seconds: 75, unreadable: 0 })
  assert.deepEqual(one({ ledger: ledgerOf([COST + [...rows, bad].join('\n')]) }).spent, { tokens: 1500, seconds: 75, unreadable: 1 })
  assert.deepEqual(one({ ledger: ledgerOf([COST + bad]) }).spent, { tokens: null, seconds: null, unreadable: 1 })
  assert.equal(one({ ledger: ledgerOf(['Task 1: complete']) }).spent, null)
  assert.equal(one({ ledger: null }).spent, null)
})

test('last: the newest History line, or not recorded', () => {
  assert.deepEqual(one({ ledger: ledgerOf(['## History', '- 2026-11-25 09:00 T1 briefed', '- 2026-11-26 10:00 T1 started']) }).last, { date: '2026-11-26', time: '10:00' })
  assert.deepEqual(one({ ledger: ledgerOf(['## History', '- 2026-11-26 T1 started']) }).last, { date: '2026-11-26', time: null })
  assert.equal(one({ ledger: ledgerOf(['Task 1: complete']) }).last, null)
  assert.equal(one({ ledger: null }).last, null)
})

test('no step in flight, and bad input', () => {
  assert.deepEqual(nowOf([]), { steps: [] })
  assert.deepEqual(nowOf(null), { steps: [] })
  const blocks = nowOf([null, 5]).steps
  assert.equal(blocks.length, 2)
  for (const b of blocks) {
    assert.deepEqual(b, { id: 'not recorded', title: 'not recorded', task: null, state: null, progress: null, waiting: null, spent: null, last: null })
  }
  const hostile = { id: 'S2', title: 'T', get tasks() { throw new Error('boom') } }
  const out = nowOf([hostile, step({})]).steps
  assert.deepEqual(out[0], { id: 'S2', title: 'T', task: null, state: null, progress: null, waiting: null, spent: null, last: null })
  assert.equal(out[1].id, 'S1')
  assert.doesNotThrow(() => nowOf([{ id: 'S3', tasks: [null, { n: 'x' }], ledger: { done: 5, cost: 'x', history: 'y' }, names: 7 }]))
})
