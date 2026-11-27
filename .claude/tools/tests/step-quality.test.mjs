import { test } from 'node:test'
import assert from 'node:assert/strict'
import { attemptsByTask, reportsLost, branchFindings, survivedOf } from '../lib/step-quality.mjs'

const ATTEMPTS = [
  '## Attempts',
  '',
  '| task | try | kind | fault | prep | why |',
  '|---|---|---|---|---|---|',
  '| T1 | 1 | first | - | - | plan |',
  '| T2 | 1 | first | - | - | plan |',
  '| T2 | 2 | fix | unit | - | review |',
  '',
].join('\n')

test('attemptsByTask counts fix rows and first-pass-clean tasks', () => {
  assert.deepEqual(attemptsByTask(ATTEMPTS), {
    1: { attemptsFix: 0, firstPassClean: 1 },
    2: { attemptsFix: 1, firstPassClean: 0 },
  })
})

test('attemptsByTask is null without an Attempts table and never throws', () => {
  assert.equal(attemptsByTask('## History\n- 2026-11-27 hi\n'), null)
  assert.equal(attemptsByTask(undefined), null)
  assert.equal(attemptsByTask(42), null)
})

test('reportsLost counts T<n> lines by task and every lost report in total', () => {
  const progress = [
    '## History',
    '- 2026-11-27 10:00 T2 report lost: the file was empty',
    '- 2026-11-27 10:05 branch report lost',
    '- 2026-11-27 10:06 T3 fix round 1: done',
    '',
  ].join('\n')
  assert.deepEqual(reportsLost(progress), { byTask: { 2: 1 }, total: 2 })
})

test('reportsLost gives empty counts on bad input', () => {
  assert.deepEqual(reportsLost(''), { byTask: {}, total: 0 })
  assert.deepEqual(reportsLost(null), { byTask: {}, total: 0 })
})

const REVIEW = [
  '# Branch review',
  '',
  '## Findings',
  '### Important',
  '- T2: x',
  '### Minor',
  '- a finding naming `.claude/tools/lib/a.mjs`',
  '- carried from task-1 review',
  '',
].join('\n')

test('branchFindings gives severity, known, tasks and by', () => {
  const r = branchFindings(REVIEW, { taskNums: [1, 2, 3], fileTasks: { '.claude/tools/lib/a.mjs': [3] } })
  assert.equal(r.read, true)
  assert.equal(r.findings.length, 3)
  assert.deepEqual(r.findings[0], { severity: 'important', known: false, tasks: [2], by: 'named' })
  assert.deepEqual(r.findings[1], { severity: 'minor', known: false, tasks: [3], by: 'path' })
  assert.deepEqual(r.findings[2], { severity: 'minor', known: true, tasks: [1], by: 'named' })
})

test('branchFindings: unattributable finding is by none; path match by suffix', () => {
  const text = '## Findings\n### Minor\n- nothing to name here\n- see lib/a.mjs for it\n'
  const r = branchFindings(text, { taskNums: [1], fileTasks: { '.claude/tools/lib/a.mjs': [1] } })
  assert.deepEqual(r.findings.map((f) => [f.by, f.tasks]), [['none', []], ['path', [1]]])
})

test('branchFindings drops null-severity findings', () => {
  const text = '## Findings\n- no severity here\n- critical: broken thing\n'
  const r = branchFindings(text, { taskNums: [], fileTasks: {} })
  assert.deepEqual(r.findings.map((f) => f.severity), ['critical'])
})

test('branchFindings is null for blank text and survives bad options', () => {
  assert.equal(branchFindings('', { taskNums: [1], fileTasks: {} }), null)
  assert.equal(branchFindings('   \n', {}), null)
  assert.equal(branchFindings(undefined, undefined), null)
  const r = branchFindings(REVIEW, undefined)
  assert.equal(r.findings.length, 3)
  assert.equal(r.findings[0].by, 'none')
})

test('survivedOf reads an integer, a list, none and a table row', () => {
  assert.equal(survivedOf('survived: 3'), 3)
  assert.equal(survivedOf('- **survived:** [A2, B1]'), 2)
  assert.equal(survivedOf('survived: none'), 0)
  assert.equal(survivedOf('| survived | 11 |'), 11)
  assert.equal(survivedOf('- `survived`: A2, B1, C3'), 3)
  assert.equal(survivedOf('SURVIVED: []'), 0)
  assert.equal(survivedOf('**survived:** 0'), 0)
})

test('survivedOf is null for anything else', () => {
  assert.equal(survivedOf('survived: see above'), null)
  assert.equal(survivedOf(''), null)
  assert.equal(survivedOf(undefined), null)
  assert.equal(survivedOf('no such line'), null)
})
