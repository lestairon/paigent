import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ledgerMeasures } from '../lib/ledger-measures.mjs'

const dir = new URL('./fixtures/step-ledger/', import.meta.url)
const rd = (n) => readFileSync(new URL(n, dir), 'utf8')
const input = () => ({
  progress: rd('progress.md'),
  reviews: ['task-1-review.md', 'task-2-review.md', 'branch-review.md'].map(rd),
  reports: ['task-1-report.md', 'task-2-report.md'].map(rd),
})

test('attempts counts', () => {
  const a = ledgerMeasures(input()).attempts
  assert.equal(a.rows, 4)
  assert.equal(a.unreadable, 1)
  assert.equal(a.tasks, 3)
  assert.equal(a.byKind.first, 3)
  assert.equal(a.byKind.fix, 1)
  assert.equal(a.faults.context, 1)
  assert.equal(a.firstPassClean, 2)
  assert.equal(a.prep.used, 1)
  assert.equal(a.prep.stale, 1)
  assert.equal(a.prep.discarded, 0)
})

test('findings, concerns, summary', () => {
  const m = ledgerMeasures(input())
  assert.deepEqual(m.findings, { tagged: 2, withRuleId: 1, ruleNone: 1, checkHard: 1, checkSoft: 1 })
  assert.deepEqual(m.concerns, { reports: 2, withConcerns: 1 })
  assert.deepEqual(m.summary, { present: false })
})

test('nulls not zeros', () => {
  const m = ledgerMeasures({ progress: '# x', reviews: [rd('branch-review.md')], reports: [] })
  assert.equal(m.attempts, null)
  assert.equal(m.findings, null)
})

test('never throws', () => {
  assert.doesNotThrow(() => ledgerMeasures({}))
  assert.doesNotThrow(() => ledgerMeasures())
})

const noSummaries = { errors: 0, safeErrors: 0, tokens: 0, stepTokens: null, costUnreadable: 0 }
const noHistory = { taskFixRounds: 0, branchFixWaves: 0, reportsLost: 0, unreadable: 0 }

test('summary errors are the list lines of reviews', () => {
  const review = [
    '- summary open: x — check: soft',
    '  * summary safe: y — check: soft',
    'summary open: no list marker',
    '- **[Important] summary open: resolved in a re-review** — ADDRESSED',
    '## Summary',
    'open: none',
  ].join('\n')
  const m = ledgerMeasures({ reviews: [review] })
  assert.equal(m.summaries.errors, 2)
  assert.equal(m.summaries.safeErrors, 1)
})

test('summary errors: bullets, leading spaces, every key, one per line, reviews only', () => {
  const line = '- summary safe: z — check: soft'
  const m = ledgerMeasures({
    progress: line,
    reports: [line],
    reviews: [
      '* summary did: a\n   - summary found: b. summary safe: c',
      '- summary differs: d\r\n- Summary check: open: was wrong',
    ],
  })
  assert.equal(m.summaries.errors, 3)
  assert.equal(m.summaries.safeErrors, 0)
})

test('summary tokens: every Summary block of progress, reports and reviews, rounded once', () => {
  // Characters per block: 18, then 20 and 18, then 21; 77 / 3.6 = 21.39.
  const m = ledgerMeasures({
    progress: '## Summary\ndid: a\n',
    reports: ['## Summary\nfound: bb\n# next\nnot counted\n## Summary\nsafe: x'],
    reviews: ['not counted\n## Summary\nopen: none'],
  })
  assert.equal(m.summaries.tokens, 21)
})

const COST_HEADER = '| step | agent | model | tokens | duration |\n|---|---|---|---|---|\n'

test('step tokens: the tokens cells of the cost table, up to its end', () => {
  const progress = '## Cost\n' + COST_HEADER +
    '| Plan | planner | opus | 228,959 | — |\n' +
    '| T1 | implementer | sonnet | 1000 | 32s |\n' +
    '| T2 | implementer | sonnet | ~500 | 32s |\n' +
    '| T3 | implementer | sonnet | — | 32s |\n' +
    '| T4 | implementer | sonnet | | 32s |\n' +
    '\n' +
    '| T5 | implementer | sonnet | 7000 | 32s |\n'
  assert.equal(ledgerMeasures({ progress }).summaries.stepTokens, 229959)
})

test('step tokens: every cost table is summed; reviews and reports are not read', () => {
  const table = COST_HEADER + '| T1 | implementer | sonnet | 10 | 1s |\n'
  const m = ledgerMeasures({ progress: table + 'text\n' + table, reports: [table], reviews: [table] })
  assert.equal(m.summaries.stepTokens, 20)
})

test('step tokens: null without a cost table, 0 with one that has no readable row', () => {
  const row = '| T1 | implementer | sonnet | 10 | 1s |'
  assert.equal(ledgerMeasures({ progress: row }).summaries.stepTokens, null)
  assert.equal(ledgerMeasures({ progress: COST_HEADER }).summaries.stepTokens, 0)
})

test('history counts', () => {
  const progress = [
    '## History',
    '- 2026-11-25 10:00 T3 fix 2: fault context (task-3-review.md)',
    '- 2026-11-25 T4 fix round: review (task-4-review.md)',
    '- 2026-11-25 T3 re-specified at the fix-round cap: why',
    '- 2026-11-25 T3 escalation: fix round moved to opus',
    '- 2026-11-25 11:00 branch fix wave 1: corrected after branch review: what',
    '- 2026-11-25 T5 report lost: impl-T5-1.done (task-5-report.md)',
    '- 2026-11-25 branch report lost: rev-branch-0.done (branch-review.md)',
    '- 2026-11-25 branch fix wave 2 report lost: impl-branch-2.done (task-1-report.md)',
    '- 2026-11-25 T6 catch-up: after a report lost earlier',
    'not a History line',
    '',
    '## Notes',
    '- 2026-11-25 T9 fix round: outside the History block',
  ].join('\n')
  assert.deepEqual(ledgerMeasures({ progress }).history, {
    taskFixRounds: 2, branchFixWaves: 1, reportsLost: 3, unreadable: 1,
  })
})

test('new keys are zero without input', () => {
  const m = ledgerMeasures(undefined)
  assert.deepEqual(m.summaries, noSummaries)
  assert.deepEqual(m.history, noHistory)
})

test('the catch-all result has the new keys', () => {
  const m = ledgerMeasures({ get progress() { throw new Error('unreadable') } })
  assert.deepEqual(m.summaries, noSummaries)
  assert.deepEqual(m.history, noHistory)
  assert.deepEqual(m.summary, { present: false })
})

test('step tokens: prose lines between cost rows are skipped, not the end of the table', () => {
  const progress = [
    '| step | agent | model | tokens | duration |',
    '|---|---|---|---|---|',
    '| plan | planner | opus | 100 | 1 s |',
    '- Task 1 dispatched: the brief',
    '| T1 | implementer | opus | 20 | 1 s |',
    '- Task 1: complete (abc123)',
    '| T1 | reviewer | opus | 3 | 1 s |',
  ].join('\n')
  assert.equal(ledgerMeasures({ progress }).summaries.stepTokens, 123)
})

test('step tokens: an Attempts header ends the cost table', () => {
  const progress = [
    '| step | agent | model | tokens | duration |',
    '|---|---|---|---|---|',
    '| plan | planner | opus | 100 | 1 s |',
    '| task | try | kind | fault | prep | why |',
    '| T1 | 1 | first | — | | 500 |',
  ].join('\n')
  assert.equal(ledgerMeasures({ progress }).summaries.stepTokens, 100)
})

test('step tokens: a "#" line ends the cost table', () => {
  const progress = [
    '| step | agent | model | tokens | duration |',
    '| plan | planner | opus | 100 | 1 s |',
    '## Notes',
    '| T1 | x | y | 500 | 1 s |',
  ].join('\n')
  assert.equal(ledgerMeasures({ progress }).summaries.stepTokens, 100)
})

test('step tokens: the two 2026-11-23 ledgers with prose between their rows are summed whole', () => {
  // Fixtures: agent-world framework-extraction-point:.superpowers/sdd/<name>/progress.md, bytes unchanged.
  const read = (name) => readFileSync(new URL(`./fixtures/ledger-measures/${name}/progress.md`, import.meta.url), 'utf8')
  assert.equal(ledgerMeasures({ progress: read('2026-11-23-backlog-view') }).summaries.stepTokens, 1272562)
  assert.equal(ledgerMeasures({ progress: read('2026-11-23-k3-shock-rerun') }).summaries.stepTokens, 794096)
})

test('cost rows unreadable: counted from the progress cost table', () => {
  const head = '| step | agent | model | tokens | duration |\n|---|---|---|---|---|\n'
  assert.equal(ledgerMeasures({ progress: head + '| T1 | a | m | 10 | 3 min |\n' }).summaries.costUnreadable, 1)
  assert.equal(ledgerMeasures({ progress: head + '| T1 | a | m | 10 | 3m56s |\n' }).summaries.costUnreadable, 0)
})

test('ledgerMeasures(null) keeps every key', () => {
  const m = ledgerMeasures(null)
  assert.deepEqual(Object.keys(m), ['attempts', 'findings', 'concerns', 'summary', 'summaries', 'history'])
  assert.deepEqual(m.summaries, noSummaries)
  assert.deepEqual(m.history, noHistory)
})

test('no second copy of the cost header regex in ledger-measures', () => {
  const src = readFileSync(new URL('../lib/ledger-measures.mjs', import.meta.url), 'utf8')
  assert.ok(!src.includes('tokens\\s*\\|\\s*duration'))
})
