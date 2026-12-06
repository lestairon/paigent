import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PASS_KEYS, readPasses } from '../../core/lib/review-passes.mjs'
import { PASS_BLOCK } from './reviewer-pass-lines-text.test.mjs'

const SUMMARY = ['## Summary', 'did: a', 'found: b', 'differs: none', 'open: none', 'safe: none']
const lines4 = (o = {}) => [
  `range: ${o.range ?? '00b6cd1..21acaf8'}`,
  `verdict: ${o.verdict ?? 'approved'}`,
  `fault: ${o.fault ?? '—'}`,
  `why: ${o.why ?? 'approved, nothing found'}`,
]
const pass = (head, o = {}) => [head, '', 'full check: EXIT=0', 'amend: none', '', ...lines4(o), '', ...SUMMARY, ''].join('\n')

test('one pass reads every field', () => {
  const r = readPasses(pass('# Task 1 review (S39, commit range 00b6cd1..21acaf8)'))
  assert.deepEqual(r.problems, [])
  assert.deepEqual(r.passes, [{
    n: 1, range: { base: '00b6cd1', tip: '21acaf8' }, verdict: 'approved', fault: null,
    why: 'approved, nothing found', exit: 0, wave: null, flagged: false,
  }])
})

test('three passes: re-review and fix wave headings', () => {
  const text = [
    pass('# Task 1 review'),
    pass('## Re-review 1', { range: 'aaaaaaa..bbbbbbb', verdict: 'changes_requested', fault: 'unit' }),
    pass('## Fix wave 1 re-review', { range: 'bbbbbbb..ccccccc' }),
  ].join('\n')
  const r = readPasses(text)
  assert.deepEqual(r.problems, [])
  assert.deepEqual(r.passes.map((p) => p.n), [1, 2, 3])
  assert.deepEqual(r.passes.map((p) => p.wave), [null, null, 1])
  assert.equal(r.passes[1].verdict, 'changes_requested')
  assert.equal(r.passes[1].fault, 'unit')
  assert.deepEqual(r.passes[2].range, { base: 'bbbbbbb', tip: 'ccccccc' })
})

test('only an exact ## Summary line ends a pass; ## Summary check does not', () => {
  const text = ['# Task 1 review', '## Summary check', 'checked', '', 'full check: EXIT=0', ...lines4(), '', ...SUMMARY].join('\n')
  const r = readPasses(text)
  assert.equal(r.passes.length, 1)
  assert.deepEqual(r.problems, [])
  assert.equal(r.passes[0].verdict, 'approved')
})

test('a Summary heading with trailing spaces still ends a pass', () => {
  const r = readPasses(pass('# t').replace('## Summary', '## Summary  '))
  assert.equal(r.passes.length, 1)
  assert.deepEqual(r.problems, [])
})

test('text after the last Summary block is a pass only with a verdict: line', () => {
  const none = readPasses(pass('# t') + '\n## Re-review 2\nVerdict: approved. all good\n')
  assert.equal(none.passes.length, 1)
  assert.deepEqual(none.problems, [])
  const tail = readPasses(pass('# t') + '\n## Re-review 2\nfull check: EXIT=0\n' + lines4().join('\n') + '\n')
  assert.equal(tail.passes.length, 2)
  assert.deepEqual(tail.problems, ['pass 2: no ## Summary'])
  assert.equal(tail.passes[1].verdict, 'approved')
})

test('within a pass the last line per key wins, and the Summary block is not read', () => {
  const text = [
    '# t', 'verdict: changes_requested', 'full check: EXIT=1', 'full check: EXIT=0',
    ...lines4(), 'why: second why',
    '## Summary', 'did: x', 'why: from the summary', 'verdict: changes_requested',
  ].join('\n')
  const r = readPasses(text)
  assert.deepEqual(r.problems, [])
  assert.equal(r.passes[0].verdict, 'approved')
  assert.equal(r.passes[0].why, 'second why')
  assert.equal(r.passes[0].exit, 0)
})

test('a full check line with trailing text reads its exit', () => {
  const text = pass('# t').replace('full check: EXIT=0', 'full check: EXIT=0 (node --test 1689 pass 0 fail; backlog-check clean)')
  const r = readPasses(text)
  assert.deepEqual(r.problems, [])
  assert.equal(r.passes[0].exit, 0)
  const bad = readPasses(pass('# t').replace('full check: EXIT=0', 'full check: EXIT=0x'))
  assert.equal(bad.passes[0].exit, null)
})

test('a full check line naming a reused check record reads its exit', () => {
  const r = readPasses(pass('# t').replace('full check: EXIT=0', 'full check: EXIT=0 (record task-4-check-1.json)'))
  assert.deepEqual(r.problems, [])
  assert.equal(r.passes[0].exit, 0)
})

test('flagged is true on a note or summary finding line', () => {
  const base = pass('# t')
  assert.equal(readPasses(base).passes[0].flagged, false)
  assert.equal(readPasses(base.replace('amend: none', '- note PASS_BLOCK: wrong line — check: soft')).passes[0].flagged, true)
  assert.equal(readPasses(base.replace('amend: none', '* summary found: harness quirk — check: soft')).passes[0].flagged, true)
  assert.equal(readPasses(base.replace('amend: none', '- notes are fine')).passes[0].flagged, false)
})

test('the S40 T2 shape: no-finding note and summary bullets do not flag; finding bullets do', () => {
  const base = pass('# t')
  const noFinding = [
    '- note check: every line of task-3-prep.md matches the commit (PASS_KEYS :10). No finding.',
    '- summary check: five lines match the diff and the plan.',
  ].join('\n')
  assert.equal(readPasses(base.replace('amend: none', noFinding)).passes[0].flagged, false)
  const real = '- note PASS_BLOCK line is off by two — check: soft (minor)\n- summary found line is stale — check: hard'
  assert.equal(readPasses(base.replace('amend: none', real)).passes[0].flagged, true)
  assert.equal(readPasses(base.replace('amend: none', noFinding + '\n- note X: wrong — check: hard')).passes[0].flagged, true)
})

test('each problem is one string naming its pass', () => {
  const cases = [
    [{ range: 'abc..def' }, 'pass 1: range "abc..def" is not <a>..<b>'],
    [{ verdict: 'maybe' }, 'pass 1: verdict "maybe" is not approved or changes_requested'],
    [{ fault: 'bad' }, 'pass 1: fault "bad" is not input, context, unit or —'],
    [{ why: '' }, 'pass 1: why is empty or holds |'],
    [{ why: 'a | b' }, 'pass 1: why is empty or holds |'],
  ]
  for (const [o, want] of cases) assert.deepEqual(readPasses(pass('# t', o)).problems, [want])
  for (const key of PASS_KEYS) {
    const text = pass('# t').split('\n').filter((l) => !l.startsWith(key + ':')).join('\n')
    assert.deepEqual(readPasses(text).problems, [`pass 1: no ${key}: line`])
  }
  const noExit = pass('# t').replace('full check: EXIT=0', 'full check: EXIT=zero')
  assert.deepEqual(readPasses(noExit).problems, ['pass 1: no full check: EXIT= line'])
  assert.equal(readPasses(noExit).passes[0].exit, null)
})

test('a file with no Summary block and no verdict line has no review pass', () => {
  assert.deepEqual(readPasses('# Task 1 review\nall fine\n'), { passes: [], problems: ['no review pass'] })
})

test('the S44 T8 shape gives problems and never throws', () => {
  const text = [
    '# Task 8 review (4eb4b8b..363c804)', 'full check: EXIT=0', 'verdict: changes_requested', 'fault: unit', 'amend: none',
    '## Summary', 'did: x', '',
    '# Re-review: fix round 1 (363c804..65d3ea7)', 'full check: EXIT=1', 'verdict: changes_requested', 'fault: context',
    '## Summary', 'did: y', '',
    '## Re-review 3 (full check)', 'full check: EXIT=0', 'Verdict: approved. The full check ended EXIT=0',
  ].join('\n')
  const r = readPasses(text)
  assert.equal(r.passes.length, 2)
  assert.ok(r.problems.length > 0)
  assert.ok(r.problems.includes('pass 1: no range: line'))
  assert.ok(r.problems.includes('pass 1: no why: line'))
})

test('non-string or empty input returns no review pass', () => {
  for (const v of [null, 42, '', undefined, {}]) {
    assert.deepEqual(readPasses(v), { passes: [], problems: ['no review pass'] })
  }
})

test('CRLF text reads like LF text', () => {
  const r = readPasses(pass('# t').replace(/\n/g, '\r\n'))
  assert.deepEqual(r.problems, [])
  assert.equal(r.passes[0].why, 'approved, nothing found')
})

test("reviewer.md's block names exactly PASS_KEYS", () => {
  assert.deepEqual(PASS_BLOCK.map((l) => l.slice(0, l.indexOf(':'))), PASS_KEYS)
})
