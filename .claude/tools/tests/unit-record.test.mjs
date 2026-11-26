// Unit tests of the unit-record readers (S31 Task 1). Fixtures: tests/fixtures/unit/old (S19's
// ledger shape: no Summary, History, Attempts or carried block) and tests/fixtures/unit/new (S27's
// shape), plus tests/fixtures/unit/item.md.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import {
  taskRanges, fixRanges, carriedMinors, readReview, taskSummary, itemSections, decisionsFor, whyOf,
} from '../lib/unit-record.mjs'

const dir = new URL('./fixtures/unit/', import.meta.url)
const read = (name) => readFileSync(new URL(name, dir), 'utf8')
const filesOf = (sub) => new Map(readdirSync(new URL(sub + '/', dir)).map((f) => [f, read(sub + '/' + f)]))
const oldFiles = filesOf('old')
const newFiles = filesOf('new')
const oldProgress = oldFiles.get('progress.md')
const newProgress = newFiles.get('progress.md')
const item = read('item.md')
const real = (name) => read('real/' + name)

test('taskRanges: old ledger', () => {
  const r = taskRanges(oldProgress)
  assert.equal(r.size, 5)
  assert.deepEqual(r.get(1), { base: 'c15d63c', tip: 'b67ebdb' })
  assert.deepEqual(r.get(5), { base: '6df6878', tip: '0282fff' })
})

test('taskRanges: new ledger, and the last line per task wins', () => {
  const r = taskRanges(newProgress)
  assert.deepEqual([...r.keys()], [1, 2])
  assert.deepEqual(r.get(2), { base: '26fd96d', tip: '35d54bc' })
  const twice = 'Task 3: complete (commits aaaaaaa..bbbbbbb)\n- Task 3: complete (commits ccccccc..ddddddd, fixed)'
  assert.deepEqual(taskRanges(twice).get(3), { base: 'ccccccc', tip: 'ddddddd' })
  assert.equal(taskRanges('Task 4: complete (review clean)').size, 0)
})

test('fixRanges: anywhere in a line, in file order', () => {
  assert.deepEqual(fixRanges(oldProgress), [{ n: 1, base: '0282fff', tip: 'd60f571' }])
  assert.deepEqual(fixRanges(newProgress), [])
  assert.deepEqual(fixRanges('x Fix wave 2 (1111111..2222222) and Fix wave 3 (3333333..4444444)\nFix wave 1 (5555555..6666666)'), [
    { n: 2, base: '1111111', tip: '2222222' },
    { n: 3, base: '3333333', tip: '4444444' },
    { n: 1, base: '5555555', tip: '6666666' },
  ])
})

test('carriedMinors: old shape reads the Deferred minors line and the Task 5 minor', () => {
  const c = carriedMinors(oldProgress)
  assert.equal(c.length, 2)
  assert.deepEqual(c[0], {
    text: 're-review input list at SKILL.md:149-150 should say "plus item 2\'s inputs"',
    task: 5,
    line: 8,
  })
  assert.equal(c[1].task, null)
  assert.equal(c[1].line, 10)
  assert.ok(c[1].text.startsWith('orphan wrap line in SKILL.md; reviewer.md'))
  assert.ok(c[1].text.endsWith('(already covered by "check every inner result").'))
})

test('carriedMinors: new shape reads the - lines under the carried heading', () => {
  const c = carriedMinors(newProgress)
  assert.equal(c.length, 2)
  assert.equal(c[0].task, 1)
  assert.ok(c[0].text.startsWith('`function name { …; }`'))
  assert.equal(c[0].line, 22)
  assert.equal(c[1].task, null)
  assert.ok(c[1].text.startsWith('plan: task briefs omit'))
  assert.deepEqual(carriedMinors('Task 2: complete (commits a..b, review clean; 2 minors deferred: x; y)')[0], { text: 'x; y', task: 2, line: 1 })
})

test('readReview: missing review is not run, never a pass', () => {
  assert.deepEqual(readReview(null), { verdict: null, fullCheck: 'not run', pinned: null, findings: [], read: false })
  assert.deepEqual(readReview(oldFiles.get('task-1-review.md') ?? null), { verdict: null, fullCheck: 'not run', pinned: null, findings: [], read: false })
  assert.equal(readReview('verdict: approved\nfull check: not run').fullCheck, 'not run')
})

test('readReview: the last verdict, check, pinned value and findings block win', () => {
  const r = readReview(newFiles.get('task-1-review.md'))
  assert.equal(r.verdict, 'approved')
  assert.equal(r.fullCheck, 'pass')
  assert.equal(r.pinned, 'none')
  assert.deepEqual(r.findings, [
    { severity: 'minor', text: '`function name { …; }` still allows cargo', check: 'soft' },
    { severity: 'important', text: 'summary open: omits the function-keyword blind spot', check: 'soft' },
  ])
  assert.equal(r.read, true)
})

test('readReview: branch review with changes requested', () => {
  const r = readReview(newFiles.get('branch-review.md'))
  assert.equal(r.verdict, 'changes_requested')
  assert.equal(r.fullCheck, 'fail')
  assert.equal(r.pinned, 'settings.json autoMode count 8')
  assert.deepEqual(r.findings.map((f) => [f.severity, f.check]), [
    ['critical', 'hard'], ['important', 'hard'], ['minor', 'soft'], [null, 'soft'], [null, null],
  ])
  assert.equal(r.findings[0].text, 'the run gate misses a chained cargo')
  assert.equal(r.findings[4].text, 'a note with no severity')
  assert.equal(r.read, true)
  for (const v of ['', 'empty.', 'none', '[]']) assert.equal(readReview('pinned_values_unplanned: ' + v).pinned, 'none')
})

test('readReview: real S27 review with ### Critical/Important/Minor subheadings and "Verdict:"', () => {
  const r = readReview(real('s27-task-1-review.md'))
  assert.equal(r.verdict, 'approved')
  assert.equal(r.fullCheck, 'pass')
  assert.equal(r.pinned, 'none')
  assert.deepEqual(r.findings.map((f) => [f.severity, f.check]), [['minor', 'soft'], ['minor', 'soft']])
  assert.ok(r.findings[0].text.startsWith('`function f { cargo t; }` (the keyword form'))
  assert.ok(r.findings[1].text.startsWith('`builtin builtin cd ...`'))
  assert.equal(r.read, true)
  const first = readReview(real('s27-task-1-review.md').split('\n---\n')[0])
  assert.equal(first.verdict, 'changes_requested')
  assert.deepEqual(first.findings.map((f) => f.severity), ['important', 'important', 'important', 'minor', 'minor'])
  assert.ok(first.findings[0].text.startsWith('Shell reserved words cause a silent allow'))
  assert.equal(first.findings[2].text, 'summary open: "none" is wrong. The reserved-word gap and the missing header blind spots are open.')
})

test('readReview: real S27 review with bare "minor:" lines heading the bullets', () => {
  const r = readReview(real('s27-task-2-review.md'))
  assert.equal(r.verdict, 'approved')
  assert.equal(r.fullCheck, 'pass')
  assert.equal(r.pinned, 'none')
  assert.deepEqual(r.findings.map((f) => [f.severity, f.check]), [['minor', 'soft'], ['minor', 'soft']])
  assert.ok(r.findings[0].text.startsWith('The task brief (task-2-brief.md)'))
  assert.equal(r.read, true)
})

test('readReview: subheading severity, none lines, unknown subheadings, verdict case', () => {
  const t = '## Findings\n### Critical\n- none\n### Important\n- a\n### Other\n- b\n- minor: c\n## Notes\n- d'
  assert.deepEqual(readReview(t).findings, [
    { severity: 'important', text: 'a', check: null },
    { severity: null, text: 'b', check: null },
    { severity: 'minor', text: 'c', check: null },
  ])
  assert.equal(readReview(t).read, false, 'an unknown subheading is not a recognised shape')
  assert.equal(readReview('VERDICT: Changes_Requested').verdict, 'changes_requested')
  const bare = '## Findings\ncritical: none\nimportant: the gate allows x — check: hard\nminor:\n- y'
  assert.deepEqual(readReview(bare).findings, [
    { severity: 'important', text: 'the gate allows x', check: 'hard' },
    { severity: 'minor', text: 'y', check: null },
  ])
  assert.equal(readReview(bare).read, true)
})

test('readReview: pinned reads the first token, the explanation is dropped', () => {
  const p = (v) => readReview('pinned_values_unplanned: ' + v).pinned
  assert.equal(p('none. The diff adds regex constants and fixtures only; no golden hash. — check: hard'), 'none')
  assert.equal(p('- none'), 'none')
  assert.equal(readReview('- pinned_values_unplanned: none. The only new constant is RESERVED — check: hard').pinned, 'none')
  assert.equal(p('empty'), 'none')
  assert.equal(p('none (no constant changed)'), 'none')
  assert.equal(p('MAX_DEPTH 5 → 6. Raised for nested shells — check: hard'), 'MAX_DEPTH 5 → 6')
  assert.equal(p('settings.json autoMode count 8 — check: hard'), 'settings.json autoMode count 8')
})

test('readReview: an empty pinned value is none only when no list follows it', () => {
  const p = (t) => readReview(t).pinned
  assert.equal(p('pinned_values_unplanned:\n- MAX_QUOTE_DEPTH = 8\n'), null)
  assert.equal(p('pinned_values_unplanned:\n\n  MAX_QUOTE_DEPTH = 8\n'), null)
  assert.equal(p('pinned_values_unplanned:\n* a\n'), null)
  assert.equal(p('pinned_values_unplanned:\n\nfault: unit\n'), 'none')
  assert.equal(p('pinned_values_unplanned:'), 'none')
  assert.equal(p('verdict: approved'), null)
})

test('readReview: none statements yield no finding and count as stated none', () => {
  for (const line of [
    'none', 'None.', '(none)', 'None found.', '0', '- none', '- None found.', '- (none)', '- None. — check: soft',
    '- critical: none', 'CRITICAL: 0', 'Critical: none. Important: none.', 'Critical: none. Important: none. Minor: 0.',
    '- Important: (none)',
  ]) {
    const r = readReview('## Findings\n' + line + '\n')
    assert.deepEqual(r.findings, [], line)
    assert.equal(r.read, true, line)
  }
  const mixed = readReview('## Findings\n### Critical\nnone\n### Important\n- 0\n### Minor\n- a — check: soft\n')
  assert.deepEqual(mixed.findings, [{ severity: 'minor', text: 'a', check: 'soft' }])
  assert.equal(mixed.read, true)
  assert.deepEqual(readReview('## Findings\nCritical: none. Important: the gate allows x\n').findings.length, 1)
})

test('readReview: trailer lines are not findings and end the read check', () => {
  const r = readReview('## Findings\n- minor: a\nverdict: approved\nfull_check: EXIT=0\nfull check: EXIT=0\npinned_values_unplanned: none\nfault: unit\nThe reviewer ran it twice.\n')
  assert.deepEqual(r.findings, [{ severity: 'minor', text: 'a', check: null }])
  assert.equal(r.read, true)
  assert.equal(r.verdict, 'approved')
  const only = readReview('## Findings\nVerdict: approved\nprose\n')
  assert.deepEqual(only.findings, [])
  assert.equal(only.read, false, 'no finding and no stated none')
})

test('readReview: read is false for unread shapes, with recognised findings still returned', () => {
  assert.equal(readReview('verdict: approved\n## Issues\n- a\n').read, false, 'no Findings block')
  assert.equal(readReview('## Findings\n\n## Notes\n').read, false, 'empty block')
  const numbered = readReview('## Findings\n### Important\n1. a\n2. b\n')
  assert.deepEqual(numbered.findings, [])
  assert.equal(numbered.read, false)
  const prose = readReview('## Findings\n- minor: a\n**Bold item.** text\n')
  assert.deepEqual(prose.findings, [{ severity: 'minor', text: 'a', check: null }])
  assert.equal(prose.read, false)
  const cont = readReview('## Findings\n- minor: a\n  continued here\n\t and here\n- b\n')
  assert.equal(cont.findings.length, 2)
  assert.equal(cont.read, true)
  assert.equal(readReview('## Findings\n  indented with no finding above\n- a\n').read, false)
})

test('taskSummary: review first, then report, else null', () => {
  const t1 = taskSummary(1, newFiles)
  assert.equal(t1.reviewed, true)
  assert.equal(t1.file, 'task-1-review.md')
  assert.equal(t1.lines.did, "a cargo gate denies cargo in a live run's worktree. It skips reserved words.")
  const t2 = taskSummary(2, newFiles)
  assert.deepEqual(t2, {
    lines: { did: 'a read log feeds the reads line', found: 'none', differs: 'none', open: 'none', safe: 'no pinned values changed' },
    reviewed: false,
    file: 'task-2-report.md',
  })
  assert.equal(taskSummary(3, newFiles), null)
  assert.equal(taskSummary(1, oldFiles), null)
  const noBlock = new Map([['task-4-review.md', 'verdict: approved'], ['task-4-report.md', '## Summary\ndid: x']])
  assert.equal(taskSummary(4, noBlock).file, 'task-4-report.md')
})

test('itemSections: dated decisions and evidence, open questions with sections', () => {
  const s = itemSections(item)
  assert.deepEqual(s.evidence, [
    { date: '2026-11-26', text: 'full check EXIT=0 (915/915) on the branch tip', line: 10 },
    { date: '2026-11-27', text: 'merged to main', line: 11 },
  ])
  assert.deepEqual(s.decisions, [
    { date: '2026-11-25', text: 'ruling (planner) — Task 2 keeps the T12 layout of the read log.', line: 15 },
    { date: '2026-11-26', text: 'owner — commit the 8-string autoMode text.', line: 16 },
  ])
  assert.deepEqual(s.questions, [
    { text: 'Should the gate cover `function name {`? See spec §5.12 and §7.5.', sections: ['§5.12', '§7.5'] },
    { text: 'Whether the read log stays on.', sections: [] },
  ])
  assert.deepEqual(itemSections('no sections'), { decisions: [], evidence: [], questions: [] })
})

test('decisionsFor: a task by whole-word Task n or Tn; other kinds get all', () => {
  const { decisions } = itemSections(item)
  assert.deepEqual(decisionsFor(decisions, { kind: 'task', n: 2 }), [decisions[0]])
  assert.deepEqual(decisionsFor(decisions, { kind: 'task', n: 1 }), [])
  assert.deepEqual(decisionsFor(decisions, { kind: 'task', n: 12 }), [decisions[0]])
  assert.deepEqual(decisionsFor(decisions, { kind: 'step' }), decisions)
  assert.deepEqual(decisionsFor([{ text: 'see T1, then Task 10' }], { kind: 'task', n: 1 }), [{ text: 'see T1, then Task 10' }])
})

test('whyOf: first sentence of the Goal or the Produces line', () => {
  const planText = '# P\n\n**Goal:** Give every node the unit pane of spec §7.2. Then re-run the trial.\n'
  assert.equal(whyOf({ kind: 'step', planText }), 'Give every node the unit pane of spec §7.2.')
  const taskSection = '### Task 1: X\n**Interfaces:**\n- Consumes: a\n- Produces: readers for the ledger. They never throw.\n'
  assert.equal(whyOf({ kind: 'task', taskSection }), 'readers for the ledger.')
  assert.equal(whyOf({ kind: 'task', taskSection: '- Produces (all pure): one line\n' }), 'one line')
  assert.equal(whyOf({ kind: 'task', taskSection: '- Produces (x):\n- next' }), null)
  assert.equal(whyOf({ kind: 'task', taskSection: '**Interfaces:**\n- Produces (all pure, never throwing):\n  - `taskRanges(progressText)` → a Map.\n' }), null)
  assert.equal(whyOf({ kind: 'criterion', planText }), null)
  assert.equal(whyOf({ kind: 'step', planText: 'no goal' }), null)
})

const odd = [undefined, null, 42, Object.create(null), {}, [], '\x00## Summary\n#|||', 'Task x: complete (commits ..)']

test('never throws on odd input', () => {
  for (const v of odd) {
    assert.ok(taskRanges(v) instanceof Map)
    assert.deepEqual(fixRanges(v), [])
    assert.deepEqual(carriedMinors(v), [])
    assert.equal(typeof readReview(v).fullCheck, 'string')
    assert.equal(taskSummary(v, v), null)
    assert.equal(taskSummary(1, v), null)
    assert.ok(Array.isArray(itemSections(v).decisions))
    assert.ok(Array.isArray(decisionsFor(v, v)))
    assert.deepEqual(decisionsFor([{ text: 'Task 1' }], { kind: 'task', n: v }), [])
    assert.equal(whyOf(v), null)
    assert.equal(whyOf({ kind: 'step', planText: v }), null)
  }
})
