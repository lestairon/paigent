import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rebuildProgress, rebuildLedger } from '../../core/lib/ledger-rebuild.mjs'
import { ATTEMPTS_HEADER, readAttempts, readSuperseded } from '../../core/lib/ledger-blocks.mjs'

const HEAD = ['| task | try | kind | fault | prep | why |', '|---|---|---|---|---|---|']
const COST = ['## Cost', '| step | agent | model | tokens | duration |', '|---|---|---|---|---|', '| plan | planner | opus | 1 | 1 s |', '| T1 | implementer | sonnet | 1 | 1 s |']
const ROW1 = '| T1 | 1 | first | — |  | fine (task-1-review.md) |'
const ROW2 = '| T2 | 1 | first | — | used | fine (task-2-review.md) |'
const TL1 = 'Task 1: complete (commits aaaaaaa..bbbbbbb, review approved: task-1-review.md)'
const TL2 = 'Task 2: superseded by 3, 4'

// every block, an old Task line, an old Attempts table, a deferred "- Task 3:" line
const FULL = [
  '# Ledger', '', ...COST, '', 'Task 1: complete (commits 1111111..2222222, review approved: task-1-review.md)', '',
  '## Pre-flight scan', '- clean', '',
  '## Attempts', ...HEAD, '| T1 | 1 | first | — |  | old (task-1-review.md) |', '',
  '## Summary', 'did: a', '',
  '## History', '- 2026-11-28 10:00 T1 note: x (src)', '',
  '## Measures', '- text in force: abc1234', '',
  '## Carried minors (deferred)', '- Task 3: a deferred minor stays', '',
].join('\n')

const D = { taskLines: [TL1, TL2], rows: [ROW1, ROW2] }
const lines = (t) => t.split('\n')
const strip = (text) => {
  const l = lines(text)
  const h = l.findIndex((x) => ATTEMPTS_HEADER.test(x))
  let end = h === -1 ? h : h + 1
  while (h !== -1 && end < l.length && l[end].startsWith('|')) end++
  return l.filter((x, i) => !(h !== -1 && i >= h && i < end) && !/^Task \d+: /.test(x))
}

test('the Task lines of the Cost block are replaced where the first one was', () => {
  const r = rebuildProgress(FULL, D)
  assert.equal(r.error, undefined)
  const l = lines(r.text)
  const at = l.indexOf(TL1)
  assert.equal(l[at + 1], TL2)
  assert.equal(l[at - 1], '')
  assert.equal(l.filter((x) => /^Task 1: /.test(x)).length, 1)
  assert.ok(!r.text.includes('1111111..2222222'))
})

test('bulleted and scattered Task lines in the Cost block are all removed, later blocks keep theirs', () => {
  const text = ['## Cost', '| step | agent | model | tokens | duration |', '|---|---|---|---|---|', '', '- Task 1: complete (commits 1111111..2222222, x)', 'note', 'Task 2: superseded by 3', '', '## Carried minors (deferred)', '- Task 3: keep', ''].join('\n')
  const l = lines(rebuildProgress(text, { taskLines: [TL1], rows: [] }).text)
  assert.deepEqual(l.filter((x) => /Task \d+: /.test(x)), [TL1, '- Task 3: keep'])
  assert.ok(l.includes('note'))
})

test('a ledger without a ## Cost heading is read from the cost table header', () => {
  const text = ['| step | agent | model | tokens | duration |', '|---|---|---|---|---|', '| T1 | implementer | sonnet | 1 | 1 s |', '', 'Task 1: complete (commits 1111111..2222222, x)', ''].join('\n')
  const l = lines(rebuildProgress(text, { taskLines: [TL1], rows: [] }).text)
  assert.deepEqual(l.filter((x) => /^Task /.test(x)), [TL1])
})

test('with no old Task line the new ones go after the cost table, a blank line before and one after when needed', () => {
  const text = [...COST, '## Summary', 'did: a', ''].join('\n')
  const r = rebuildProgress(text, { taskLines: [TL1, TL2], rows: [] })
  assert.deepEqual(lines(r.text).slice(COST.length - 1, COST.length + 5), [COST[COST.length - 1], '', TL1, TL2, '', '## Summary'])
  const blank = [...COST, '', '## Summary', ''].join('\n')
  assert.deepEqual(lines(rebuildProgress(blank, { taskLines: [TL1], rows: [] }).text).slice(COST.length - 1, COST.length + 4), [COST[COST.length - 1], '', TL1, '', '## Summary'])
})

test('no cost table and no old Task line with task lines to place is an error; with none it is not', () => {
  assert.deepEqual(rebuildProgress('# Ledger\n', { taskLines: [TL1], rows: [] }), { error: 'no cost table to place the Task lines after' })
  assert.equal(rebuildProgress('# Ledger\n', { taskLines: [], rows: [] }).error, undefined)
})

test('the Attempts table is replaced by the two header lines and the rows', () => {
  const l = lines(rebuildProgress(FULL, D).text)
  const h = l.findIndex((x) => ATTEMPTS_HEADER.test(x))
  assert.deepEqual(l.slice(h, h + 5), [...HEAD, ROW1, ROW2, ''])
  assert.ok(!l.some((x) => x.includes('old (task-1-review.md)')))
})

test('an Attempts heading without a table gets the table under its last filled line', () => {
  const text = [...COST, '', '## Attempts', 'none yet', '', '## Summary', 'did: a', ''].join('\n')
  const l = lines(rebuildProgress(text, { taskLines: [], rows: [ROW1] }).text)
  const at = l.indexOf('## Attempts')
  assert.deepEqual(l.slice(at, at + 7), ['## Attempts', 'none yet', ...HEAD, ROW1, '', '## Summary'])
})

test('a missing Attempts heading is added where the block order puts it', () => {
  const text = [...COST, '', '## Pre-flight scan', '- clean', '', '## Summary', 'did: a', ''].join('\n')
  const l = lines(rebuildProgress(text, { taskLines: [], rows: [ROW1] }).text)
  const at = l.indexOf('## Attempts')
  assert.ok(at > l.indexOf('## Pre-flight scan') && at < l.indexOf('## Summary'))
  assert.deepEqual(l.slice(at, at + 6), ['## Attempts', ...HEAD, ROW1, '', '## Summary'])
})

test('no rows and no Attempts heading adds nothing', () => {
  const text = [...COST, '', '## Summary', 'did: a', ''].join('\n')
  const r = rebuildProgress(text, { taskLines: [], rows: [] })
  assert.equal(r.text, text)
})

test('every line outside the Task lines and the Attempts table is unchanged and in order', () => {
  const r = rebuildProgress(FULL, D)
  assert.deepEqual(strip(r.text), strip(FULL))
  assert.ok(r.text.includes('- Task 3: a deferred minor stays'))
})

test('rebuilding a rebuilt ledger changes nothing', () => {
  const once = rebuildProgress(FULL, D).text
  assert.equal(rebuildProgress(once, D).text, once)
  const bare = [...COST, '## Summary', 'did: a', ''].join('\n')
  const first = rebuildProgress(bare, D).text
  assert.equal(rebuildProgress(first, D).text, first)
})

test('the result reads back with the ledger readers', () => {
  const { text } = rebuildProgress(FULL, D)
  const a = readAttempts(text)
  assert.equal(a.rows.length, 2)
  assert.equal(a.unreadable, 0)
  assert.deepEqual(readSuperseded(text).get(2), [3, 4])
  for (const l of D.taskLines) assert.ok(lines(text).includes(l))
})

test('a row the reader cannot read is a read-back error', () => {
  const r = rebuildProgress(FULL, { taskLines: [TL1], rows: ['| T1 | 1 | nonsense | — |  | x |'] })
  assert.equal(r.text, undefined)
  assert.ok(r.error.startsWith('read-back: '))
})

test('a Task line or row with a line break is refused', () => {
  assert.ok(rebuildProgress(FULL, { taskLines: ['Task 1: a\nb'], rows: [] }).error)
  assert.ok(rebuildProgress(FULL, { taskLines: [], rows: ['x\ny'] }).error)
})

test('bad input gives an error and never throws', () => {
  for (const bad of [[null, {}], [undefined, undefined], [5, D], [FULL, null], [FULL, {}], [FULL, { taskLines: 'x', rows: [] }]]) {
    const r = rebuildProgress(...bad)
    assert.equal(typeof r.error, 'string')
    assert.equal(r.text, undefined)
  }
  for (const bad of [undefined, null, {}, { planText: 'x' }, { planText: '', progress: FULL, reviews: new Map(), preps: new Set() }, { planText: 'x', progress: FULL, reviews: {}, preps: new Set() }]) {
    assert.equal(typeof rebuildLedger(bad).error, 'string')
  }
})

const PLAN = ['# Plan', '', '## Global Constraints', '', '### Task 1: t', '', '**Files:** x', '- [ ] Commit', ''].join('\n')
const REVIEW = [
  '# Task 1 review (S39, commit range 00b6cd1..21acaf8)', '', 'full check: EXIT=0', '', 'amend: none (single-task plan)', '',
  'range: 00b6cd1..21acaf8', 'verdict: approved', 'fault: —', 'why: approved first review, no findings', '',
  '## Summary', 'did: a', 'found: b', 'differs: none', 'open: none', 'safe: none', '',
].join('\n')
const S39 = [
  '# Ledger', '', '## Cost', '| step | agent | model | tokens | duration |', '|---|---|---|---|---|',
  '| plan | planner | opus | 120897 | 390 s |', '| T1 | implementer | sonnet | 32468 | 37 s |', '| T1 review | reviewer | opus | 45139 | 46 s |', '',
  'Task 1: complete (commits 00b6cd1..21acaf8, review approved: task-1-review.md)', '',
  '## Pre-flight scan', '- clean', '',
  '## Attempts', ...HEAD, '| T1 | 1 | first | — |  | approved first review, no findings (task-1-review.md) (task-1-review.md) |', '',
  '## Summary', 'did: a', '', '## History', '', '## Measures', '- text in force: abc1234', '',
].join('\n')

test('rebuildLedger on an S39-shaped ledger gives S39 Task line and row', () => {
  const r = rebuildLedger({ planText: PLAN, reviews: new Map([[1, REVIEW]]), preps: new Set(), progress: S39 })
  assert.equal(r.error, undefined)
  const l = lines(r.text)
  assert.deepEqual(l.filter((x) => /^Task \d+: /.test(x)), ['Task 1: complete (commits 00b6cd1..21acaf8, review approved: task-1-review.md)'])
  assert.deepEqual(l.filter((x) => /^\| T1 \| 1 \|/.test(x)), ['| T1 | 1 | first | — |  | approved first review, no findings (task-1-review.md) |'])
  assert.equal(rebuildLedger({ planText: PLAN, reviews: new Map([[1, REVIEW]]), preps: new Set(), progress: r.text }).text, r.text)
})

test('rebuildLedger refuses on a problem, naming the file, and writes nothing', () => {
  const before = S39
  const one = rebuildLedger({ planText: PLAN, reviews: new Map([[1, REVIEW], [5, REVIEW]]), preps: new Set(), progress: S39 })
  assert.deepEqual(one, { error: 'task-5-review.md: task 5 is not in the plan' })
  const two = rebuildLedger({ planText: PLAN, reviews: new Map([[5, REVIEW], [6, REVIEW]]), preps: new Set(), progress: S39 })
  assert.deepEqual(two, { error: 'task-5-review.md: task 5 is not in the plan (and 1 more)' })
  const bad = rebuildLedger({ planText: PLAN, reviews: new Map([[1, '# Task 1 review\n']]), preps: new Set(), progress: S39 })
  assert.ok(bad.error.startsWith('task-1-review.md: '))
  assert.equal(bad.text, undefined)
  assert.equal(S39, before)
})
