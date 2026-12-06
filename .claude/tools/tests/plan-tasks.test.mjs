import { test } from 'node:test'
import assert from 'node:assert/strict'
import { planTasks, checkPlan } from '../../core/lib/plan-rules.mjs'

const TICKS = '```'
const FIXTURE = [
  '# A plan',
  '',
  '## Global Constraints',
  '',
  '### Context',
  '~~~',
  '### Task 9: not a task',
  '~~~',
  TICKS,
  '### Task 8: nor this',
  TICKS,
  '### Task 1: First thing',
  'body one',
  'body two',
  '### Task 2: `code` and more',
  'body three',
  '## Appendix',
  'tail',
]
const lineOf = (lines, text) => lines.indexOf(text) + 1

test('reads the task headings outside fences, each running to the next level 1-3 heading', () => {
  const L1 = lineOf(FIXTURE, '### Task 1: First thing')
  const L2 = lineOf(FIXTURE, '### Task 2: `code` and more')
  const LA = lineOf(FIXTURE, '## Appendix')
  assert.deepEqual(planTasks(FIXTURE.join('\n')), [
    { n: 1, title: 'First thing', line: L1, end: L2 },
    { n: 2, title: '`code` and more', line: L2, end: LA },
  ])
})

test('a plan with no tasks has none', () => {
  assert.deepEqual(planTasks('# A plan\n\n## Global Constraints\nnothing\n'), [])
})

test('a task at the very end runs to the line count + 1', () => {
  const lines = ['# A plan', '### Task 1: one', 'body', '### Task 3: last']
  const tasks = planTasks(lines.join('\n'))
  assert.equal(tasks.length, 2)
  assert.deepEqual(tasks[1], { n: 3, title: 'last', line: 4, end: lines.length + 1 })
})

test('planTasks and checkPlan read the same headings', () => {
  const text = FIXTURE.join('\n')
  const findings = checkPlan(text)
  assert.deepEqual(findings.filter((f) => f.rule === 'task-numbering'), [])
  assert.deepEqual(planTasks(text).map((t) => t.n), [1, 2])
})
