import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { carriedMinors, itemSections, readReview, readSummary, taskSummary } from '../lib/unit-record.mjs'
import { changedOf } from '../lib/unit-changed.mjs'
import { HIDDEN_RESULTS, historyOf, ladderOf, paneRows, paneText, safeOf } from '../lib/unit-pane.mjs'
import { readAttempts, readHistory } from '../../core/lib/ledger-blocks.mjs'
import { golden } from './pane-golden.mjs'

const FIX = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'unit')
const read = (rel) => readFileSync(join(FIX, rel), 'utf8')
const NEW = ['progress.md', 'task-1-review.md', 'task-1-report.md', 'task-2-report.md', 'branch-review.md', 'fix-wave-1-brief.md', 'fix-wave-1-report.md']
const files = new Map(NEW.map((f) => [f, read('new/' + f)]))
const item = itemSections(read('item.md'))
const progress = files.get('progress.md')
const LEDGER = '.superpowers/sdd/x'
const ON = { show: true }
const rowOf = (rows, name) => rows.find((r) => r.row === name)
const texts = (row) => row.lines.map((l) => l.text)
const ORDER = ['name', 'summary', 'ladder', 'changed', 'safe', 'history', 'deferred', 'links']

const commits = [
  { sha: 'bbbbbbb2222222', date: '2026-11-26', subject: 'fix two', files: [{ path: 'a.mjs', added: 2, deleted: 1 }] },
  { sha: 'aaaaaaa1111111', date: '2026-11-25', subject: 'task one', files: [{ path: 'a.mjs', added: 5, deleted: 0 }, { path: 'img.png', added: null, deleted: null }] },
]

function newTask() {
  const review = readReview(files.get('task-1-review.md'))
  const changed = changedOf(commits)
  return {
    id: 'S27/T1', kind: 'task', key: null, alias: null, title: 'Cargo gate', why: 'the gate.', root: 'main',
    itemPath: '.claude/backlog/items/S27.md', ledgerDir: LEDGER,
    summary: {
      kind: 'task', n: 1, summary: taskSummary(1, files), decisions: item.decisions,
      findings: [{ file: 'task-1-review.md', review }], carried: carriedMinors(progress), questions: item.questions,
    },
    ladder: ladderOf({ kind: 'task', rung: 'review clean' }),
    safe: safeOf({ review, changed }),
    changed,
    history: historyOf({ ledgerHistory: readHistory(progress), ledgerPath: LEDGER + '/progress.md' }),
    links: [LEDGER + '/task-1-review.md'],
  }
}

function newStep() {
  const review = readReview(files.get('branch-review.md'))
  return {
    id: 'S27', kind: 'step', key: '74.7', alias: 'S20/P7', title: 'Settings and hooks', why: 'Enforce the gate.', root: 'main',
    itemPath: '.claude/backlog/items/S27.md', ledgerDir: LEDGER,
    summary: {
      kind: 'step', summary: readSummary(progress), decisions: item.decisions,
      findings: [{ file: 'branch-review.md', review }], carried: carriedMinors(progress), questions: item.questions,
    },
    ladder: ladderOf({ kind: 'step', rung: 'merged', children: [{ kind: 'task', state: 'live', rung: 'merged' }, { kind: 'task', state: 'live', rung: 'review clean' }] }),
    safe: safeOf({ review, changed: changedOf([{ sha: 'c', date: '2026-11-26', subject: 's', files: [{ path: 'crates/x.rs', added: 1, deleted: 1 }] }]), worldPrefixes: ['crates/'] }),
    changed: changedOf([{ sha: 'cccccccc', date: '2026-11-26', subject: 's', files: [{ path: 'crates/x.rs', added: 1, deleted: 1 }] }]),
    history: historyOf({
      ledgerHistory: readHistory(progress), attempts: readAttempts(progress), decisions: item.decisions, evidence: item.evidence,
      itemPath: '.claude/backlog/items/S27.md', ledgerPath: LEDGER + '/progress.md',
    }),
    links: ['docs/plan.md', LEDGER + '/progress.md'],
  }
}

function oldStep() {
  const old = read('old/progress.md')
  return {
    id: 'S19', kind: 'step', key: '74.2', alias: null, title: 'Batching', why: null, root: 'main', ledgerDir: LEDGER,
    summary: { kind: 'step', summary: readSummary(old), findings: [{ file: 'branch-review.md', review: null }], carried: carriedMinors(old) },
    ladder: ladderOf({ kind: 'step', rung: 'merged' }),
    safe: safeOf({ review: null, changed: null }),
    changed: null,
    history: historyOf({ ledgerHistory: readHistory(old), attempts: readAttempts(old) }),
    links: [],
  }
}

test('paneRows: a new-shape task', () => {
  const rows = paneRows(newTask(), ON)
  assert.deepEqual(rows.map((r) => r.row), ORDER)
  assert.equal(rowOf(rows, 'name').label, 'S27/T1')
  assert.deepEqual(texts(rowOf(rows, 'name')), ['Cargo gate', 'why: the gate.'])
  const summary = rowOf(rows, 'summary').lines
  assert.equal(summary[0].text, "did: a cargo gate denies cargo in a live run's worktree. It skips reserved words.")
  assert.equal(summary[3].text, 'open: the function-keyword form still allows (overridden by the findings below)')
  assert.equal(summary[3].muted, true)
  assert.equal(summary[4].muted, true)
  assert.equal(summary[2].muted, false)
  assert.ok(!summary.some((l) => l.text.startsWith('decision ')), 'no Decision names Task 1')
  assert.ok(summary.some((l) => l.text.startsWith('minor (carried): `function name { …; }`')))
  assert.ok(summary.some((l) => l.text === 'question: Should the gate cover `function name {`? See spec §5.12 and §7.5. (§5.12, §7.5)'))
  assert.deepEqual(texts(rowOf(rows, 'ladder')), ['  briefed', '  committed', '  check passes', '▶ review clean', '  merged'])
  assert.deepEqual(texts(rowOf(rows, 'safe')), ['hard: pass · findings: 0 critical, 1 important, 1 minor · world code: none · pinned: none'])
  const changed = rowOf(rows, 'changed').lines
  assert.deepEqual(changed.map((l) => l.text), ['2 files, +7 −1 (1 binary)', 'bbbbbbb fix two', 'aaaaaaa task one'])
  assert.deepEqual(changed[2].files, ['a.mjs +5 −0', 'img.png binary'])
  const history = rowOf(rows, 'history').lines
  assert.deepEqual(history.map((l) => l.text), ['2026-11-26 00:44 T1 fix round: reserved-word prefixes let cargo through silently (task-1-review.md)'])
  assert.deepEqual(history[0].link, { root: 'main', path: LEDGER + '/progress.md' })
  assert.deepEqual(rowOf(rows, 'deferred').lines, [])
  assert.deepEqual(rowOf(rows, 'links').lines, [{ text: LEDGER + '/task-1-review.md', muted: false, link: { root: 'main', path: LEDGER + '/task-1-review.md' }, files: null }])
})

test('paneRows: a task summary from its report is marked not reviewed', () => {
  const rec = newTask()
  rec.summary = { kind: 'task', n: 2, summary: taskSummary(2, files) }
  const summary = rowOf(paneRows(rec, ON), 'summary').lines
  assert.equal(summary[0].text, 'did: a read log feeds the reads line (not reviewed)')
  assert.equal(summary[3].muted, false)
})

test('paneRows: a new-shape step', () => {
  const rows = paneRows(newStep(), ON)
  assert.deepEqual(rows.map((r) => r.row), ORDER)
  assert.equal(rowOf(rows, 'name').label, 'S27 · 74.7')
  assert.deepEqual(texts(rowOf(rows, 'name')), ['Settings and hooks', 'why: Enforce the gate.', 'also S20/P7'])
  const summary = rowOf(rows, 'summary').lines
  assert.deepEqual(summary.slice(0, 5).map((l) => l.text), [
    "did: a project PreToolUse hook denies cargo in a live run's worktree",
    "found: the code graph's .claude exclusion is compiled into the indexer",
    'differs: none',
    'open: the owner applies the proposals (overridden by the findings below)',
    'safe: no cargo run; no pinned values changed; full check EXIT=0 (overridden by the findings below)',
  ])
  assert.ok(summary.some((l) => l.text === 'critical: the run gate misses a chained cargo' && l.link.path === LEDGER + '/branch-review.md'))
  assert.ok(summary.some((l) => l.text === 'decision 2026-11-26: owner — commit the 8-string autoMode text.' && l.link.path === '.claude/backlog/items/S27.md'))
  assert.deepEqual(texts(rowOf(rows, 'ladder')), [
    '  briefed 2 of 2', '  committed 2 of 2', '  check passes 2 of 2', '▶ review clean 2 of 2', '  merged 1 of 2', 'own: merged',
  ])
  assert.deepEqual(texts(rowOf(rows, 'safe')),
    ['hard: fail · findings: 1 critical, 1 important, 1 minor, 2 unrated · world code: 1 files · pinned: settings.json autoMode count 8'])
  assert.deepEqual(texts(rowOf(rows, 'changed')), ['1 files, +1 −1', 'crates/x.rs +1 −1'])
  const history = texts(rowOf(rows, 'history'))
  assert.equal(history[0], '2026-11-27 merged to main')
  assert.ok(history.includes('2026-11-26 00:44 T1 fix round: reserved-word prefixes let cargo through silently (task-1-review.md)'))
  assert.deepEqual(texts(rowOf(rows, 'links')), ['docs/plan.md', LEDGER + '/progress.md'])
})

test('paneRows: an old-shape step has no summary lines and shows not recorded where data is missing', () => {
  const rows = paneRows(oldStep(), ON)
  assert.deepEqual(rows.map((r) => r.row), ORDER)
  const summary = rowOf(rows, 'summary').lines
  assert.deepEqual(summary, [])
  assert.deepEqual(texts(rowOf(rows, 'name')), ['Batching', 'why: not recorded'])
  assert.deepEqual(texts(rowOf(rows, 'safe')), ['hard: not run · findings: not recorded · world code: not recorded · pinned: not recorded'])
  assert.deepEqual(texts(rowOf(rows, 'changed')), ['not recorded'])
  assert.deepEqual(texts(rowOf(rows, 'history')), ['not recorded'])
  assert.deepEqual(texts(rowOf(rows, 'links')), ['not recorded'])
})

test('paneRows: an unread review and an empty unit', () => {
  const unread = paneRows({ id: 'X', safe: { hard: 'pass', findings: { critical: 0, important: 1, minor: 0, unrated: 0 }, unread: true, worldFiles: 0, pinned: 'none' } }, ON)
  assert.deepEqual(texts(rowOf(unread, 'safe')), ['hard: pass · findings: 0 critical, 1 important, 0 minor (not all read) · world code: none · pinned: none'])
  const empty = paneRows({ id: 'K1', kind: 'criterion' }, ON)
  assert.deepEqual(empty.map((r) => r.row), ORDER)
  assert.deepEqual(texts(rowOf(empty, 'ladder')), ['not recorded'])
  assert.deepEqual(texts(rowOf(paneRows({ id: 'S9/P2', ladder: ladderOf({ kind: 'part' }) }, ON), 'ladder')), ['▶ proposed'])
})

test('paneRows: a hidden summary row is one line naming the re-run results', () => {
  const rows = paneRows(newStep(), { show: false })
  assert.deepEqual(rows.map((r) => r.row), ORDER)
  assert.deepEqual(rowOf(rows, 'summary').lines, [{
    text: 'summary row hidden: acceptance re-run failed', muted: false, link: { root: 'main', path: HIDDEN_RESULTS }, files: null,
  }])
  assert.equal(HIDDEN_RESULTS, 'docs/studies/2026-11-24-recursive-decomposition/retrial-s19/results.md')
})

test('paneText: exact text for a small record', () => {
  const rows = [
    { row: 'name', label: 'S1 · 10', lines: [{ text: 'Title', muted: false, link: null, files: null }] },
    { row: 'summary', label: 'summary', lines: [{ text: 'open: x (overridden by the findings below)', muted: true, link: null, files: null }] },
    { row: 'changed', label: 'changed', lines: [{ text: 'abc1234 subject', muted: false, link: null, files: ['a.mjs +1 −0', 'b.png binary'] }] },
    { row: 'deferred', label: 'deferred', lines: [] },
  ]
  assert.equal(paneText(rows), [
    'S1 · 10', '  Title',
    'summary', '  ~ open: x (overridden by the findings below)',
    'changed', '  abc1234 subject', '    a.mjs +1 −0', '    b.png binary',
    'deferred', '',
  ].join('\n'))
})

test('paneRows and paneText never throw', () => {
  for (const bad of [undefined, null, 42, 'text', [], { summary: 5, ladder: 'x', safe: [], changed: { files: 3 }, history: {}, links: 'a' }]) {
    const rows = paneRows(bad, ON)
    assert.deepEqual(rows.map((r) => r.row), ORDER)
    assert.equal(typeof paneText(rows), 'string')
  }
  for (const bad of [undefined, null, 42, 'text', [null, 5, { lines: 7 }, { label: 'x', lines: [null, { text: 1, files: 'no' }] }]]) {
    assert.equal(typeof paneText(bad), 'string')
  }
})

// S49 Task 1 (R1): the text form of these records is pinned byte for byte.
test('paneText golden: the fixture records print exactly as before', () => {
  golden('new-task.txt', paneText(paneRows(newTask(), ON)))
  golden('new-task-hidden.txt', paneText(paneRows(newTask(), { show: false })))
  golden('new-step.txt', paneText(paneRows(newStep(), ON)))
  golden('new-step-hidden.txt', paneText(paneRows(newStep(), { show: false })))
  golden('old-step.txt', paneText(paneRows(oldStep(), ON)))
})
