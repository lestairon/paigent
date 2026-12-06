import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deriveLedger } from '../../core/lib/ledger-derive.mjs'
import { readAttempts, readSuperseded } from '../../core/lib/ledger-blocks.mjs'

const SUMMARY = ['## Summary', 'did: a', 'found: b', 'differs: none', 'open: none', 'safe: none']
const A = 'aaaaaaa'
const B = 'bbbbbbb'
const C = 'ccccccc'
const D = 'ddddddd'
const pass = ({ range = `${A}..${B}`, verdict = 'approved', fault = '—', why = 'approved, fine', exit = 0, heading = '# Task review', extra = [] } = {}) =>
  [heading, '', `full check: EXIT=${exit}`, 'amend: none', ...extra, '', `range: ${range}`, `verdict: ${verdict}`, `fault: ${fault}`, `why: ${why}`, '', ...SUMMARY, ''].join('\n')

const plan = (n, supersededBy = {}) =>
  ['# Plan', '', '## Global Constraints', ''].concat(
    ...Array.from({ length: n }, (_, i) => {
      const k = i + 1
      const s = supersededBy[k] ? [`**Superseded by:** ${supersededBy[k].map((m) => `Task ${m}`).join(', ')}`, ''] : []
      return [`### Task ${k}: t${k}`, '', ...s, '**Files:** x', '- [ ] Commit', '']
    }),
  ).join('\n')

const cost = (rows) =>
  ['## Cost', '| step | agent | model | tokens | duration |', '|---|---|---|---|---|',
    ...rows.map(([step, model]) => `| ${step} | implementer | ${model} | 1 | 1 s |`), ''].join('\n')

const derive = (o) => deriveLedger({ planText: plan(2), reviews: new Map(), preps: new Set(), progress: null, ...o })

test('an approved first pass gives a complete line and a first row', () => {
  const r = derive({ reviews: new Map([[1, pass()]]) })
  assert.deepEqual(r.problems, [])
  assert.deepEqual(r.taskLines, [`Task 1: complete (commits ${A}..${B}, review approved: task-1-review.md)`])
  assert.deepEqual(r.rows, ['| T1 | 1 | first | — |  | approved, fine (task-1-review.md) |'])
})

test('a task without a review file is skipped', () => {
  const r = derive({ reviews: new Map([[2, pass()]]) })
  assert.equal(r.taskLines.length, 1)
  assert.ok(r.taskLines[0].startsWith('Task 2:'))
})

test('complete uses the first pass base and the tip of the first approved pass with exit 0', () => {
  const text = [
    pass({ range: `${A}..${B}`, verdict: 'changes_requested', fault: 'unit', why: 'wrong' }),
    pass({ range: `${B}..${C}`, heading: '## Re-review 1' }),
    pass({ range: `${C}..${D}`, heading: '## Re-review 2' }),
  ].join('\n')
  const r = derive({ reviews: new Map([[1, text]]) })
  assert.deepEqual(r.taskLines, [`Task 1: complete (commits ${A}..${C}, review approved: task-1-review.md)`])
  assert.deepEqual(r.rows.map((x) => x.split('|')[2].trim() + x.split('|')[3].trim()), ['1first', '2fix', '3fix'])
})

test('a task with no approved pass at exit 0 gets no complete line', () => {
  const r = derive({ reviews: new Map([[1, pass({ verdict: 'changes_requested', fault: 'unit', why: 'no' })]]) })
  assert.deepEqual(r.taskLines, [])
  assert.equal(r.rows.length, 1)
})

test('a check line with trailing text, as in the ledger own task-1-review.md, reads clean', () => {
  const text = pass().replace('full check: EXIT=0', 'full check: EXIT=0 (node --test 1689 pass 0 fail; backlog-check clean)')
  const r = derive({ reviews: new Map([[1, text]]) })
  assert.deepEqual(r.problems, [])
  assert.equal(r.taskLines.length, 1)
  assert.equal(r.rows.length, 1)
})

test('approved over a failing full check records the fault and says so in why', () => {
  const a = derive({ reviews: new Map([[1, pass({ exit: 1, why: 'flaky test' })]]) })
  assert.deepEqual(a.rows, ['| T1 | 1 | first | unit |  | approved over EXIT=1; flaky test (task-1-review.md) |'])
  assert.deepEqual(a.taskLines, [])
  const b = derive({ reviews: new Map([[1, pass({ exit: 2, fault: 'context', why: 'x' })]]) })
  assert.ok(b.rows[0].includes('| context |'))
})

test('a changes_requested pass keeps its fault', () => {
  const r = derive({ reviews: new Map([[1, pass({ verdict: 'changes_requested', fault: 'input', why: 'bad brief' })]]) })
  assert.ok(r.rows[0].startsWith('| T1 | 1 | first | input |  | bad brief'))
})

const three = [
  pass({ verdict: 'changes_requested', fault: 'unit', why: 'one' }),
  pass({ verdict: 'changes_requested', fault: 'unit', why: 'two', heading: '## Re-review 1' }),
  pass({ heading: '## Re-review 2' }),
].join('\n')
const kinds = (r) => r.rows.map((x) => x.split('|')[3].trim())

test('escalate: the fix row model has a higher tier than the previous try', () => {
  const progress = cost([['T1', 'haiku'], ['T1 fix 1', 'sonnet'], ['T1 fix 2', 'opus']])
  assert.deepEqual(kinds(derive({ reviews: new Map([[1, three]]), progress })), ['first', 'escalate', 'escalate'])
})

test('no escalate on the same tier, a lower tier, an unknown model or a missing row', () => {
  const same = cost([['T1', 'sonnet'], ['T1 fix 1', 'sonnet'], ['T1 fix 2', 'sonnet']])
  assert.deepEqual(kinds(derive({ reviews: new Map([[1, three]]), progress: same })), ['first', 'fix', 'fix'])
  const down = cost([['T1', 'opus'], ['T1 fix 1', 'sonnet']])
  assert.deepEqual(kinds(derive({ reviews: new Map([[1, three]]), progress: down })), ['first', 'fix', 'fix'])
  const unknown = cost([['T1', 'haiku'], ['T1 fix 1', 'gpt-9']])
  assert.deepEqual(kinds(derive({ reviews: new Map([[1, three]]), progress: unknown })), ['first', 'fix', 'fix'])
  assert.deepEqual(kinds(derive({ reviews: new Map([[1, three]]), progress: null })), ['first', 'fix', 'fix'])
})

test('a pass under a fix wave heading never escalates', () => {
  const text = [pass({ verdict: 'changes_requested', fault: 'unit', why: 'one' }), pass({ heading: '## Fix wave 1 re-review' })].join('\n')
  const progress = cost([['T1', 'haiku'], ['T1 fix 1', 'opus']])
  assert.deepEqual(kinds(derive({ reviews: new Map([[1, text]]), progress })), ['first', 'fix'])
})

const five = Array.from({ length: 5 }, (_, i) =>
  i === 4 ? pass({ heading: '## Re-review 4' }) : pass({ verdict: 'changes_requested', fault: 'unit', why: `w${i}`, heading: i === 0 ? '# t' : `## Re-review ${i}` })).join('\n')
const history = (...lines) => ['## History', ...lines.map((l) => `- 2026-11-28 ${l}`), ''].join('\n')

test('re-specify: try 5 with a T<n> re-specify: history line', () => {
  const r = derive({ reviews: new Map([[1, five]]), progress: history('T1 re-specify: brief rewritten') })
  assert.deepEqual(kinds(r), ['first', 'fix', 'fix', 'fix', 're-specify'])
  const none = derive({ reviews: new Map([[1, five]]), progress: history('T1 re-specified earlier', 'T2 re-specify: other task') })
  assert.deepEqual(kinds(none), ['first', 'fix', 'fix', 'fix', 'fix'])
  const t10 = derive({ reviews: new Map([[1, five]]), progress: history('T10 re-specify: x') })
  assert.equal(kinds(t10)[4], 'fix')
})

test('a superseded task gets its line, its passes and a split row', () => {
  const r = deriveLedger({
    planText: plan(4, { 2: [3, 4] }), preps: new Set(), progress: null,
    reviews: new Map([[1, pass()], [2, pass({ verdict: 'changes_requested', fault: 'input', why: 'wrong shape' })], [3, pass()], [4, pass()]]),
  })
  assert.deepEqual(r.problems, [])
  assert.deepEqual(r.taskLines.map((l) => l.split(':')[0]), ['Task 1', 'Task 2', 'Task 3', 'Task 4'])
  assert.equal(r.taskLines[1], 'Task 2: superseded by 3, 4')
  assert.deepEqual(r.rows.map((x) => x.split('|').slice(1, 4).map((c) => c.trim()).join(' ')), ['T1 1 first', 'T2 1 first', 'T2 2 split', 'T3 1 first', 'T4 1 first'])
  assert.equal(r.rows[2], '| T2 | 2 | split | — |  | superseded by 3, 4 |')
  assert.deepEqual([...readSuperseded(r.taskLines.join('\n'))], [[2, [3, 4]]])
})

test('successors run directly after the superseded task, even when numbered later', () => {
  const r = deriveLedger({
    planText: plan(4, { 1: [4] }), preps: new Set(), progress: null,
    reviews: new Map([[1, pass()], [2, pass()], [3, pass()], [4, pass()]]),
  })
  assert.deepEqual(r.taskLines.map((l) => l.split(':')[0]), ['Task 1', 'Task 4', 'Task 2', 'Task 3'])
})

test('a superseded task without a review still gets its line and no row', () => {
  const r = deriveLedger({ planText: plan(3, { 1: [2, 3] }), reviews: new Map([[2, pass()], [3, pass()]]), preps: new Set(), progress: null })
  assert.equal(r.taskLines[0], 'Task 1: superseded by 2, 3')
  assert.deepEqual(r.rows.map((x) => x.split('|')[1].trim()), ['T2', 'T3'])
})

test('a Superseded by line that is not the first line of the section is not read', () => {
  const planText = ['# P', '### Task 1: a', '**Files:** x', '', '**Superseded by:** Task 2', '- [ ] Commit', '### Task 2: b', '**Files:** x', '- [ ] Commit'].join('\n')
  const r = deriveLedger({ planText, reviews: new Map([[1, pass()]]), preps: new Set(), progress: null })
  assert.ok(r.taskLines[0].startsWith('Task 1: complete'))
})

const twoTasks = (r1, r2, extra = {}) => derive({ reviews: new Map([[1, r1], [2, r2]]), preps: new Set([2]), ...extra })
const prepOf = (r, rowStart) => r.rows.find((x) => x.startsWith(rowStart)).split('|')[5].trim()

test('prep used: the writer had one clean pass', () => {
  assert.equal(prepOf(twoTasks(pass(), pass()), '| T2 | 1'), 'used')
})

test('prep stale: the writer had more than one pass before any fix wave', () => {
  const writer = [pass({ verdict: 'changes_requested', fault: 'unit', why: 'x' }), pass({ heading: '## Re-review 1' })].join('\n')
  assert.equal(prepOf(twoTasks(writer, pass()), '| T2 | 1'), 'stale')
})

test('prep stale: the writer first pass has a note finding', () => {
  const writer = pass({ extra: ['- note PASS_BLOCK: wrong line — check: soft'] })
  assert.equal(prepOf(twoTasks(writer, pass()), '| T2 | 1'), 'stale')
})

test('a later fix wave pass of the writer does not turn a used note stale', () => {
  const writer = [pass(), pass({ heading: '## Fix wave 1 re-review', range: `${B}..${C}` })].join('\n')
  assert.equal(prepOf(twoTasks(writer, pass()), '| T2 | 1'), 'used')
})

test('prep discarded: a History line says so, and beats stale', () => {
  const writer = pass({ extra: ['- note x: y — check: soft'] })
  const r = twoTasks(writer, pass(), { progress: history('T2 prep discarded: wrong approach') })
  assert.equal(prepOf(r, '| T2 | 1'), 'discarded')
  const other = twoTasks(pass(), pass(), { progress: history('T20 prep discarded') })
  assert.equal(prepOf(other, '| T2 | 1'), 'used')
})

test('prep is filled only on try 1 and only when the note exists', () => {
  const two = [pass({ verdict: 'changes_requested', fault: 'unit', why: 'x' }), pass({ heading: '## Re-review 1' })].join('\n')
  const r = twoTasks(pass(), two)
  assert.deepEqual(r.rows.filter((x) => x.startsWith('| T2')).map((x) => x.split('|')[5].trim()), ['used', ''])
  const none = derive({ reviews: new Map([[1, pass()], [2, pass()]]), preps: new Set() })
  assert.equal(prepOf(none, '| T2 | 1'), '')
})

test('the writer of a note is the task before it in run order', () => {
  const r = deriveLedger({
    planText: plan(3, { 1: [3] }), preps: new Set([3]), progress: null,
    reviews: new Map([[1, pass()], [2, pass()], [3, pass()]]),
  })
  assert.equal(prepOf(r, '| T3 | 1'), 'used')
  const stale = deriveLedger({
    planText: plan(3, { 1: [3] }), preps: new Set([3]), progress: null,
    reviews: new Map([[1, pass({ extra: ['- note x: y — check: soft'] })], [2, pass()], [3, pass()]]),
  })
  assert.equal(prepOf(stale, '| T3 | 1'), 'stale')
})

test('every readPasses problem becomes a problem with the file, and no lines are produced', () => {
  const bad = pass().replace('verdict: approved', 'verdict: maybe')
  const r = derive({ reviews: new Map([[1, pass()], [2, bad]]) })
  assert.deepEqual(r.problems, [{ file: 'task-2-review.md', message: 'pass 1: verdict "maybe" is not approved or changes_requested' }])
  assert.deepEqual(r.taskLines, [])
  assert.deepEqual(r.rows, [])
  const empty = derive({ reviews: new Map([[1, '']]) })
  assert.deepEqual(empty.problems, [{ file: 'task-1-review.md', message: 'no review pass' }])
})

test('a review for a task not in the plan is a problem', () => {
  const r = derive({ reviews: new Map([[1, pass()], [9, pass()]]) })
  assert.deepEqual(r.problems, [{ file: 'task-9-review.md', message: 'task 9 is not in the plan' }])
  assert.deepEqual(r.rows, [])
})

test('every produced row and superseded line reads back', () => {
  const r = deriveLedger({
    planText: plan(3, { 2: [3] }), preps: new Set([2]), progress: null,
    reviews: new Map([[1, pass()], [2, pass({ verdict: 'changes_requested', fault: 'context', why: 'x' })], [3, pass({ exit: 1 })]]),
  })
  const table = ['| task | try | kind | fault | prep | why |', '|---|---|---|---|---|---|', ...r.rows].join('\n')
  const got = readAttempts(table)
  assert.equal(got.unreadable, 0)
  assert.deepEqual(got.rows.map((x) => [x.task, x.try, x.kind, x.fault, x.prep]), [
    [1, 1, 'first', null, null], [2, 1, 'first', 'context', 'used'], [2, 2, 'split', null, null], [3, 1, 'first', 'unit', null],
  ])
  assert.deepEqual([...readSuperseded(r.taskLines.join('\n'))], [[2, [3]]])
})

test('bad inputs return empty lists and never throw', () => {
  const empty = { taskLines: [], rows: [], problems: [] }
  assert.deepEqual(deriveLedger(), empty)
  assert.deepEqual(deriveLedger(null), empty)
  assert.deepEqual(deriveLedger({ planText: 42 }), empty)
  assert.deepEqual(deriveLedger({ planText: plan(1), reviews: 'x', preps: 3, progress: 7 }), empty)
  assert.deepEqual(deriveLedger({ planText: plan(1), reviews: new Map([[1, null]]) }).problems, [{ file: 'task-1-review.md', message: 'no review pass' }])
})
