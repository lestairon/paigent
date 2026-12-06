import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseWorktrees, stepIdOfBranch, pickFlights } from '../lib/view-worktrees.mjs'
import { parseItem } from '../../core/lib/backlog-parse.mjs'

const PORCELAIN = [
  'worktree /r', 'HEAD c825237', 'branch refs/heads/main', '',
  'worktree /r/.worktrees/S17-backlog-view', 'HEAD 1a2b3c4', 'branch refs/heads/step/S17-backlog-view', 'locked busy', '',
  'worktree /some/other', 'HEAD 9f8e7d6', 'detached', '',
  'worktree /bare.git', 'bare', '', '',
].join('\n')

test('parseWorktrees', () => {
  assert.deepEqual(parseWorktrees(PORCELAIN), [
    { path: '/r', head: 'c825237', branch: 'refs/heads/main' },
    { path: '/r/.worktrees/S17-backlog-view', head: '1a2b3c4', branch: 'refs/heads/step/S17-backlog-view' },
    { path: '/some/other', head: '9f8e7d6', branch: null },
    { path: '/bare.git', head: null, branch: null },
  ])
  assert.deepEqual(parseWorktrees(''), [])
})

test('stepIdOfBranch', () => {
  assert.equal(stepIdOfBranch('refs/heads/step/S17-backlog-view'), 'S17')
  assert.equal(stepIdOfBranch('step/K3-x'), 'K3')
  assert.equal(stepIdOfBranch('refs/heads/main'), null)
  assert.equal(stepIdOfBranch('refs/heads/step/-x'), null)
  assert.equal(stepIdOfBranch(null), null)
})

const item = (id, status) => parseItem(`---\nid: ${id}\ntitle: "t"\nkind: step\nstatus: ${status}\norder: 1\n---\n## Evidence\n`, id + '.md')
const wt = (path, branch, tipTime = null) => ({ path, head: 'h', branch, tipTime })

test('pickFlights', () => {
  const items = [item('S1', 'closed'), item('S2', 'planned'), item('S3', 'planned')]
  const f = pickFlights(items, [
    wt('/r', 'refs/heads/step/S2-main'),
    wt('/w/s2', 'refs/heads/step/S2-x'),
    wt('/w/s1', 'refs/heads/step/S1-old'),
    wt('/w/s9', 'refs/heads/step/S9-new'),
    wt('/w/s3a', 'refs/heads/step/S3-a', 100),
    wt('/w/s3b', 'refs/heads/step/S3-b', 200),
    wt('/w/det', null),
  ], '/r')
  assert.deepEqual([...f.keys()].sort(), ['S2', 'S3', 'S9'])
  assert.deepEqual(f.get('S2'), { path: '/w/s2', head: 'h', branch: 'refs/heads/step/S2-x', others: [] })
  assert.equal(f.get('S9').path, '/w/s9')
  assert.equal(f.get('S3').branch, 'refs/heads/step/S3-b')
  assert.deepEqual(f.get('S3').others, ['/w/s3a'])
})

test('pickFlights: null tipTime loses; tie goes to the smaller path', () => {
  const f = pickFlights([], [wt('/b', 'step/S4-a', 5), wt('/a', 'step/S4-b', 5), wt('/c', 'step/S4-c', null)], '/r')
  assert.equal(f.get('S4').path, '/a')
  assert.deepEqual(f.get('S4').others, ['/b', '/c'])
})
