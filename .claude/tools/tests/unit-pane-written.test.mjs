// The summary row only where a written summary exists (S48 Task 3, S31-D7): hasWrittenSummary per
// kind, and paneRows giving the summary row no lines when there is none. Hand-built inputs only.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hasWrittenSummary, paneRows, paneText } from '../lib/unit-pane.mjs'
import { carriedMinors } from '../lib/unit-record.mjs'

const ON = { show: true }
const OFF = { show: false }
const LEDGER = '.superpowers/sdd/x'
const ITEM = '.claude/backlog/items/X1-thing.md'
const ORDER = ['name', 'summary', 'ladder', 'changed', 'safe', 'history', 'deferred', 'links']
const BLANK = { did: null, found: null, differs: null, open: null, safe: null }
const WRITTEN = { did: 'x', found: null, differs: null, open: null, safe: null }
const taskOf = (lines) => ({ kind: 'task', n: 1, summary: { lines, reviewed: true, file: 'task-1-review.md' } })
const carried = carriedMinors(['## Carried minors (deferred)', '- task-1: alpha minor'].join('\n'))
const rowOf = (rows, name) => rows.find((r) => r.row === name)

test('hasWrittenSummary: a task is judged on its summary.lines', () => {
  assert.equal(hasWrittenSummary(taskOf(WRITTEN)), true)
  assert.equal(hasWrittenSummary({ kind: 'task', summary: null }), false)
  assert.equal(hasWrittenSummary(taskOf(BLANK)), false)
  assert.equal(hasWrittenSummary(taskOf({ did: '  ', found: '', differs: null, open: '\n', safe: 5 })), false)
  assert.equal(hasWrittenSummary(taskOf({ ...BLANK, safe: 'none' })), true)
})

test('hasWrittenSummary: a step is judged on its own summary, else on its children', () => {
  assert.equal(hasWrittenSummary({ kind: 'step', summary: WRITTEN }), true)
  assert.equal(hasWrittenSummary({ kind: 'step', summary: null }), false)
  assert.equal(hasWrittenSummary({ kind: 'step', summary: null, childSummaries: [] }), false)
  assert.equal(hasWrittenSummary({ kind: 'step', summary: BLANK }), false)
  const kids = [{ id: 'S1', summary: null }, { id: 'S2', summary: { did: 'y' } }]
  assert.equal(hasWrittenSummary({ kind: 'step', summary: null, childSummaries: kids }), true)
  assert.equal(hasWrittenSummary({ kind: 'step', summary: null, childSummaries: [kids[0]] }), false)
})

test('hasWrittenSummary: a child counts by its lines object when it has one, else by its own keys', () => {
  const byLines = { id: 'T1', summary: { lines: WRITTEN, reviewed: true } }
  assert.equal(hasWrittenSummary({ kind: 'step', summary: null, childSummaries: [byLines] }), true)
  const emptyLines = { id: 'T1', summary: { lines: BLANK } }
  assert.equal(hasWrittenSummary({ kind: 'step', summary: null, childSummaries: [emptyLines] }), false)
})

test('hasWrittenSummary: a criterion and an idea count only through a child summary', () => {
  for (const kind of ['criterion', 'idea']) {
    assert.equal(hasWrittenSummary({ kind }), false)
    assert.equal(hasWrittenSummary({ kind, childSummaries: [{ id: 'S1', summary: null }] }), false)
    assert.equal(hasWrittenSummary({ kind, childSummaries: [{ id: 'S1', summary: { did: 'y' } }] }), true)
  }
})

test('hasWrittenSummary: anything else is false and never throws', () => {
  for (const x of [undefined, null, 5, 'x', [], {}, { kind: 'part' }, { kind: 'task', summary: { lines: 'x' } }, { kind: 'step', childSummaries: 'x' }]) {
    assert.equal(hasWrittenSummary(x), false)
  }
})

const record = (summary) => ({
  id: 'X1/T1', kind: 'task', title: 'Alpha', root: 'main', itemPath: ITEM, ledgerDir: LEDGER, summary,
})

test('paneRows: a task with no summary and a carried minor has a summary row with no lines', () => {
  const rows = paneRows(record({ kind: 'task', n: 1, summary: null, carried }), ON)
  assert.deepEqual(rows.map((r) => r.row), ORDER)
  assert.deepEqual(rowOf(rows, 'summary').lines, [])
  assert.equal(rowOf(rows, 'summary').label, 'summary')
})

test('paneRows: the same task with a written summary starts its lines with did', () => {
  const rows = paneRows(record({ ...taskOf({ did: 'built it', found: 'none', differs: 'none', open: 'none', safe: 'none' }), carried }), ON)
  assert.deepEqual(rows.map((r) => r.row), ORDER)
  const lines = rowOf(rows, 'summary').lines.map((l) => l.text)
  assert.ok(lines[0].startsWith('did: '))
  assert.ok(lines.includes('minor (carried): alpha minor'))
})

test('paneRows: show false on a step with no summary is still the one notice line', () => {
  const rows = paneRows({ id: 'X1', kind: 'step', summary: { kind: 'step', summary: null } }, OFF)
  const lines = rowOf(rows, 'summary').lines
  assert.equal(lines.length, 1)
  assert.ok(lines[0].text.startsWith('summary row hidden'))
})

test('paneText: the no-summary task prints the summary label with no line under it', () => {
  const text = paneText(paneRows(record({ kind: 'task', n: 1, summary: null, carried }), ON))
  const out = text.split('\n')
  const at = out.indexOf('summary')
  assert.ok(at >= 0)
  assert.ok(!out[at + 1].startsWith('  '), out[at + 1])
})
