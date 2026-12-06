// Carried minors settled by their record or by a later fix wave (S44 Task 3, S31-D20): summaryOf
// moves them out of findings into settled, and summaryRow prints them muted with their evidence.
// Hand-built inputs only (a ledger .superpowers/sdd/x/, not S19's). Every case passes { show: true }.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { summaryOf, paneRows } from '../lib/unit-pane.mjs'
import { carriedMinors } from '../lib/unit-record.mjs'
import { parseDeferred } from '../../core/lib/deferred-records.mjs'

const SHOW = { show: true }
const LEDGER = '.superpowers/sdd/x'
const PROGRESS = LEDGER + '/progress.md'
const ITEM = '.claude/backlog/items/X1-thing.md'
const progress = [
  '# Progress',
  '## Carried minors (deferred)',
  '- task-1: alpha minor',
  '- task-2: beta minor',
  '- task-3: gamma minor',
  '## History',
  'Deferred minors: delta old shape',
].join('\n')
const carried = carriedMinors(progress)
const rec = (id, line, state, path = PROGRESS) => ({ id, item: 'X1', n: 1, what: 'w', line: 1, from: { path, line, backfill: false }, touches: null, rule: null, state, leftBy: [] })
const DISMISSED = { date: '2026-11-27', kind: 'dismissed', reason: 'fixed in abc1234: alpha done' }
const OPEN = { date: '2026-11-27', kind: 'open' }
const over = (r) => r.five.filter((f) => f.overridden).map((f) => f.key)

test('carried fixture: four minors on lines 3, 4, 5 and 7', () => {
  assert.deepEqual(carried.map((c) => [c.task, c.line]), [[1, 3], [2, 4], [3, 5], [null, 7]])
})

test('(a) a minor whose record (same path and line) is dismissed is settled with closedBy, not a finding', () => {
  const r = summaryOf({ kind: 'task', n: 1, carried, records: [rec('X1-D1', 3, DISMISSED)], progressPath: PROGRESS }, SHOW)
  assert.deepEqual(r.findings, [])
  assert.deepEqual(r.settled, [{ text: 'alpha minor', task: 1, line: 3, closedBy: { id: 'X1-D1', state: DISMISSED }, fixWaves: [] }])
  assert.deepEqual(over(r), [])
})

test('(a) the join holds on parseDeferred output (a back-fill from: with a line)', () => {
  const item = [
    '## Deferred',
    '- X1-D1 — alpha minor',
    '  - from: back-fill — `' + PROGRESS + '`:3',
    '  - touches: unknown',
    '  - state: 2026-11-27 — dismissed (fixed in abc1234: alpha done)',
    '- X1-D2 — beta minor',
    '  - from: back-fill — `' + PROGRESS + '`:4',
    '  - touches: unknown',
    '  - state: 2026-11-27 — open',
  ].join('\n')
  const { records, problems } = parseDeferred(item, {})
  assert.deepEqual(problems, [])
  const r = summaryOf({ kind: 'step', carried, records, progressPath: PROGRESS }, SHOW)
  assert.deepEqual(r.settled.map((s) => [s.line, s.closedBy.id, s.closedBy.state.kind]), [[3, 'X1-D1', 'dismissed']])
  assert.deepEqual(r.findings.map((f) => f.line), [4, 5, 7])
})

test('(a) a taken record also closes; the step keeps the unsettled minors as findings', () => {
  const taken = { date: '2026-11-27', kind: 'taken', by: 'S50' }
  const r = summaryOf({ kind: 'step', carried, records: [rec('X1-D2', 4, taken)], progressPath: PROGRESS }, SHOW)
  assert.deepEqual(r.settled.map((s) => [s.line, s.closedBy.id]), [[4, 'X1-D2']])
  assert.deepEqual(r.findings.map((f) => f.line), [3, 5, 7])
  assert.deepEqual(over(r), ['open', 'safe'])
})

test('(b) another path, or an open state, settles nothing', () => {
  for (const records of [[rec('X1-D1', 3, DISMISSED, '.superpowers/sdd/y/progress.md')], [rec('X1-D1', 3, OPEN)], [rec('X1-D1', 4, DISMISSED)]]) {
    const r = summaryOf({ kind: 'task', n: 1, carried, records, progressPath: PROGRESS }, SHOW)
    assert.deepEqual(r.settled, [])
    assert.deepEqual(r.findings.map((f) => f.line), [3])
    assert.deepEqual(over(r), ['open', 'safe'])
  }
})

test('(c) a minor whose task has a fix wave is settled with that wave', () => {
  const fixesByTask = new Map([[2, [{ n: 1, review: 'fix-wave-1-review.md', report: 'fix-wave-1-report.md' }]]])
  const r = summaryOf({ kind: 'task', n: 2, carried, fixesByTask }, SHOW)
  assert.deepEqual(r.findings, [])
  assert.deepEqual(r.settled, [{ text: 'beta minor', task: 2, line: 4, closedBy: null, fixWaves: [{ n: 1, review: 'fix-wave-1-review.md', report: 'fix-wave-1-report.md' }] }])
  assert.deepEqual(over(r), [])
  const empty = summaryOf({ kind: 'task', n: 2, carried, fixesByTask: new Map([[2, []]]) }, SHOW)
  assert.deepEqual(empty.settled, [])
})

test('(d) a task: null minor is never settled by a fix wave, only by its record', () => {
  const fixesByTask = new Map([[1, [{ n: 1, review: null, report: null }]], [2, [{ n: 1, review: null, report: null }]], [3, [{ n: 1, review: null, report: null }]]])
  const r = summaryOf({ kind: 'step', carried, fixesByTask }, SHOW)
  assert.deepEqual(r.findings.map((f) => [f.task, f.line]), [[null, 7]])
  assert.deepEqual(r.settled.map((s) => s.line), [3, 4, 5])
  const closed = summaryOf({ kind: 'step', carried, fixesByTask, records: [rec('X1-D4', 7, DISMISSED)], progressPath: PROGRESS }, SHOW)
  assert.deepEqual(closed.findings, [])
  assert.deepEqual(over(closed), [])
})

const WRITTEN = { did: 'd', found: 'none', differs: 'none', open: 'none', safe: 'none' }
const rowOf = (summary) => paneRows({ root: 'main', itemPath: ITEM, ledgerDir: LEDGER, summary: { summary: summary.kind === 'task' ? { lines: WRITTEN, reviewed: true, file: 'task-' + summary.n + '-review.md' } : WRITTEN, ...summary } }, SHOW).find((r) => r.row === 'summary')

test('(e) settled minors print after the findings, muted, with their evidence and link', () => {
  const fixesByTask = new Map([
    [2, [{ n: 1, review: 'fix-wave-1-review.md', report: 'fix-wave-1-report.md' }]],
    [3, [{ n: 2, review: null, report: 'fix-wave-2-report.md' }]],
  ])
  const row = rowOf({ kind: 'step', carried, records: [rec('X1-D1', 3, DISMISSED)], progressPath: PROGRESS, fixesByTask })
  const tail = row.lines.slice(-4)
  assert.deepEqual(tail.map((l) => [l.text, l.muted, l.link]), [
    ['minor (carried): delta old shape', false, null],
    ['minor (carried, closed: X1-D1 dismissed (fixed in abc1234: alpha done)): alpha minor', true, { root: 'main', path: ITEM }],
    ["minor (carried; fix wave 1 later changed T2's files): beta minor", true, { root: 'main', path: LEDGER + '/fix-wave-1-review.md' }],
    ["minor (carried; fix wave 2 later changed T3's files): gamma minor", true, { root: 'main', path: LEDGER + '/fix-wave-2-report.md' }],
  ])
  const bare = rowOf({ kind: 'task', n: 2, carried, fixesByTask: new Map([[2, [{ n: 3, review: null, report: null }]]]) })
  assert.deepEqual(bare.lines.slice(-1).map((l) => [l.text, l.muted, l.link]), [["minor (carried; fix wave 3 later changed T2's files): beta minor", true, null]])
  const taken = rowOf({ kind: 'task', n: 1, carried, records: [rec('X1-D1', 3, { date: '2026-11-27', kind: 'taken', by: 'S50' })], progressPath: PROGRESS })
  assert.equal(taken.lines.at(-1).text, 'minor (carried, closed: X1-D1 taken by S50): alpha minor')
  const two = rowOf({ kind: 'task', n: 2, carried, fixesByTask: new Map([[2, [{ n: 1, review: null, report: 'fix-wave-1-report.md' }, { n: 2, review: 'fix-wave-2-review.md', report: null }]]]) })
  assert.deepEqual(two.lines.slice(-1).map((l) => [l.text, l.link]), [["minor (carried; fix wave 1 later changed T2's files): beta minor", { root: 'main', path: LEDGER + '/fix-wave-1-report.md' }]])
})

test('(f) an old step (no records, no fixesByTask) prints as before', () => {
  const r = summaryOf({ kind: 'step', carried }, SHOW)
  assert.deepEqual(r.settled, [])
  assert.equal(r.findings.length, 4)
  const row = rowOf({ kind: 'step', carried })
  assert.deepEqual(row.lines.slice(-4).map((l) => [l.text, l.muted]), [
    ['minor (carried): alpha minor', false], ['minor (carried): beta minor', false],
    ['minor (carried): gamma minor', false], ['minor (carried): delta old shape', false],
  ])
})

test('(g) malformed records, progressPath and fixesByTask never throw and settle nothing', () => {
  const bad = [
    { records: 5, fixesByTask: 'x' }, { records: [null, 1, { from: 3 }, { from: { path: PROGRESS, line: 3 }, state: 'dismissed' }], progressPath: 7 },
    { fixesByTask: new Map([[1, 'w']]) }, { fixesByTask: new Map([[1, [null, 3]]]) }, { records: [rec(5, 3, DISMISSED)], progressPath: null },
  ]
  for (const extra of bad) {
    const r = summaryOf({ kind: 'step', carried, ...extra }, SHOW)
    assert.ok(Array.isArray(r.settled))
    assert.ok(Array.isArray(r.findings))
    assert.doesNotThrow(() => rowOf({ kind: 'step', carried, ...extra }))
  }
  assert.deepEqual(summaryOf({ kind: 'step', carried, records: 5, fixesByTask: 'x' }, SHOW).findings.length, 4)
  assert.deepEqual(summaryOf({ kind: 'step', carried, records: [rec('X1-D1', 3, DISMISSED)], progressPath: null }, SHOW).settled, [])
  assert.deepEqual(summaryOf(undefined, SHOW).settled, [])
  assert.deepEqual(summaryOf({ carried }, { show: false }).settled, [])
})
