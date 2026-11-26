// Fixture-repository test of git.mjs's numstat call (S31 Task 3): ranges, the merge guard,
// refused ranges, a non-repository root, and no writes.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync, readdirSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { logNumstat, RANGE } from '../backlog-view/git.mjs'
import { parseNumstat, mergeChecked } from '../lib/unit-changed.mjs'

const git = (root, ...args) => {
  const r = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' })
  if (r.status !== 0) throw new Error('git ' + args.join(' ') + ': ' + r.stderr)
  return r.stdout.trim()
}
const listing = (dir, base = '') =>
  readdirSync(join(dir, base)).filter((n) => !(base === '' && n === '.git')).sort().flatMap((n) => {
    const rel = base ? base + '/' + n : n
    const s = statSync(join(dir, rel))
    return s.isDirectory() ? [rel + '/', ...listing(dir, rel)] : [rel + ' ' + s.size + ' ' + s.mtimeMs]
  })

test('logNumstat on a fixture repository', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'bv-git-'))
  const notRepo = mkdtempSync(join(tmpdir(), 'bv-norepo-'))
  t.after(() => { rmSync(root, { recursive: true, force: true }); rmSync(notRepo, { recursive: true, force: true }) })
  git(root, 'init', '-q', '-b', 'main')
  git(root, 'config', 'user.name', 'Fixture')
  git(root, 'config', 'user.email', 'fixture@example.invalid')
  git(root, 'config', 'commit.gpgsign', 'false')
  writeFileSync(join(root, 'base.txt'), 'base\n')
  git(root, 'add', '.')
  git(root, 'commit', '-q', '-m', 'base')
  const plain = git(root, 'rev-parse', 'HEAD')
  git(root, 'checkout', '-q', '-b', 'step/S1-x')
  writeFileSync(join(root, 'a.txt'), 'one\ntwo\n')
  git(root, 'add', '.')
  git(root, 'commit', '-q', '-m', 'first')
  writeFileSync(join(root, 'a.txt'), 'one\n')
  writeFileSync(join(root, 'b.txt'), 'b\n')
  git(root, 'add', '.')
  git(root, 'commit', '-q', '-m', 'second')
  const head = git(root, 'rev-parse', 'HEAD')
  const first = git(root, 'rev-parse', 'HEAD^1')

  const before = listing(root)
  const flight = parseNumstat(logNumstat(root, 'main..' + head))
  assert.deepEqual(flight.map((c) => c.sha), [head, first])
  assert.deepEqual(flight[0].files, [
    { path: 'a.txt', added: 0, deleted: 1 },
    { path: 'b.txt', added: 1, deleted: 0 },
  ])
  assert.deepEqual(flight[1].files, [{ path: 'a.txt', added: 2, deleted: 0 }])
  assert.deepEqual(listing(root), before)

  git(root, 'checkout', '-q', 'main')
  git(root, 'merge', '-q', '--no-ff', '-m', 'Merge step/S1-x', 'step/S1-x')
  const merge = git(root, 'rev-parse', 'HEAD')

  const before2 = listing(root)
  const log = parseNumstat(logNumstat(root, merge + '^1..' + merge))
  assert.deepEqual(log.map((c) => c.sha), [merge, head, first])
  assert.equal(log[0].parents.length, 2)
  assert.deepEqual(log[0].files, [])
  assert.equal(log[0].subject, 'Merge step/S1-x')
  assert.match(log[0].date, /^\d{4}-\d{2}-\d{2}$/)
  assert.deepEqual(log.slice(1).map((c) => c.files), flight.map((c) => c.files))
  assert.equal(mergeChecked(log, merge), log)
  assert.equal(mergeChecked(log, merge.slice(0, 7)), log)

  const one = parseNumstat(logNumstat(root, plain + '^1..' + plain))
  // plain is the root commit, so its ^1 does not exist: git fails, the text is ''.
  assert.deepEqual(one, [])
  const single = parseNumstat(logNumstat(root, first + '^1..' + first))
  assert.deepEqual(single.map((c) => c.sha), [first])
  assert.equal(mergeChecked(single, first), null)

  assert.equal(logNumstat(root, 'HEAD; rm -rf /'), '')
  assert.equal(logNumstat(root, '--all'), '')
  assert.equal(logNumstat(root, 'main..' + head + ' --all'), '')
  assert.equal(logNumstat(root, undefined), '')
  assert.equal(logNumstat(notRepo, 'main..' + head), '')
  assert.equal(logNumstat(undefined, 'main..' + head), '')
  assert.deepEqual(listing(root), before2)
  assert.deepEqual(listing(notRepo), [])
})

test('RANGE accepts only the two range forms', () => {
  const s = '0123456789abcdef0123456789abcdef01234567'
  for (const ok of ['main..' + s, 'main..abc1234', s + '^1..' + s, 'abc1234..def5678']) assert.match(ok, RANGE)
  for (const no of ['HEAD', '--all', 'main..HEAD', s + '^2..' + s, 'main...' + s, 'main..' + s + '\n', 'abc12..def5678', 'main..' + s + '0'])
    assert.doesNotMatch(no, RANGE)
})
