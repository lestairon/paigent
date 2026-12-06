import { test } from 'node:test'
import assert from 'node:assert/strict'
import { planReadings, planTrace } from '../../core/lib/plan-trace.mjs'

const PLAN = [
  '# X Implementation Plan',
  '',
  '## Global Constraints',
  '',
  '### Rule trace',
  '',
  'Each task and the rules it builds.',
  '',
  '| Task | Rules |',
  '|---|:---:|',
  '| 1 | R1, R4 |',
  '| Task 2 | R2 |',
  '| x | R1 |',
  '| 3 | R1-R3 |',
  '| 4 | R5, , R6 , |',
  '',
  '### Readings',
  '',
  'How each rule is read.',
  '',
  '- R1 reading: the lane counts as one',
  '- R2 ruling: merge waits for the index',
  '- R4 no task: covered by S30',
  '',
  '### Context',
  '',
  '| Task | Rules |',
  '|---|---|',
  '| 9 | R9 |',
  '- R9 reading: not in the section',
  '',
  '### Task 1: One',
].join('\n')

const lineOf = (text, s) => text.split('\n').indexOf(s) + 1

test('trace rows: task numbers, raw cells and ids as written, with their lines', () => {
  const t = planTrace(PLAN)
  assert.equal(t.present, true)
  assert.deepEqual(t.problems, [])
  assert.deepEqual(t.rows, [
    { task: 1, cell: '1', ids: ['R1', 'R4'], line: lineOf(PLAN, '| 1 | R1, R4 |') },
    { task: 2, cell: 'Task 2', ids: ['R2'], line: lineOf(PLAN, '| Task 2 | R2 |') },
    { task: null, cell: 'x', ids: ['R1'], line: lineOf(PLAN, '| x | R1 |') },
    { task: 3, cell: '3', ids: ['R1-R3'], line: lineOf(PLAN, '| 3 | R1-R3 |') },
    { task: 4, cell: '4', ids: ['R5', 'R6'], line: lineOf(PLAN, '| 4 | R5, , R6 , |') },
  ])
})

test('a row with an empty rules cell gives no ids', () => {
  const t = planTrace('### Rule trace\n| Task | Rules |\n|---|---|\n| 1 |  |\n| 2 |\n')
  assert.deepEqual(t.rows.map((r) => [r.task, r.ids]), [[1, []], [2, []]])
  assert.deepEqual(t.problems, [])
})

test('a wrong header gives one problem', () => {
  const t = planTrace('### Rule trace\n| Task | Ids |\n|---|---|\n| 1 | R1 |\n')
  assert.equal(t.present, true)
  assert.equal(t.problems.length, 1)
  assert.equal(t.problems[0].line, 2)
  assert.match(t.problems[0].message, /\| Task \| Rules \|/)
})

test('a header with no separator row after it gives one problem', () => {
  const t = planTrace('### Rule trace\n| Task | Rules |\n| 1 | R1 |\n')
  assert.equal(t.problems.length, 1)
  assert.equal(t.problems[0].line, 3)
})

test('a header is case-sensitive', () => {
  assert.equal(planTrace('### Rule trace\n| task | rules |\n|---|---|\n').problems.length, 1)
})

test('a section with no table gives one problem', () => {
  const t = planTrace('### Rule trace\n\nprose only\n\n### Context\n')
  assert.equal(t.present, true)
  assert.deepEqual(t.rows, [])
  assert.equal(t.problems.length, 1)
  assert.equal(t.problems[0].line, 1)
})

test('the heading is matched trimmed at the end only', () => {
  assert.equal(planTrace('### Rule trace   \n| Task | Rules |\n|---|---|\n').present, true)
  assert.equal(planTrace(' ### Rule trace\n').present, false)
  assert.equal(planTrace('#### Rule trace\n').present, false)
})

test('readings: the three kinds with their text and lines', () => {
  const r = planReadings(PLAN)
  assert.equal(r.present, true)
  assert.equal(r.none, false)
  assert.deepEqual(r.problems, [])
  assert.deepEqual(r.lines, [
    { id: 'R1', kind: 'reading', text: 'the lane counts as one', line: lineOf(PLAN, '- R1 reading: the lane counts as one') },
    { id: 'R2', kind: 'ruling', text: 'merge waits for the index', line: lineOf(PLAN, '- R2 ruling: merge waits for the index') },
    { id: 'R4', kind: 'no task', text: 'covered by S30', line: lineOf(PLAN, '- R4 no task: covered by S30') },
  ])
})

test('- none alone gives none: true', () => {
  const r = planReadings('### Readings\n\nNo rule needs reading.\n\n- none\n')
  assert.deepEqual(r, { present: true, lines: [], none: true, problems: [] })
})

test('- none beside another line is a problem', () => {
  const r = planReadings('### Readings\n- none\n- R1 reading: x\n')
  assert.equal(r.none, false)
  assert.equal(r.problems.length, 1)
  assert.equal(r.problems[0].line, 2)
  assert.deepEqual(r.lines.map((l) => l.id), ['R1'])
})

test('a malformed - line is a problem', () => {
  const r = planReadings('### Readings\n- R5 maybe: x\n- R6 reading:\n- R7 reading: ok\n')
  assert.deepEqual(r.problems.map((p) => p.line), [2, 3])
  assert.deepEqual(r.lines.map((l) => l.id), ['R7'])
})

test('both headings inside a ~~~ fence are not sections', () => {
  const fenced = ['~~~markdown', '### Rule trace', '| Task | Rules |', '|---|---|', '| 1 | R1 |', '### Readings', '- none', '~~~'].join('\n')
  assert.deepEqual(planTrace(fenced), { present: false, rows: [], problems: [] })
  assert.deepEqual(planReadings(fenced), { present: false, lines: [], none: false, problems: [] })
})

test('a fenced line inside a section is not a row or a reading', () => {
  const t = planTrace('### Rule trace\n| Task | Rules |\n|---|---|\n~~~\n| 2 | R2 |\n~~~\n| 1 | R1 |\n')
  assert.deepEqual(t.rows.map((r) => r.task), [1])
  const r = planReadings('### Readings\n~~~\n- bad\n~~~\n- none\n')
  assert.deepEqual(r, { present: true, lines: [], none: true, problems: [] })
})

test('a fenced level-2 heading does not end the section', () => {
  const t = planTrace('### Rule trace\n| Task | Rules |\n|---|---|\n~~~\n## not a heading\n~~~\n| 1 | R1 |\n')
  assert.deepEqual(t.rows.map((r) => r.task), [1])
})

test('a level-4 heading does not end the section', () => {
  const t = planTrace('### Rule trace\n| Task | Rules |\n|---|---|\n#### note\n| 1 | R1 |\n')
  assert.deepEqual(t.rows.map((r) => r.task), [1])
})

test('a plan with neither section gives present: false for both', () => {
  const plan = '# P\n\n### Context\n\n### Task 1: One\n'
  assert.deepEqual(planTrace(plan), { present: false, rows: [], problems: [] })
  assert.deepEqual(planReadings(plan), { present: false, lines: [], none: false, problems: [] })
})

test('non-string input does not throw and reads as empty', () => {
  for (const v of [null, undefined, 42, {}, ['### Rule trace']]) {
    assert.deepEqual(planTrace(v), { present: false, rows: [], problems: [] })
    assert.deepEqual(planReadings(v), { present: false, lines: [], none: false, problems: [] })
  }
})
