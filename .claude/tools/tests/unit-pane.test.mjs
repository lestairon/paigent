// Unit tests of the unit pane data (S31 Task 4): ladderOf, safeOf and historyOf, on Task 1's
// fixtures (tests/fixtures/unit/old: S19's shape; tests/fixtures/unit/new: S27's shape) and on
// hand-built inputs.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ladderOf, safeOf, historyOf } from '../lib/unit-pane.mjs'
import { taskRung, TASK_RUNGS, STEP_RUNGS } from '../lib/unit-ladder.mjs'
import { readReview, itemSections, taskRanges } from '../lib/unit-record.mjs'
import { readHistory, readAttempts } from '../../core/lib/ledger-blocks.mjs'
import { changedOf } from '../lib/unit-changed.mjs'

const dir = new URL('./fixtures/unit/', import.meta.url)
const read = (name) => readFileSync(new URL(name, dir), 'utf8')
const newProgress = read('new/progress.md')
const oldProgress = read('old/progress.md')
const ledgerOf = (text) => ({ done: new Set(taskRanges(text).keys()), superseded: new Set() })

test('ladder: a task with a review-clean ledger line lists its own ladder', () => {
  const { rung } = taskRung(1, { ledger: ledgerOf(newProgress), files: [] })
  const l = ladderOf({ kind: 'task', rung })
  assert.deepEqual(l.rungs, TASK_RUNGS)
  assert.equal(l.current, 'review clean')
  assert.equal(l.counts, null)
})

test('ladder: a task with no signal has current null', () => {
  const { rung } = taskRung(9, { ledger: ledgerOf(oldProgress), files: [] })
  assert.equal(ladderOf({ kind: 'task', rung }).current, null)
})

test('ladder: a step with three tasks (one superseded, one briefed) counts the live two', () => {
  const ledger = { ...ledgerOf(newProgress), superseded: new Set([2]) }
  const children = [1, 2, 3].map((n) => ({ kind: 'task', ...taskRung(n, { ledger, files: ['task-3-brief.md'] }) }))
  const l = ladderOf({ kind: 'step', rung: 'planned', children })
  assert.deepEqual(l.rungs, TASK_RUNGS)
  assert.deepEqual(l.counts, { briefed: 2, committed: 1, 'check passes': 1, 'review clean': 1, merged: 0 })
  assert.equal(l.live, 2)
  assert.equal(l.notRecorded, 0)
  assert.equal(l.lowest, 'briefed')
  assert.equal(l.current, 'briefed')
  assert.equal(l.own, 'planned')
})

test('ladder: a step with a task of unknown rung has notRecorded 1 and lowest null', () => {
  const children = [{ kind: 'task', state: 'live', rung: 'review clean' }, { kind: 'task', state: 'live', rung: null }]
  const l = ladderOf({ kind: 'step', rung: 'planned', children })
  assert.equal(l.notRecorded, 1)
  assert.equal(l.lowest, null)
  assert.equal(l.current, null)
  assert.equal(l.live, 2)
})

test('ladder: a childless step lists the step ladder with its own rung', () => {
  const l = ladderOf({ kind: 'step', rung: 'merged', children: [] })
  assert.deepEqual(l.rungs, STEP_RUNGS)
  assert.equal(l.current, 'merged')
  assert.equal(l.counts, null)
})

test('ladder: a step with child steps, an idea and a criterion roll up over the step ladder', () => {
  const kids = [{ kind: 'step', state: 'live', rung: 'merged' }, { kind: 'step', state: 'live', rung: 'planned' }]
  for (const kind of ['step', 'idea', 'criterion']) {
    const l = ladderOf({ kind, rung: null, children: kids })
    assert.deepEqual(l.rungs, STEP_RUNGS, kind)
    assert.deepEqual(l.counts, { planned: 2, built: 1, 'branch review clean': 1, merged: 1 }, kind)
    assert.equal(l.current, 'planned', kind)
  }
})

test('ladder: a proposed part and an outline task', () => {
  assert.deepEqual(ladderOf({ kind: 'part' }), { rungs: [], current: 'proposed', counts: null })
  assert.equal(ladderOf({ kind: 'outline' }), null)
})

test('safe: the new fixture review reads pass, one minor and one important', () => {
  const review = readReview(read('new/task-1-review.md'))
  const changed = changedOf([{ sha: 'abc1234', date: '2026-11-26', subject: 's', files: [
    { path: 'crates/world/src/lib.rs', added: 1, deleted: 0 },
    { path: '.claude/tools/lib/x.mjs', added: 2, deleted: 1 },
  ] }])
  const s = safeOf({ review, changed, worldPrefixes: ['crates/'] })
  assert.equal(s.hard, 'pass')
  assert.deepEqual(s.findings, { critical: 0, important: 1, minor: 1, unrated: 0 })
  assert.equal(s.worldFiles, 1)
  assert.equal(s.pinned, 'none')
  assert.equal(s.unread, undefined)
})

test('safe: no world code changed is a real zero', () => {
  const changed = changedOf([{ sha: 'abc1234', date: '2026-11-26', subject: 's', files: [{ path: 'a.md', added: 1, deleted: 0 }] }])
  assert.equal(safeOf({ review: readReview(read('new/task-1-review.md')), changed }).worldFiles, 0)
})

test('safe: the old fixture (no review, no changed data) is not run and not recorded', () => {
  assert.deepEqual(safeOf({ review: null, changed: null }), { hard: 'not run', findings: null, worldFiles: null, pinned: 'not recorded' })
  const s = safeOf({ review: readReview(null), changed: null })
  assert.equal(s.hard, 'not run')
  assert.equal(s.findings, null)
  assert.equal(s.pinned, 'not recorded')
  assert.equal(s.worldFiles, null)
})

test('safe: a branch review with unrated findings counts them unrated', () => {
  const s = safeOf({ review: readReview(read('new/branch-review.md')), changed: null })
  assert.equal(s.hard, 'fail')
  assert.deepEqual(s.findings, { critical: 1, important: 1, minor: 1, unrated: 2 })
  assert.equal(s.pinned, 'settings.json autoMode count 8')
})

test('safe: revision 1, an unread review', () => {
  const none = safeOf({ review: { verdict: null, fullCheck: 'pass', pinned: 'none', findings: [], read: false } })
  assert.equal(none.findings, null)
  assert.equal(none.unread, undefined)
  const some = safeOf({ review: { verdict: null, fullCheck: 'pass', pinned: null, read: false,
    findings: [{ severity: 'minor', text: 'a', check: null }, { severity: null, text: 'b', check: null }] } })
  assert.deepEqual(some.findings, { critical: 0, important: 0, minor: 1, unrated: 1 })
  assert.equal(some.unread, true)
  assert.equal(some.pinned, 'not recorded')
})

test('safe: a findings list given beside the review is the one counted', () => {
  const review = readReview(read('new/task-1-review.md'))
  const s = safeOf({ review, findings: [{ severity: 'critical', text: 'x', check: 'hard' }] })
  assert.deepEqual(s.findings, { critical: 1, important: 0, minor: 0, unrated: 0 })
})

test('history: five sources merge newest first by date, time, rank, then later-in-file', () => {
  const out = historyOf({
    ledgerHistory: { lines: [
      { date: '2026-11-25', time: null, text: 'untimed history' },
      { date: '2026-11-25', time: '09:00', text: 'T1 fix round' },
      { date: '2026-11-25', time: '10:30', text: 'later timed' },
      { date: '2026-11-25', time: '11:00', text: 'T12 started' },
    ] },
    attempts: { rows: [
      { task: 1, try: 2, kind: 'fix', fault: null, prep: null, why: 'approved after fix' },
      { task: 7, try: 1, kind: 'first', fault: 'unit', prep: null, why: 'no history line' },
      { task: 3, try: 1, kind: 'first', fault: null, prep: null, why: 'also undated' },
    ] },
    decisions: [{ date: '2026-11-25', text: 'decision a', line: 10 }, { date: '2026-11-25', text: 'decision b', line: 11 }],
    evidence: [{ date: '2026-11-26', text: 'evidence newest', line: 3 }, { date: '2026-11-24', text: 'evidence old', line: 4 }],
    commits: [
      { sha: 'aaaaaaa', date: '2026-11-25', subject: 'plan rev 1', files: [{ path: 'docs/p.md' }] },
      { sha: 'bbbbbbb', date: '2026-11-25', subject: 'not the plan', files: [{ path: 'x.mjs' }] },
      { sha: 'ccccccc', date: '2026-11-24', subject: 'plan first', files: [{ path: 'docs/p.md' }] },
    ],
    planPath: 'docs/p.md',
    itemPath: '.claude/backlog/S31.md',
    ledgerPath: '.superpowers/sdd/x/progress.md',
  })
  assert.deepEqual(out.map((e) => [e.date, e.time, e.source.kind, e.text]), [
    ['2026-11-26', null, 'evidence', 'evidence newest'],
    ['2026-11-25', '11:00', 'history', 'T12 started'],
    ['2026-11-25', '10:30', 'history', 'later timed'],
    ['2026-11-25', '09:00', 'history', 'T1 fix round'],
    ['2026-11-25', '09:00', 'attempt', 'T1 try 2 fix: approved after fix'],
    ['2026-11-25', null, 'history', 'untimed history'],
    ['2026-11-25', null, 'decision', 'decision b'],
    ['2026-11-25', null, 'decision', 'decision a'],
    ['2026-11-25', null, 'plan commit', 'plan rev 1'],
    ['2026-11-24', null, 'evidence', 'evidence old'],
    ['2026-11-24', null, 'plan commit', 'plan first'],
    [null, null, 'attempt', 'T7 try 1 first: no history line'],
    [null, null, 'attempt', 'T3 try 1 first: also undated'],
  ])
  assert.deepEqual(out[6].source, { kind: 'decision', path: '.claude/backlog/S31.md', line: 11 })
  assert.deepEqual(out[8].source, { kind: 'plan commit', path: 'docs/p.md', line: null, sha: 'aaaaaaa' })
  assert.equal(out[1].source.path, '.superpowers/sdd/x/progress.md')
})

test('history: plan commits of one date list newest first, as git gives them', () => {
  const files = [{ path: 'docs/p.md' }]
  const out = historyOf({
    commits: [
      { sha: 'ccccccc', date: '2026-11-25', subject: 'plan rev 2', files },
      { sha: 'bbbbbbb', date: '2026-11-25', subject: 'plan rev 1', files },
      { sha: 'aaaaaaa', date: '2026-11-25', subject: 'plan', files },
    ],
    planPath: 'docs/p.md',
  })
  assert.deepEqual(out.map((e) => e.text), ['plan rev 2', 'plan rev 1', 'plan'])
})

test('history: an attempt borrows the date of the first History line naming its task (T1 not T12)', () => {
  const out = historyOf({
    ledgerHistory: { lines: [
      { date: '2026-11-20', time: null, text: 'T12 first' },
      { date: '2026-11-22', time: '08:00', text: 'T1 first' },
      { date: '2026-11-23', time: null, text: 'T1 second' },
    ] },
    attempts: { rows: [{ task: 1, try: 1, kind: 'first', fault: 'unit', prep: null, why: 'w' }] },
  })
  const a = out.find((e) => e.source.kind === 'attempt')
  assert.equal(a.date, '2026-11-22')
  assert.equal(a.time, '08:00')
})

test('history: the new fixture ledger and item read through the real readers', () => {
  const { decisions, evidence } = itemSections(read('item.md'))
  const out = historyOf({ ledgerHistory: readHistory(newProgress), attempts: readAttempts(newProgress), decisions, evidence })
  assert.deepEqual(out.map((e) => [e.date, e.source.kind]), [
    ['2026-11-27', 'evidence'],
    ['2026-11-26', 'history'],
    ['2026-11-26', 'attempt'],
    ['2026-11-26', 'attempt'],
    ['2026-11-26', 'decision'],
    ['2026-11-26', 'evidence'],
    ['2026-11-25', 'decision'],
  ])
  assert.equal(out[2].text.startsWith('T1 try 2 fix:'), true)
})

test('history: the old fixture has no History, Attempts or plan commits', () => {
  assert.deepEqual(historyOf({ ledgerHistory: readHistory(oldProgress), attempts: readAttempts(oldProgress) }), [])
})

test('never throws', () => {
  for (const bad of [undefined, null, 0, 42, 'malformed', '## Findings\n- x', [], [null], { kind: 5 }, { children: 'x' }]) {
    assert.doesNotThrow(() => ladderOf(bad))
    assert.doesNotThrow(() => safeOf(bad))
    assert.doesNotThrow(() => historyOf(bad))
    assert.ok(Array.isArray(historyOf(bad)))
    const s = safeOf(bad)
    assert.equal(s.hard, 'not run')
    assert.equal(s.pinned, 'not recorded')
  }
  assert.equal(ladderOf(undefined), null)
  assert.doesNotThrow(() => ladderOf({ kind: 'step', children: [null, 3, 'x'] }))
  assert.doesNotThrow(() => safeOf({ review: { findings: 'x', read: 'x' }, changed: { files: [null, 1] } }))
  assert.doesNotThrow(() => historyOf({ ledgerHistory: [null, 1], attempts: [{ task: 1 }], commits: 'x', planPath: 3, decisions: [{ date: 5 }] }))
  assert.doesNotThrow(() => historyOf({ ledgerHistory: { lines: [{ date: '2026-01-01', text: { toString: null } }] } }))
})
