import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mapCommits } from '../lib/task-commits.mjs'

const f = (path, added, deleted) => ({ path, added, deleted })
const c = (h, subject, files) => ({ h, subject, files })

const commits = [
  c('c1', 'S35 T1: a', [f('.claude/tools/lib/a.mjs', 10, 2), f('.superpowers/sdd/p/task-1-report.md', 50, 0)]),
  c('c2', 'S35 T2: b', [f('.claude/tools/lib/b.mjs', 5, 1), f('.claude/tools/tests/b.test.mjs', 30, 0)]),
  c('c3', 'fix x', [f('.claude/tools/lib/b.mjs', 3, 3), f('docs/superpowers/plans/p.md', 9, 9)]),
  c('c4', 'S35: close-out', [f('.claude/backlog/index.md', 4, 4)]),
]
const progress = [
  '# progress',
  'Task 1: complete (c1)',
  'Task 3: complete (c2..c4)',
].join('\n')

test('subject tags, ledger range, sizes and fileTasks', () => {
  const r = mapCommits({ taskNums: [1, 2, 3, 4], commits, progress })
  assert.equal(r.byTask[1].method, 'subject')
  assert.equal(r.byTask[2].method, 'subject')
  assert.equal(r.byTask[3].method, 'ledger-range')
  assert.deepEqual(r.byTask[3].commits.map((x) => x.h), ['c3'])
  assert.equal(r.byTask[1].linesAdded, 10)
  assert.equal(r.byTask[1].linesDeleted, 2)
  assert.equal(r.byTask[1].sizeLines, 12)
  assert.equal(r.byTask[1].files, 1)
  assert.equal(r.byTask[1].kind, 'tool')
  assert.equal(r.byTask[2].sizeLines, 6 + 30)
  assert.equal(r.byTask[2].files, 2)
  assert.equal(r.byTask[3].sizeLines, 6)
  assert.equal(r.byTask[3].linesAdded, 3)
  assert.equal(r.byTask[3].linesDeleted, 3)
  assert.deepEqual(r.fileTasks, {
    '.claude/tools/lib/a.mjs': [1],
    '.claude/tools/lib/b.mjs': [2, 3],
    '.claude/tools/tests/b.test.mjs': [2],
  })
})

test('a task with neither method reads none and size 0', () => {
  const r = mapCommits({ taskNums: [1, 2, 3, 4], commits, progress })
  assert.deepEqual(r.byTask[4], { method: 'none', commits: [], linesAdded: 0, linesDeleted: 0, sizeLines: 0, files: 0, kind: 'none' })
})

test('a range whose ends are not in the list gives none', () => {
  const r = mapCommits({ taskNums: [3], commits, progress: 'Task 3: complete (zz1..zz9)' })
  assert.equal(r.byTask[3].method, 'none')
  const half = mapCommits({ taskNums: [3], commits, progress: 'Task 3: complete (c2..zz9)' })
  assert.equal(half.byTask[3].method, 'none')
  const back = mapCommits({ taskNums: [3], commits, progress: 'Task 3: complete (c4..c2)' })
  assert.equal(back.byTask[3].method, 'none')
})

test('the last matching progress line wins; a line with no range gives none', () => {
  const p = ['Task 3: first (zz1..zz9)', '- Task 3: again (c2..c3)'].join('\n')
  const r = mapCommits({ taskNums: [3], commits, progress: p })
  assert.equal(r.byTask[3].method, 'ledger-range')
  assert.deepEqual(r.byTask[3].commits.map((x) => x.h), ['c3'])
  const q = ['Task 3: first (c2..c3)', 'Task 3: redone, no range'].join('\n')
  assert.equal(mapCommits({ taskNums: [3], commits, progress: q }).byTask[3].method, 'none')
})

test('Task 1 does not read the Task 10 line', () => {
  const r = mapCommits({ taskNums: [3], commits, progress: 'Task 30: done (c2..c3)' })
  assert.equal(r.byTask[3].method, 'none')
})

test('short and long shas compare by prefix', () => {
  const long = [c('abc1234', 'x', [f('a.mjs', 1, 0)]), c('def5678', 'y', [f('b.mjs', 2, 0)]), c('0123456', 'z', [f('c.mjs', 4, 0)])]
  const p = 'Task 2: done (abc1234aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa..0123456bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb)'
  const r = mapCommits({ taskNums: [2], commits: long, progress: p })
  assert.deepEqual(r.byTask[2].commits.map((x) => x.h), ['def5678', '0123456'])
})

test('a subject for a task not in taskNums is ignored; skipped subjects never count', () => {
  const cs = [c('c1', 'S35 T9: z', [f('a.mjs', 1, 1)]), c('c2', 'S35 T1: close-out', [f('b.mjs', 1, 1)])]
  const r = mapCommits({ taskNums: [1], commits: cs, progress: '' })
  assert.equal(r.byTask[1].method, 'none')
  assert.deepEqual(r.fileTasks, {})
})

test('subject forms: Task N and task-N', () => {
  const cs = [c('c1', 'implement Task 1 thing', [f('a.rs', 5, 0)]), c('c2', 'work on task-2', [f('b.md', 3, 0)])]
  const r = mapCommits({ taskNums: [1, 2], commits: cs, progress: '' })
  assert.equal(r.byTask[1].method, 'subject')
  assert.equal(r.byTask[1].kind, 'rust')
  assert.equal(r.byTask[2].method, 'subject')
  assert.equal(r.byTask[2].kind, 'text')
})

test('files counts distinct paths across commits', () => {
  const cs = [c('c1', 'S35 T1: a', [f('a.mjs', 1, 0)]), c('c2', 'S35 T1: fix', [f('a.mjs', 2, 1)])]
  const r = mapCommits({ taskNums: [1], commits: cs, progress: '' })
  assert.equal(r.byTask[1].files, 1)
  assert.equal(r.byTask[1].sizeLines, 4)
  assert.deepEqual(r.fileTasks, { 'a.mjs': [1] })
})

test('binary or missing counts read as 0; bad input never throws', () => {
  const cs = [c('c1', 'S35 T1: a', [{ path: 'a.png', added: '-', deleted: '-' }, { path: 'b.mjs' }])]
  const r = mapCommits({ taskNums: [1], commits: cs, progress: '' })
  assert.equal(r.byTask[1].sizeLines, 0)
  assert.equal(r.byTask[1].files, 2)
  assert.deepEqual(mapCommits(undefined), { byTask: {}, fileTasks: {} })
  assert.deepEqual(mapCommits(null), { byTask: {}, fileTasks: {} })
  assert.deepEqual(mapCommits({}), { byTask: {}, fileTasks: {} })
  assert.doesNotThrow(() => mapCommits({ taskNums: [1], commits: [null, { h: 1 }, { files: 'x' }], progress: 5 }))
})
