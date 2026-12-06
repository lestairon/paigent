import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addAttempt, addCost, addHistory, addMeasures, addTaskLine } from '../../core/lib/backlog-write-ledger.mjs'
import { addPreflight, initLedger } from '../../core/lib/backlog-write-ledger-init.mjs'
import { readLedger } from '../../core/lib/view-ledger.mjs'
import { blockSections } from '../../core/lib/ledger-blocks.mjs'

const F = {
  plan: 'docs/superpowers/plans/p.md',
  branch: 'step/S9-x',
  worktree: '.worktrees/S9-x',
  created: '2026-11-28T04:32:32Z',
  written: '2026-11-27',
}
const HEAD =
  '# SDD ledger — plan: docs/superpowers/plans/p.md\n\nBranch `step/S9-x`, worktree `.worktrees/S9-x` (created 2026-11-28T04:32:32Z; plan written 2026-11-27).\n\n' +
  '## Cost\n| step | agent | model | tokens | duration |\n|---|---|---|---|---|\n'
const PRE = '## Pre-flight scan\n| scope | what was checked | finding |\n|---|---|---|\n'
const ok = (r) => {
  assert.equal(r.error, undefined, r.error)
  return r.text
}
const pf = (text, scope = 'plan', what = 'pairs', finding = 'none') => ok(addPreflight(text, { scope, what, finding }))
const order = (text) => text.split('\n').filter((l) => l.startsWith('## '))

test('initLedger writes the title, the Branch line and the empty cost table', () => {
  assert.equal(ok(initLedger(F)), HEAD)
})

test('initLedger refuses a field that is empty, has a newline, or a bad date', () => {
  for (const bad of [{ plan: '' }, { branch: 'a\nb' }, { worktree: undefined }, { created: '2026-11-28' }, { written: '28 Nov' }, { plan: 'a`b' }]) {
    assert.ok(initLedger({ ...F, ...bad }).error, JSON.stringify(bad))
  }
})

test('a fresh ledger takes every other write and every reader reads it', () => {
  let t = ok(initLedger(F))
  t = ok(addCost(t, { step: 'plan', agent: 'planner', model: 'opus', tokens: '100', seconds: '10' }))
  t = ok(addCost(t, { step: 'T1', agent: 'implementer', model: 'sonnet', tokens: '200', seconds: '20' }))
  t = pf(t)
  t = ok(addTaskLine(t, { n: '1', range: 'aaaaaaa..bbbbbbb' }))
  t = ok(addAttempt(t, { task: '1', try: '1', kind: 'first', why: 'approved', review: 'task-1-review.md' }))
  t = ok(addHistory(t, { date: '2026-11-28', time: '05:00', unit: 'T1', event: 'fix round', why: 'w', source: 's.md' }))
  t = ok(addMeasures(t, { text: '## Measures\n- turns: 1\n', sha: 'abcdef0' }))
  assert.deepEqual(order(t), ['## Cost', '## Pre-flight scan', '## Attempts', '## History', '## Measures'])
  const l = readLedger(t)
  assert.equal(l.cost.get(1).tokens, 200)
  assert.equal(l.attempts.length, 1)
  assert.equal(l.history.length, 1)
  assert.equal(l.unreadable.attempts, 0)
  assert.ok(t.indexOf('Task 1: complete') < t.indexOf('## Pre-flight scan'))
})

test('addPreflight creates the heading and the header rows, right after the cost block and before ## Attempts', () => {
  const t = pf(ok(initLedger(F)), 'plan (one task)', 'task pairs sharing a file', 'none: no pairs')
  assert.equal(t, HEAD + '\n' + PRE + '| plan (one task) | task pairs sharing a file | none: no pairs |\n')
  const withLater = HEAD + '\nTask 1: complete (aaaaaaa..bbbbbbb, review approved: task-1-review.md)\n\n## Attempts\n| task | try | kind | fault | prep | why |\n|---|---|---|---|---|---|\n\n## Summary\ndid: x\n'
  const u = pf(withLater)
  assert.equal(u, HEAD + '\nTask 1: complete (aaaaaaa..bbbbbbb, review approved: task-1-review.md)\n\n' + PRE + '| plan | pairs | none |\n\n## Attempts\n| task | try | kind | fault | prep | why |\n|---|---|---|---|---|---|\n\n## Summary\ndid: x\n')
})

test('addPreflight puts a second row under the last row and leaves a prose line after the table', () => {
  const base = HEAD + '\n' + PRE + '| plan | pairs | none |\n\nPre-flight scan clean.\n\n## Attempts\n'
  assert.equal(pf(base, 'T1', 'text', 'clean'), base.replace('| plan | pairs | none |\n', '| plan | pairs | none |\n| T1 | text | clean |\n'))
})

test('addPreflight adds the header rows under an existing heading that has none', () => {
  const base = HEAD + '\n## Pre-flight scan\n\n## Attempts\n'
  assert.equal(pf(base), HEAD + '\n' + PRE + '| plan | pairs | none |\n\n## Attempts\n')
})

test('addPreflight refuses a cell with a pipe, a newline or nothing', () => {
  const t = ok(initLedger(F))
  for (const bad of [{ scope: 'a|b' }, { what: 'a\nb' }, { finding: '' }, { scope: undefined }]) {
    assert.ok(addPreflight(t, { scope: 's', what: 'w', finding: 'f', ...bad }).error, JSON.stringify(bad))
  }
})

test('addHistory and addMeasures add a missing block in the block order', () => {
  const noSummary = HEAD + '\n## Attempts\n| task | try | kind | fault | prep | why |\n|---|---|---|---|---|---|\n| T1 | 1 | first | — |  | a (r.md) |\n'
  const h = ok(addHistory(noSummary, { date: '2026-11-28', unit: 'T1', event: 'e', why: 'w', source: 's' }))
  assert.equal(h, noSummary + '\n## History\n- 2026-11-28 T1 e: w (s)\n')
  const m = ok(addMeasures(h, { text: '## Measures\n- turns: 1\n', sha: 'abcdef0' }))
  assert.deepEqual(order(m), ['## Cost', '## Attempts', '## History', '## Measures'])
  // History missing while Measures and a later block exist: it lands before Measures.
  const later = noSummary + '\n## Summary\ndid: x\n\n## Measures\n- turns: 1\n- text in force: abcdef0\n- owner: not asked\n'
  const h2 = ok(addHistory(later, { date: '2026-11-28', unit: 'T1', event: 'e', why: 'w', source: 's' }))
  assert.deepEqual(order(h2), ['## Cost', '## Attempts', '## Summary', '## History', '## Measures'])
  assert.equal(blockSections(h2, 'History')[0].filter((l) => l !== '').length, 1)
  // Measures missing with a Carried block after: before it.
  const carried = later.replace(/\n## Measures[^]*$/, '\n## Carried minors (deferred)\n- a\n')
  const m2 = ok(addMeasures(carried, { text: '## Measures\n- turns: 1\n', sha: 'abcdef0' }))
  assert.deepEqual(order(m2), ['## Cost', '## Attempts', '## Summary', '## Measures', '## Carried minors (deferred)'])
})

test('addAttempt takes a task written T<n>', () => {
  const t = ok(addAttempt(ok(initLedger(F)), { task: 'T3', try: '1', kind: 'first', why: 'approved', review: 'task-3-review.md' }))
  assert.ok(t.includes('| T3 | 1 | first | — |  | approved (task-3-review.md) |\n'))
  assert.ok(addAttempt(ok(initLedger(F)), { task: 'TT3', try: '1', kind: 'first', why: 'w', review: 'r.md' }).error)
})
