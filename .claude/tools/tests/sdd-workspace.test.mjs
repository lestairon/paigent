import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync, execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), '..', 'sdd', 'workspace.ts')
const made = []

function tmp() {
  const d = realpathSync(mkdtempSync(join(tmpdir(), 'sdd-ws-')))
  made.push(d)
  return d
}
function repo() {
  const d = tmp()
  execFileSync('git', ['init', '-q', d])
  return d
}
function plan(dir, rel) {
  const p = join(dir, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, '# Plan\n')
  return p
}
function run(cwd, ...args) {
  return spawnSync('node', [SCRIPT, ...args], { cwd, encoding: 'utf8' })
}

after(() => { for (const d of made) rmSync(d, { recursive: true, force: true }) })

test('prints the workspace and writes a repo-relative plan-path', () => {
  const r = repo()
  plan(r, 'docs/plans/alpha.md')
  const out = run(r, 'docs/plans/alpha.md')
  assert.equal(out.status, 0)
  const ws = join(r, '.superpowers/sdd/alpha')
  assert.equal(out.stdout, ws + '\n')
  assert.equal(readFileSync(join(ws, 'plan-path'), 'utf8'), 'docs/plans/alpha.md\n')
})

test('a plan outside the repo gets an absolute marker', () => {
  const r = repo()
  const other = tmp()
  const p = plan(other, 'beta.md')
  const out = run(r, p)
  assert.equal(out.status, 0)
  assert.equal(readFileSync(join(r, '.superpowers/sdd/beta/plan-path'), 'utf8'), p + '\n')
})

test('same basename in other directories gets parent suffix then a counter', () => {
  const r = repo()
  plan(r, 'a/same.md')
  plan(r, 'b/same.md')
  plan(r, 'c/same.md')
  const base = join(r, '.superpowers/sdd')
  assert.equal(run(r, 'a/same.md').stdout, join(base, 'same') + '\n')
  assert.equal(run(r, 'b/same.md').stdout, join(base, 'same-b') + '\n')
  assert.equal(run(r, 'c/same.md').stdout, join(base, 'same-c') + '\n')
  mkdirSync(join(base, 'same-c-2'), { recursive: true })
  writeFileSync(join(base, 'same-c-2/plan-path'), 'elsewhere.md\n')
  plan(r, 'x/c/same.md')
  assert.equal(run(r, 'x/c/same.md').stdout, join(base, 'same-c-3') + '\n')
  // rerun of the first plan keeps its directory
  assert.equal(run(r, 'a/same.md').stdout, join(base, 'same') + '\n')
})

test('a marker-less existing directory is adopted', () => {
  const r = repo()
  plan(r, 'p/old.md')
  const dir = join(r, '.superpowers/sdd/old')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'task-1-brief.md'), 'x')
  const out = run(r, 'p/old.md')
  assert.equal(out.stdout, dir + '\n')
  assert.equal(readFileSync(join(dir, 'plan-path'), 'utf8'), 'p/old.md\n')
  assert.ok(existsSync(join(dir, 'task-1-brief.md')))
})

test('.gitignore is written when absent and never overwritten', () => {
  const r = repo()
  plan(r, 'g.md')
  run(r, 'g.md')
  assert.equal(readFileSync(join(r, '.superpowers/sdd/.gitignore'), 'utf8'), '*\n')
  const r2 = repo()
  plan(r2, 'g.md')
  mkdirSync(join(r2, '.superpowers/sdd'), { recursive: true })
  const custom = '!keep.md\nnode_modules\n'
  writeFileSync(join(r2, '.superpowers/sdd/.gitignore'), custom)
  run(r2, 'g.md')
  assert.equal(readFileSync(join(r2, '.superpowers/sdd/.gitignore'), 'utf8'), custom)
})

test('-C works from another cwd', () => {
  const r = repo()
  plan(r, 'c.md')
  const out = run(tmp(), '-C', r, 'c.md')
  assert.equal(out.status, 0)
  assert.equal(out.stdout, join(r, '.superpowers/sdd/c') + '\n')
})

test('usage, bad -C, missing plan and non-repo cwd exit 2', () => {
  const r = repo()
  plan(r, 'e.md')
  assert.equal(run(r).status, 2)
  assert.equal(run(r, 'e.md', 'extra').status, 2)
  const badC = run(r, '-C', join(r, 'nope'), 'e.md')
  assert.equal(badC.status, 2)
  assert.match(badC.stderr, /bad -C directory/)
  const missing = run(r, 'missing.md')
  assert.equal(missing.status, 2)
  assert.match(missing.stderr, /no such plan file: missing\.md/)
  const nonRepo = tmp()
  plan(nonRepo, 'e.md')
  const nr = run(nonRepo, 'e.md')
  assert.equal(nr.status, 2)
  assert.match(nr.stderr, /SDD scripts must run from inside the git working tree/)
  assert.match(nr.stderr, /git said: /)
})
