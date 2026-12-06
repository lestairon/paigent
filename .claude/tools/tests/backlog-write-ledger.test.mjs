import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addAttempt, addCost, addHistory, addMeasures, addSuperseded, addTaskLine, setOwner } from '../../core/lib/backlog-write-ledger.mjs'
import { readAttempts, readHistory, readSuperseded } from '../../core/lib/ledger-blocks.mjs'
import { taskRanges } from '../lib/unit-record.mjs'

const HEAD = '# SDD ledger — plan: docs/superpowers/plans/p.md\n\nBranch `step/S9-x`, worktree `.worktrees/S9-x` (created 2026-11-27T21:27:47Z; plan written 2026-11-27).\n\n\n'
const COST = '## Cost\n| step | agent | model | tokens | duration |\n|---|---|---|---|---|\n| plan | planner | opus | 211789 | 838 s |\n'
const TASKS = '\nTask 1: complete (89cb1e7..73a34c0)\n'
const ATTEMPTS = '\n## Attempts\n| task | try | kind | fault | prep | why |\n|---|---|---|---|---|---|\n| T1 | 1 | first | — |  | approved (task-1-review.md) |\n'
const SUMMARY = '\n## Summary\ndid: x\nfound: x\ndiffers: none\nopen: none\nsafe: none\n'
const HISTORY = '\n## History\n- 2026-11-27 21:42 branch plan written: 1 task (p.md)\n'
const MEASURES = '\n## Measures\n- window: a .. b; transcripts: 1\n- text in force: cc54081\n- owner: not asked\n'
const CARRIED = '\n## Carried minors (deferred)\n- task-1: a minor\n'
const ledger = (parts = {}) =>
  HEAD + COST + (parts.tasks ?? TASKS) + (parts.attempts ?? ATTEMPTS) + SUMMARY + (parts.history ?? HISTORY) + (parts.measures ?? '') + CARRIED
const tailFrom = (text, marker) => text.slice(text.indexOf(marker))

// The text after the inserted line equals the text after the anchor, so every
// later block is untouched.
const insertedAfter = (before, after, anchor, line) => {
  const at = before.indexOf(anchor) + anchor.length
  assert.ok(at >= anchor.length, anchor)
  assert.equal(after, before.slice(0, at) + line + before.slice(at))
}

test('addCost writes the row under the last cost row', () => {
  const p = ledger()
  const r = addCost(p, { step: 'T1', agent: 'implementer', model: 'sonnet', tokens: '52246', seconds: '71' })
  insertedAfter(p, r.text, '| plan | planner | opus | 211789 | 838 s |\n', '| T1 | implementer | sonnet | 52246 | 71 s |\n')
  const empty = HEAD + '## Cost\n| step | agent | model | tokens | duration |\n|---|---|---|---|---|\n' + SUMMARY
  const e = addCost(empty, { step: 'plan', agent: 'planner', model: 'opus', tokens: '1', seconds: '2' })
  insertedAfter(empty, e.text, '|---|---|---|---|---|\n', '| plan | planner | opus | 1 | 2 s |\n')
  assert.ok(addCost(p, { step: 'T1', agent: 'a', model: 'm', tokens: 'x', seconds: '1' }).error)
  assert.ok(addCost(HEAD, { step: 'T1', agent: 'a', model: 'm', tokens: '1', seconds: '1' }).error)
})

test('addTaskLine writes the commits form under the last Task line, read by unit-record', () => {
  const p = ledger()
  const r = addTaskLine(p, { n: '2', range: '73a34c0..057fac4' })
  insertedAfter(p, r.text, 'Task 1: complete (89cb1e7..73a34c0)\n', 'Task 2: complete (commits 73a34c0..057fac4, review approved: task-2-review.md)\n')
  assert.deepEqual(taskRanges(r.text).get(2), { base: '73a34c0', tip: '057fac4' })
  const first = ledger({ tasks: '' })
  const f = addTaskLine(first, { n: '1', range: 'aaaaaaa..bbbbbbb', review: 'task-1-review-2.md' })
  insertedAfter(first, f.text, '| plan | planner | opus | 211789 | 838 s |\n', '\nTask 1: complete (commits aaaaaaa..bbbbbbb, review approved: task-1-review-2.md)\n')
  assert.ok(addTaskLine(p, { n: '2', range: 'main..HEAD' }).error)
})

test('addSuperseded writes a task line readSuperseded reads', () => {
  const p = ledger()
  const r = addSuperseded(p, { n: '3', by: '4,5' })
  insertedAfter(p, r.text, 'Task 1: complete (89cb1e7..73a34c0)\n', 'Task 3: superseded by 4, 5\n')
  assert.deepEqual(readSuperseded(r.text).get(3), [4, 5])
})

test('addAttempt writes the row under the last Attempts row; empty prep gives |  |', () => {
  const p = ledger()
  const r = addAttempt(p, { task: '2', try: '1', kind: 'first', why: 'approved', review: 'task-2-review.md' })
  insertedAfter(p, r.text, '| T1 | 1 | first | — |  | approved (task-1-review.md) |\n', '| T2 | 1 | first | — |  | approved (task-2-review.md) |\n')
  const x = readAttempts(p)
  const y = readAttempts(r.text)
  assert.equal(y.rows.length, x.rows.length + 1)
  assert.equal(y.unreadable, 0)
  const s = addAttempt(r.text, { task: '2', try: '2', kind: 'fix', fault: 'unit', prep: 'used', why: 'one finding', review: 'task-2-review-2.md' })
  assert.ok(s.text.includes('| T2 | 2 | fix | unit | used | one finding (task-2-review-2.md) |\n\n## Summary'))
  assert.ok(addAttempt(p, { task: '2', try: '1', kind: 'bogus', why: 'w', review: 'r.md' }).error)
})

test('addAttempt creates ## Attempts after the task lines when missing', () => {
  const p = ledger({ attempts: '' })
  const r = addAttempt(p, { task: '1', try: '1', kind: 'first', why: 'approved', review: 'task-1-review.md' })
  insertedAfter(p, r.text, 'Task 1: complete (89cb1e7..73a34c0)\n', '\n## Attempts\n| task | try | kind | fault | prep | why |\n|---|---|---|---|---|---|\n| T1 | 1 | first | — |  | approved (task-1-review.md) |\n')
  assert.equal(readAttempts(r.text).rows.length, 1)
})

test('addHistory writes the line under the last History line, and creates the heading after ## Summary', () => {
  const p = ledger()
  const r = addHistory(p, { date: '2026-11-27', time: '22:05', unit: 'T1', event: 'fix round', why: 'one finding', source: 'task-1-review.md' })
  insertedAfter(p, r.text, '- 2026-11-27 21:42 branch plan written: 1 task (p.md)\n', '- 2026-11-27 22:05 T1 fix round: one finding (task-1-review.md)\n')
  assert.equal(readHistory(r.text).lines.length, readHistory(p).lines.length + 1)
  assert.equal(readHistory(r.text).unreadable, 0)
  const none = ledger({ history: '' })
  const n = addHistory(none, { date: '2026-11-27', time: '22:05', unit: 'branch', event: 'catch-up', why: 'main moved', source: 'b.md' })
  insertedAfter(none, n.text, 'safe: none\n', '\n## History\n- 2026-11-27 22:05 branch catch-up: main moved (b.md)\n')
  assert.equal(tailFrom(n.text, '## Carried'), '## Carried minors (deferred)\n- task-1: a minor\n')
})

test('addMeasures places the block after ## History and before ## Carried minors; fails when it exists', () => {
  const p = ledger()
  const out = '## Measures\n- window: 2026-11-27T21:00Z .. 2026-11-27T23:00Z; transcripts: 3\n- turns: 40\n'
  const r = addMeasures(p, { text: out, sha: 'cc54081' })
  insertedAfter(p, r.text, '- 2026-11-27 21:42 branch plan written: 1 task (p.md)\n', '\n## Measures\n- window: 2026-11-27T21:00Z .. 2026-11-27T23:00Z; transcripts: 3\n- turns: 40\n- text in force: cc54081\n- owner: not asked\n')
  assert.ok(addMeasures(r.text, { text: out, sha: 'cc54081' }).error)
  assert.ok(addMeasures(ledger({ measures: MEASURES }), { text: out, sha: 'cc54081' }).error)
})

test('setOwner sets - owner: yes', () => {
  const p = ledger({ measures: MEASURES })
  const r = setOwner(p, { owner: 'yes' })
  assert.equal(r.text, p.replace('- owner: not asked\n', '- owner: yes\n'))
  assert.ok(setOwner(ledger(), { owner: 'yes' }).error)
  assert.ok(setOwner(p, { owner: 'maybe' }).error)
})
