// Unit tests of the assembled summary row (S31 Task 5, spec 7.2): summaryOf on Task 1's fixtures
// (tests/fixtures/unit/old: S19's shape; tests/fixtures/unit/new: S27's shape) and hand-built
// inputs. Every case but the hidden one passes { show: true }, so the tests hold whichever value
// SUMMARY_ROW has.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { summaryOf } from '../lib/unit-pane.mjs'
import { readReview, readSummary, taskSummary, itemSections, carriedMinors } from '../lib/unit-record.mjs'

const dir = new URL('./fixtures/unit/', import.meta.url)
const read = (name) => readFileSync(new URL(name, dir), 'utf8')
const newProgress = read('new/progress.md')
const oldProgress = read('old/progress.md')
const item = itemSections(read('item.md'))
const newFiles = new Map(['task-1-review.md', 'task-1-report.md', 'task-2-report.md', 'branch-review.md'].map((f) => [f, read('new/' + f)]))
const SHOW = { show: true }
const texts = (r) => Object.fromEntries(r.five.map((f) => [f.key, f.text]))
const over = (r) => Object.fromEntries(r.five.map((f) => [f.key, f.overridden]))
const NONE_OVER = { did: false, found: false, differs: false, open: false, safe: false }
const OPEN_SAFE = { did: false, found: false, differs: false, open: true, safe: true }

test('summary: a task with a reviewed summary and a carried minor overrides open and safe, keeping both', () => {
  const summary = taskSummary(1, newFiles)
  const r = summaryOf({
    kind: 'task', n: 1, summary,
    decisions: item.decisions,
    findings: [{ file: 'task-1-review.md', review: readReview(newFiles.get('task-1-review.md')) }],
    carried: carriedMinors(newProgress),
  }, SHOW)
  assert.equal(r.hidden, false)
  assert.equal(r.reviewed, true)
  assert.deepEqual(r.five.map((f) => f.key), ['did', 'found', 'differs', 'open', 'safe'])
  assert.ok(r.five.every((f) => f.reviewed === true))
  assert.equal(texts(r).open, 'the function-keyword form still allows')
  assert.equal(texts(r).safe, 'no cargo run')
  assert.deepEqual(over(r), OPEN_SAFE)
  // the last review is approved, so its findings are not open; only task 1's carried minor is
  assert.equal(r.findings.length, 1)
  assert.equal(r.findings[0].kind, 'carried')
  assert.equal(r.findings[0].severity, 'minor')
  assert.equal(r.findings[0].task, 1)
  assert.match(r.findings[0].text, /^`function name/)
  assert.deepEqual(r.decisions, [])
})

test('summary: an approved review with no carried minor overrides nothing', () => {
  const r = summaryOf({
    kind: 'task', n: 1, summary: taskSummary(1, newFiles),
    findings: [{ file: 'task-1-review.md', review: readReview(newFiles.get('task-1-review.md')) }],
    carried: [],
  }, SHOW)
  assert.deepEqual(r.findings, [])
  assert.deepEqual(over(r), NONE_OVER)
})

test('summary: a task with only a report summary is not reviewed', () => {
  const r = summaryOf({ kind: 'task', n: 2, summary: taskSummary(2, newFiles), carried: carriedMinors(newProgress) }, SHOW)
  assert.equal(r.reviewed, false)
  assert.ok(r.five.every((f) => f.reviewed === false))
  assert.equal(texts(r).did, 'a read log feeds the reads line')
  assert.deepEqual(r.findings, [])
  assert.deepEqual(over(r), NONE_OVER)
})

test('summary: a decision naming the task is kept for it', () => {
  const r = summaryOf({ kind: 'task', n: 2, decisions: item.decisions }, SHOW)
  assert.deepEqual(r.decisions.map((d) => d.text), ['ruling (planner) — Task 2 keeps the T12 layout of the read log.'])
})

test('summary: a step with a Summary, Decisions, carried minors, its branch review and an open question with §5.12', () => {
  const r = summaryOf({
    kind: 'step', summary: readSummary(newProgress),
    decisions: item.decisions,
    findings: [
      { file: 'task-1-review.md', review: readReview(newFiles.get('task-1-review.md')) },
      { file: 'branch-review.md', review: readReview(newFiles.get('branch-review.md')) },
    ],
    carried: carriedMinors(newProgress),
    questions: item.questions,
  }, SHOW)
  assert.equal(r.reviewed, null)
  assert.equal(texts(r).did, 'a project PreToolUse hook denies cargo in a live run\'s worktree')
  assert.equal(texts(r).open, 'the owner applies the proposals')
  assert.deepEqual(over(r), OPEN_SAFE)
  assert.equal(r.decisions.length, 2)
  const kinds = r.findings.map((f) => f.kind)
  assert.deepEqual(kinds.filter((k) => k === 'carried').length, 2)
  assert.ok(kinds.indexOf('review') < kinds.indexOf('carried'), 'review findings come before carried ones')
  assert.ok(r.findings.some((f) => f.kind === 'review' && f.severity === 'critical' && f.file === 'branch-review.md'))
  assert.ok(!r.findings.some((f) => f.file === 'task-1-review.md'), 'an approved task review adds nothing')
  assert.ok(r.questions[0].sections.includes('§5.12'))
  assert.deepEqual(r.questions[0].sections, ['§5.12', '§7.5'])
  assert.deepEqual(r.children, [])
})

test('summary: an idea lists each child did line, not recorded when a child has none', () => {
  const r = summaryOf({
    kind: 'idea',
    childSummaries: [{ id: 'S27', summary: readSummary(newProgress) }, { id: 'S19', summary: readSummary(oldProgress) }],
  }, SHOW)
  assert.deepEqual(r.children, [
    { id: 'S27', did: 'a project PreToolUse hook denies cargo in a live run\'s worktree' },
    { id: 'S19', did: 'not recorded' },
  ])
  assert.ok(r.five.every((f) => f.text === 'not recorded'))
})

test('summary: the old fixture shows not recorded and overrides nothing for a task', () => {
  const files = new Map()
  const r = summaryOf({
    kind: 'task', n: 1, summary: taskSummary(1, files),
    findings: [{ file: 'task-1-review.md', review: null }],
    carried: carriedMinors(oldProgress),
  }, SHOW)
  assert.ok(r.five.every((f) => f.text === 'not recorded'))
  assert.deepEqual(over(r), NONE_OVER)
  assert.deepEqual(r.findings, [])
  assert.equal(r.reviewed, null)
})

test('summary: an old-shape step is overridden by its deferred minors', () => {
  const r = summaryOf({ kind: 'step', summary: readSummary(oldProgress), carried: carriedMinors(oldProgress) }, SHOW)
  assert.ok(r.five.every((f) => f.text === 'not recorded'))
  assert.deepEqual(over(r), OPEN_SAFE)
  assert.equal(r.findings.length, 2)
})

test('summary: an unread review that is not approved adds a not-read entry beside its findings (rev 1)', () => {
  const review = { verdict: null, fullCheck: 'pass', pinned: 'none', findings: [{ severity: 'minor', text: 'x', check: 'soft' }], read: false }
  const r = summaryOf({ kind: 'task', n: 3, findings: [{ file: 'task-3-review.md', review }] }, SHOW)
  assert.deepEqual(r.findings.map((f) => [f.kind, f.text]), [['review', 'x'], ['unread', 'findings not read: task-3-review.md']])
  assert.deepEqual(over(r), OPEN_SAFE)
  const empty = summaryOf({ kind: 'task', n: 3, findings: [{ file: 'task-3-review.md', review: readReview('# Review\nprose only') }] }, SHOW)
  assert.deepEqual(empty.findings.map((f) => f.text), ['findings not read: task-3-review.md'])
  assert.deepEqual(over(empty), OPEN_SAFE)
  const approved = summaryOf({ kind: 'task', n: 3, findings: [{ file: 'task-3-review.md', review: { ...review, verdict: 'approved' } }] }, SHOW)
  assert.deepEqual(approved.findings, [])
})

test('summary: show false hides the row and empties every field', () => {
  const r = summaryOf({ kind: 'step', summary: readSummary(newProgress), carried: carriedMinors(newProgress), questions: item.questions }, { show: false })
  assert.equal(r.hidden, true)
  for (const k of ['five', 'children', 'decisions', 'findings', 'questions']) assert.deepEqual(r[k], [])
})

test('summary: SUMMARY_ROW is declared exactly once', () => {
  const src = readFileSync(new URL('../lib/unit-pane.mjs', import.meta.url), 'utf8')
  assert.equal([...src.matchAll(/\bconst SUMMARY_ROW\b/g)].length, 1)
  assert.equal([...src.matchAll(/^export const SUMMARY_ROW = (true|false)$/gm)].length, 1)
})

test('summary: never throws on undefined, null, numbers and malformed input', () => {
  const inputs = [undefined, null, 0, 42, 'text', [], { kind: 7, summary: 'x', findings: 'y', carried: 3, questions: {}, childSummaries: 'z', decisions: 1 },
    { kind: 'task', n: 'one', summary: { lines: 5 }, findings: [null, 1, { review: 'r' }, { review: { findings: 'f', read: false } }], carried: [null, { text: 1 }] },
    { kind: 'idea', childSummaries: [null, 1, { id: 2, summary: 'x' }] }]
  for (const a of inputs) {
    for (const o of [undefined, null, 1, SHOW, { show: false }]) {
      const r = summaryOf(a, o)
      assert.equal(typeof r.hidden, 'boolean')
      for (const k of ['five', 'children', 'decisions', 'findings', 'questions']) assert.ok(Array.isArray(r[k]))
    }
  }
  assert.ok(summaryOf(undefined, SHOW).five.every((f) => f.text === 'not recorded' && f.overridden === false))
})
