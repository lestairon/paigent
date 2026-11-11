import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const CLI = join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-check.mjs')

const run = (root, ...args) => {
  const r = spawnSync(process.execPath, [CLI, '--root', root, ...args], { encoding: 'utf8' })
  return { code: r.status, out: r.stdout, err: r.stderr }
}
const tmp = () => mkdtempSync(join(tmpdir(), 'backlog-cli-'))
const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}
const step = (id, order, status, extra = '') =>
  `---\nid: ${id}\ntitle: "step ${id}"\nkind: step\nstatus: ${status}\norder: ${order}\n${extra}---\n## Evidence\n\n## Decisions\n`
const item = (root, id, text) => put(root, `.claude/backlog/items/${id}.md`, text)
const git = (root, ...args) => {
  const r = spawnSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...args], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  return r.stdout.trim()
}

test('--summary on a directory with no .claude/backlog exits 0 with one line', () => {
  const r = run(tmp(), '--summary')
  assert.equal(r.code, 0)
  assert.deepEqual(r.out.trim().split('\n'), ['backlog: no items'])
})

test('--summary exits 0 and reports errors when an item is unparseable', () => {
  const root = tmp()
  item(root, 'S1', step('S1', 1, 'planned'))
  item(root, 'S2', '---\nid: S2\n')
  const r = run(root, '--summary')
  assert.equal(r.code, 0)
  assert.match(r.out, /^errors: \d+ — run/m)
  assert.match(r.out, /current: S1/)
})

test('--check exits 1 and names the file for an unparseable item', () => {
  const root = tmp()
  item(root, 'S2', '---\nid: S2\n')
  const r = run(root, '--check')
  assert.equal(r.code, 1)
  assert.match(r.out, /- ✗ .*parse — .*S2\.md/)
})

test('write mode creates backlog.md; --check then exits 0', () => {
  const root = tmp()
  item(root, 'S1', step('S1', 1, 'planned'))
  assert.equal(run(root, '--check').code, 1, 'index does not exist yet')
  const w = run(root)
  assert.equal(w.code, 0, w.out + w.err)
  assert.match(readFileSync(join(root, '.claude/backlog.md'), 'utf8'), /\| S1 \| step \| planned \|/)
  assert.equal(run(root, '--check').code, 0)
})

test('a hand edit inside the generated region is index-stale; write mode repairs it and keeps the header', () => {
  const root = tmp()
  item(root, 'S1', step('S1', 1, 'planned'))
  run(root)
  const file = join(root, '.claude/backlog.md')
  const edited = `# My header\n\nHand-written note.\n\n${readFileSync(file, 'utf8').replace('| planned |', '| closed |')}`
  writeFileSync(file, edited)
  const c = run(root, '--check')
  assert.equal(c.code, 1)
  assert.match(c.out, /index-stale/)
  assert.equal(run(root).code, 0)
  const repaired = readFileSync(file, 'utf8')
  assert.match(repaired, /Hand-written note\./)
  assert.match(repaired, /\| S1 \| step \| planned \|/)
  assert.doesNotMatch(repaired, /\| S1 \| step \| closed \|/)
})

test('--check reports closed-not-on-main for a commit that is not an ancestor of main', () => {
  const root = tmp()
  git(root, 'init', '-q', '-b', 'main')
  put(root, 'a.txt', 'a')
  git(root, 'add', '.')
  git(root, 'commit', '-q', '-m', 'one')
  const onMain = git(root, 'rev-parse', '--short', 'HEAD')
  git(root, 'checkout', '-q', '-b', 'side')
  put(root, 'b.txt', 'b')
  git(root, 'add', '.')
  git(root, 'commit', '-q', '-m', 'two')
  const offMain = git(root, 'rev-parse', '--short', 'HEAD')
  item(root, 'S1', step('S1', 1, 'closed', `commit: ${onMain}\n`))
  item(root, 'S2', step('S2', 2, 'closed', `commit: ${offMain}\n`))
  run(root)
  const r = run(root, '--check')
  assert.equal(r.code, 1)
  assert.match(r.out, new RegExp(`- ✗ S2: closed-not-on-main — .*${offMain}`))
  assert.doesNotMatch(r.out, /S1: closed-not-on-main/)
})

test('--check reports a plan path that does not exist', () => {
  const root = tmp()
  item(root, 'S1', step('S1', 1, 'planned', 'plan: docs/nope.md\n'))
  run(root)
  assert.match(run(root, '--check').out, /- ✗ S1: missing-path — docs\/nope\.md/)
})

test('--summary shows a run whose process is alive and ignores one whose process is gone', () => {
  const root = tmp()
  item(root, 'S1', step('S1', 1, 'planned'))
  const marker = (pid) => put(root, '.claude/.cache/run.json', JSON.stringify({ name: 'D1 shock', db: 'aw-d1-2', max_usd: 2, started: '2026-11-10T09:00Z', pid }))
  marker(process.pid)
  assert.match(run(root, '--summary').out, /^run in progress: D1 shock on aw-d1-2, cap \$2, since 2026-11-10T09:00Z$/m)
  const dead = spawnSync(process.execPath, ['-e', '0'])
  marker(dead.pid)
  assert.doesNotMatch(run(root, '--summary').out, /run in progress/)
})

test('--summary survives a corrupt run marker', () => {
  const root = tmp()
  item(root, 'S1', step('S1', 1, 'planned'))
  put(root, '.claude/.cache/run.json', '{not json')
  const r = run(root, '--summary')
  assert.equal(r.code, 0)
  assert.match(r.out, /current: S1/)
  assert.doesNotMatch(r.out, /run in progress/)
})

test('an unknown flag exits 2 with usage on stderr', () => {
  const r = run(tmp(), '--bogus')
  assert.equal(r.code, 2)
  assert.match(r.err, /usage/)
})
