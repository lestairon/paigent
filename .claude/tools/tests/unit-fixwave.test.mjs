import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { attributeCommits } from '../lib/unit-changed.mjs'
import { fixLines, historyOf } from '../lib/unit-pane.mjs'
import { taskRanges, fixRanges } from '../lib/unit-record.mjs'

// S31 Task 6 (spec §5.11, §7.5): fix-wave commits fold into the tasks whose files they touch;
// the step's History gets one line per fix wave. Fix waves are never nodes.

const dir = new URL('./fixtures/unit/', import.meta.url)
const read = (name) => readFileSync(new URL(name, dir), 'utf8')

const c = (n, date, paths, subject = 'c' + n) => ({
  sha: 'aaaaaa' + n, parents: [], date, subject,
  files: paths.map((path) => ({ path, added: 1, deleted: 0 })),
})
// Newest first, as git lists them.
const LOG = [
  c(6, '2026-11-26', ['a.mjs', 'b.mjs'], 'fix wave 2'),
  c(5, '2026-11-25', ['a.mjs', 'z.md'], 'fix wave 1'),
  c(4, '2026-11-24', ['notes.md'], 'between tasks'),
  c(3, '2026-11-23', ['c.mjs']),
  c(2, '2026-11-22', ['b.mjs']),
  c(1, '2026-11-21', ['a.mjs']),
  c(0, '2026-11-20', ['plan.md'], 'plan'),
]
const TASKS = new Map([
  [1, { base: 'aaaaaa0', tip: 'aaaaaa1' }],
  [2, { base: 'aaaaaa1', tip: 'aaaaaa2' }],
  [3, { base: 'aaaaaa2', tip: 'aaaaaa3' }],
])
const FIXES = [{ n: 1, base: 'aaaaaa4', tip: 'aaaaaa5' }, { n: 2, base: 'aaaaaa5', tip: 'aaaaaa6' }]
const shas = (list) => list.map((x) => x.sha)

test('attributeCommits: a fix commit goes under each task whose files it touches, never twice, never to stepOnly too', () => {
  const r = attributeCommits({ commits: LOG, tasks: TASKS, fixes: FIXES })
  assert.deepEqual([...r.byTask.keys()].sort(), [1, 2, 3])
  assert.deepEqual(shas(r.byTask.get(1)), ['aaaaaa6', 'aaaaaa5', 'aaaaaa1'])
  assert.deepEqual(shas(r.byTask.get(2)), ['aaaaaa6', 'aaaaaa2'])
  assert.deepEqual(shas(r.byTask.get(3)), ['aaaaaa3'])
  assert.deepEqual(shas(r.stepOnly), ['aaaaaa4', 'aaaaaa0'])
  assert.deepEqual([...r.fixOf], [['aaaaaa6', 2], ['aaaaaa5', 1]])
})

test('attributeCommits: a fix commit touching no task file goes to stepOnly', () => {
  const log = [c(5, '2026-11-25', ['z.md']), ...LOG.slice(2)]
  const r = attributeCommits({ commits: log, tasks: TASKS, fixes: [FIXES[0]] })
  assert.deepEqual(shas(r.stepOnly), ['aaaaaa5', 'aaaaaa4', 'aaaaaa0'])
  assert.deepEqual(shas(r.byTask.get(1)), ['aaaaaa1'])
  assert.equal(r.fixOf.get('aaaaaa5'), 1)
})

test('attributeCommits: a task with no range, or a range not in the log, is absent from byTask', () => {
  const tasks = new Map([[1, TASKS.get(1)], [3, { base: 'bbbbbbb', tip: 'aaaaaa3' }]])
  const r = attributeCommits({ commits: LOG, tasks, fixes: [] })
  assert.deepEqual([...r.byTask.keys()], [1])
  assert.equal(r.byTask.has(2), false)
  assert.deepEqual(shas(r.stepOnly), ['aaaaaa6', 'aaaaaa5', 'aaaaaa4', 'aaaaaa3', 'aaaaaa2', 'aaaaaa0'])
})

test('attributeCommits: base equal to tip gives an empty own list', () => {
  const r = attributeCommits({ commits: LOG, tasks: new Map([[1, { base: 'aaaaaa1', tip: 'aaaaaa1' }]]), fixes: [] })
  assert.deepEqual(r.byTask.get(1), [])
})

test('attributeCommits: null commits gives null; never throws', () => {
  assert.equal(attributeCommits({ commits: null, tasks: TASKS, fixes: FIXES }), null)
  for (const v of [undefined, null, 3, 'x', {}, { commits: 'x' }]) assert.equal(attributeCommits(v), null)
  const r = attributeCommits({ commits: [null, 3, 'x', { sha: 'zz' }], tasks: 'x', fixes: 7 })
  assert.deepEqual([...r.byTask.keys()], [])
  const m = attributeCommits({ commits: LOG, tasks: new Map([[1, null], ['x', 3]]), fixes: [null, 3, { n: 'x' }] })
  assert.deepEqual([...m.byTask.keys()], [])
  assert.equal(m.stepOnly.length, LOG.length)
})

const S19_BRIEF = '# S19 fix wave 1 (from branch-review.md: important 1-2, minors 1-2)\n\nWorktree ... One commit at the end.\n'
const S19_REPORT = '# S19 fix wave 1 report\n\nstatus: DONE\ncommit: d60f571 fix(S19): exit marker covers every command\n\n## Changes\n1. text\n'
const S19_REVIEW = '# Fix wave 1 scoped re-review (0282fff..d60f571)\n\nSpec: compliant.\n'

test('fixLines: the S19-shape fix wave gives one line with the brief heading text', () => {
  const fixes = fixRanges(read('old/progress.md'))
  const files = new Map([
    ['fix-wave-1-brief.md', S19_BRIEF], ['fix-wave-1-report.md', S19_REPORT], ['fix-wave-1-review.md', S19_REVIEW],
  ])
  const commits = [
    { sha: 'd60f571', parents: [], date: '2026-11-24', subject: 'fix(S19)', files: [] },
    { sha: '0282fff', parents: [], date: '2026-11-23', subject: 'T5', files: [] },
  ]
  assert.deepEqual(fixLines({ fixes, files, commits }), [{
    date: '2026-11-24', time: null,
    text: 'corrected after branch review: S19 fix wave 1 (from branch-review.md: important 1-2, minors 1-2)',
    source: { kind: 'fix', path: 'fix-wave-1-report.md' },
    links: ['fix-wave-1-brief.md', 'fix-wave-1-report.md', 'fix-wave-1-review.md'],
  }])
})

test('fixLines: a report with a ## Summary gives its did line; links list only present files', () => {
  const report = read('new/fix-wave-1-report.md') + '\n## Summary\ndid: old\n\n## Summary\ndid: run gate covers chained cargo\nfound: none\n'
  const files = new Map([['fix-wave-1-brief.md', read('new/fix-wave-1-brief.md')], ['fix-wave-1-report.md', report]])
  const [line] = fixLines({ fixes: [{ n: 1, base: 'aaaaaa4', tip: 'aaaaaa5' }], files, commits: LOG })
  assert.equal(line.text, 'corrected after branch review: run gate covers chained cargo')
  assert.deepEqual(line.links, ['fix-wave-1-brief.md', 'fix-wave-1-report.md'])
  assert.equal(line.date, '2026-11-25')
})

test('fixLines: heading fallback on the S27 fixture brief, then not recorded; date is the tip commit', () => {
  const brief = read('new/fix-wave-1-brief.md')
  const [a] = fixLines({ fixes: [{ n: 1, base: 'aaaaaa4', tip: 'aaaaaa6' }], files: new Map([['fix-wave-1-brief.md', brief], ['fix-wave-1-report.md', '# r\n## Summary\ndid:\n']]), commits: LOG })
  assert.equal(a.text, 'corrected after branch review: S27 fix wave 1 (from branch-review.md: critical 1, important 1)')
  assert.equal(a.date, '2026-11-26')
  const [b] = fixLines({ fixes: [{ n: 2, base: 'aaaaaa4', tip: 'aaaaaa6' }], files: new Map(), commits: null })
  assert.deepEqual(b, { date: null, time: null, text: 'corrected after branch review: not recorded', source: { kind: 'fix', path: 'fix-wave-2-report.md' }, links: [] })
})

test('fixLines: one entry per fix wave number; never throws', () => {
  const twice = [{ n: 1, base: 'aaaaaa4', tip: 'aaaaaa5' }, { n: 1, base: 'aaaaaa4', tip: 'aaaaaa5' }]
  assert.equal(fixLines({ fixes: twice, files: new Map(), commits: LOG }).length, 1)
  for (const v of [undefined, null, 3, 'x', {}, { fixes: 'x', files: 3 }, { fixes: [null, 3, { n: 'x' }], files: 'x' }]) {
    assert.deepEqual(fixLines(v), [])
  }
})

test('historyOf: fix lines rank after history and before decisions on one date; undated ones go before attempts', () => {
  const fixes = [
    { date: '2026-11-24', time: null, text: 'corrected after branch review: x', source: { kind: 'fix', path: 'fix-wave-1-report.md' }, links: ['fix-wave-1-brief.md'] },
    { date: null, time: null, text: 'corrected after branch review: y', source: { kind: 'fix', path: 'fix-wave-2-report.md' }, links: [] },
  ]
  const h = historyOf({
    ledgerHistory: [{ date: '2026-11-24', time: null, text: 'h' }],
    decisions: [{ date: '2026-11-24', text: 'd' }],
    attempts: [{ task: 9, try: 1, kind: 'first', why: 'w' }],
    fixes,
  })
  assert.deepEqual(h.map((e) => e.text), ['h', 'corrected after branch review: x', 'd', 'corrected after branch review: y', 'T9 try 1 first: w'])
  assert.deepEqual(h[1].links, ['fix-wave-1-brief.md'])
  assert.deepEqual(h[1].source, { kind: 'fix', path: 'fix-wave-1-report.md' })
  for (const v of [undefined, null, 3, 'x', [null, 3, { date: 5 }]]) assert.ok(Array.isArray(historyOf({ fixes: v })))
  assert.deepEqual(historyOf({ fixes: [null, 3, { date: 5, text: 'q' }] }).map((e) => e.text), [])
})

test('no fix-wave entry is ever node-like: byTask keys are task numbers, nothing carries id, kind or children', () => {
  const r = attributeCommits({ commits: LOG, tasks: TASKS, fixes: FIXES })
  for (const k of r.byTask.keys()) assert.ok(TASKS.has(k))
  const lines = fixLines({ fixes: FIXES, files: new Map([['fix-wave-1-brief.md', S19_BRIEF]]), commits: LOG })
  const all = [...[...r.byTask.values()].flat(), ...r.stepOnly, ...lines]
  for (const o of all) {
    assert.equal(Object.hasOwn(o, 'id'), false)
    assert.equal(Object.hasOwn(o, 'children'), false)
    assert.equal(Object.hasOwn(o, 'kind'), false)
  }
  assert.ok(taskRanges(read('old/progress.md')) instanceof Map)
})
