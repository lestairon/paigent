import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const TOOLS = join(dirname(fileURLToPath(import.meta.url)), '..')
const MARKER = join(TOOLS, 'run-marker.mjs')
const BACKLOG = join(TOOLS, 'backlog-check.mjs')

const marker = (...args) => {
  const r = spawnSync(process.execPath, [MARKER, ...args], { encoding: 'utf8' })
  return { code: r.status, out: r.stdout, err: r.stderr }
}
const summary = (root) =>
  spawnSync(process.execPath, [BACKLOG, '--summary', '--root', root], { encoding: 'utf8' }).stdout
const tmp = () => mkdtempSync(join(tmpdir(), 'run-marker-'))
// The digest prints a run line only when the root has at least one backlog item.
const withItem = (root) => {
  mkdirSync(join(root, '.claude', 'backlog', 'items'), { recursive: true })
  writeFileSync(
    join(root, '.claude', 'backlog', 'items', 'S1.md'),
    '---\nid: S1\ntitle: "step S1"\nkind: step\nstatus: planned\norder: 1\n---\n## Evidence\n\n## Decisions\n',
  )
  return root
}
const file = (root) => join(root, '.claude', '.cache', 'run.json')

test('write records the run; the digest shows it; clear removes it', () => {
  const root = withItem(tmp())
  const w = marker('write', '--root', root, '--name', 'd1-shock', '--db', 'agent-world-d1-2', '--max-usd', '2.5', '--pid', String(process.pid))
  assert.equal(w.code, 0, w.err)
  const run = JSON.parse(readFileSync(file(root), 'utf8'))
  assert.equal(run.name, 'd1-shock')
  assert.equal(run.db, 'agent-world-d1-2')
  assert.equal(run.max_usd, 2.5)
  assert.equal(run.pid, process.pid)
  assert.match(run.started, /^\d{4}-\d\d-\d\dT\d\d:\d\dZ$/)
  assert.match(summary(root), /^run in progress: d1-shock on agent-world-d1-2, cap \$2\.5, since /m)

  const c = marker('clear', '--root', root)
  assert.equal(c.code, 0, c.err)
  assert.equal(existsSync(file(root)), false)
  assert.doesNotMatch(summary(root), /run in progress/)
})

test('write stores --worktree and --state-dir as given; the digest names the worktree', () => {
  const root = withItem(tmp())
  const w = marker('write', '--root', root, '--name', 'n', '--db', 'd', '--max-usd', '1', '--pid', String(process.pid), '--worktree', 'rel/wt', '--state-dir', '/s/state')
  assert.equal(w.code, 0, w.err)
  const run = JSON.parse(readFileSync(file(root), 'utf8'))
  assert.equal(run.worktree, 'rel/wt')
  assert.equal(run.state_dir, '/s/state')
  assert.match(summary(root), /, worktree rel\/wt$/m)
})

test('write without --worktree records the cwd git toplevel and no state_dir', () => {
  const root = tmp()
  const top = spawnSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).stdout.trim()
  const w = marker('write', '--root', root, '--name', 'n', '--db', 'd', '--max-usd', '1', '--pid', String(process.pid))
  assert.equal(w.code, 0, w.err)
  const run = JSON.parse(readFileSync(file(root), 'utf8'))
  assert.equal(run.worktree, top)
  assert.equal('state_dir' in run, false)
})

test('write outside a git checkout records the cwd', () => {
  const root = tmp()
  const cwd = tmp()
  const r = spawnSync(process.execPath, [MARKER, 'write', '--root', root, '--name', 'n', '--db', 'd', '--max-usd', '1', '--pid', String(process.pid)], { encoding: 'utf8', cwd, env: { ...process.env, GIT_CEILING_DIRECTORIES: dirname(cwd) } })
  assert.equal(r.status, 0, r.stderr)
  assert.equal(JSON.parse(readFileSync(file(root), 'utf8')).worktree, realpathSync(cwd))
})

test('clear with no marker exits 0', () => {
  assert.equal(marker('clear', '--root', tmp()).code, 0)
})

for (const pid of ['0', '1', '-5', 'abc', '2.5']) {
  test(`--pid ${pid} exits 2 and writes nothing`, () => {
    const root = tmp()
    const w = marker('write', '--root', root, '--name', 'n', '--db', 'd', '--max-usd', '1', '--pid', pid)
    assert.equal(w.code, 2)
    assert.equal(existsSync(file(root)), false)
  })
}

test('a missing --pid exits 2 and writes nothing', () => {
  const root = tmp()
  const w = marker('write', '--root', root, '--name', 'n', '--db', 'd', '--max-usd', '1')
  assert.equal(w.code, 2)
  assert.equal(existsSync(file(root)), false)
})

test('without --root the marker goes to the main checkout, not the worktree', () => {
  // Resolves the same path the tool does, without writing there.
  const common = spawnSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8', cwd: TOOLS }).stdout.trim()
  const r = marker('where')
  assert.equal(r.code, 0, r.err)
  assert.equal(r.out.trim(), join(dirname(common), '.claude', '.cache', 'run.json'))
})
