import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, realpathSync, statSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import {
  ALLOWED_TOP, MAX_BYTES, normaliseRel, refusal, linkCandidates, resolveServable,
} from '../lib/view-paths.mjs'

test('normaliseRel accepts and cleans repo paths', () => {
  assert.equal(normaliseRel('docs/a.md'), 'docs/a.md')
  assert.equal(normaliseRel('./docs/a.md#x'), 'docs/a.md')
  assert.equal(normaliseRel('docs/x/../a.md'), 'docs/a.md')
  assert.equal(normaliseRel('docs/./a.md'), 'docs/a.md')
})

test('normaliseRel rejects climbing, absolute, backslash, NUL, schemes, empty', () => {
  for (const bad of ['../x', 'docs/../../x', '/etc/passwd', 'docs\\a.md', 'docs/a.md\0', 'file:///etc/passwd',
    'javascript:alert(1)', '', '#x', '.', './', 'docs/..']) {
    assert.equal(normaliseRel(bad), null, JSON.stringify(bad))
  }
})

test('refusal reasons', () => {
  const cases = {
    '.env': 'env file',
    'docs/.env.local': 'env file',
    'bench/x/.envrc': 'env file',
    '.git/config': 'git metadata',
    'docs/.git/x': 'git metadata',
    'crates/lab/target/x.md': 'build output',
    '.claude/settings.json': 'not under an allowed directory',
    '.claude/backlog.md': 'not under an allowed directory',
    '.worktrees/S1/docs/a.md': 'not under an allowed directory',
    'src/x': 'not under an allowed directory',
    'README.md': 'not under an allowed directory',
    'docs/.ENV': 'env file',
    'bench/.Env.local': 'env file',
    'docs/.Git/config': 'git metadata',
    'crates/lab/TARGET/x.md': 'build output',
  }
  for (const [rel, reason] of Object.entries(cases)) assert.equal(refusal(rel), reason, rel)
})

test('every allowed top is servable by name', () => {
  assert.equal(ALLOWED_TOP.length, 7)
  for (const top of ALLOWED_TOP) assert.equal(refusal(top + 'x.md'), null, top)
})

test('linkCandidates: root relative first, then file relative', () => {
  assert.deepEqual(linkCandidates('progress.md', '.superpowers/sdd/p/x.md'), ['progress.md', '.superpowers/sdd/p/progress.md'])
  assert.deepEqual(linkCandidates('docs/a.md', 'x.md'), ['docs/a.md'])
  assert.deepEqual(linkCandidates('../../x', 'docs/a.md'), [])
})

function fixture() {
  const R = mkdtempSync(join(tmpdir(), 'view-paths-root-'))
  const O = mkdtempSync(join(tmpdir(), 'view-paths-out-'))
  mkdirSync(join(R, 'docs', 'dir'), { recursive: true })
  mkdirSync(join(R, 'bench'))
  mkdirSync(join(R, '.worktrees', 'S1', 'docs'), { recursive: true })
  writeFileSync(join(R, 'docs', 'a.md'), '# a\n')
  writeFileSync(join(R, 'bench', 'n.md'), 'n\n')
  writeFileSync(join(R, '.env'), 'SECRET=x\n')
  writeFileSync(join(R, 'docs', 'big.md'), Buffer.alloc(MAX_BYTES + 1, 'a'))
  writeFileSync(join(R, '.worktrees', 'S1', 'docs', 'w.md'), 'w\n')
  writeFileSync(join(O, 'outside.md'), 'out\n')
  symlinkSync(join(O, 'outside.md'), join(R, 'docs', 'out.md'))
  symlinkSync('../bench/n.md', join(R, 'docs', 'in.md'))
  symlinkSync('../.env', join(R, 'docs', 'env.md'))
  symlinkSync('..', join(R, 'docs', 'up'))
  const calls = []
  const fsx = {
    realpathSync: (p) => { calls.push(p); return realpathSync(p) },
    statSync: (p) => { calls.push(p); return statSync(p) },
  }
  const roots = { main: R, 'wt:S1': join(R, '.worktrees', 'S1') }
  const cleanup = () => { rmSync(R, { recursive: true, force: true }); rmSync(O, { recursive: true, force: true }) }
  return { R, roots, fsx, calls, cleanup }
}

test('resolveServable on a real tree', (t) => {
  const { roots, fsx, calls, cleanup } = fixture()
  t.after(cleanup)
  const ok = resolveServable(roots, 'main', 'docs/a.md', fsx)
  assert.equal(ok.ok, true)
  assert.equal(ok.size, 4)
  assert.equal(ok.abs, join(roots.main, 'docs', 'a.md'))

  const inside = resolveServable(roots, 'main', 'docs/in.md', fsx)
  assert.equal(inside.ok, true)
  assert.ok(inside.real.endsWith(join('bench', 'n.md')), inside.real)

  const expect = (root, rel, status, reason) => {
    const r = resolveServable(roots, root, rel, fsx)
    assert.equal(r.ok, false, root + ' ' + rel)
    assert.equal(r.status, status, root + ' ' + rel)
    if (reason) assert.equal(r.reason, reason, root + ' ' + rel)
  }
  expect('main', 'docs/out.md', 403, 'outside the root')
  expect('main', 'docs/env.md', 403, 'env file')
  expect('main', 'docs/up/.env', 403, 'env file')
  expect('main', 'docs/big.md', 403, 'too large')
  expect('main', 'docs/dir', 403, 'not a regular file')
  expect('main', 'docs/up', 403, 'not under an allowed directory')
  expect('main', 'docs/missing.md', 404, 'not found')
  expect('main', 'docs/a.md/x', 404, 'not found')
  expect('main', '../x', 403, 'bad path')
  expect('main', '.worktrees/S1/docs/w.md', 403, 'not under an allowed directory')
  expect('nope', 'docs/a.md', 404, 'unknown root')
  expect('__proto__', 'docs/a.md', 404, 'unknown root')
  expect('constructor', 'docs/a.md', 404, 'unknown root')

  const via = resolveServable(roots, 'main', 'docs/up/docs/a.md', fsx)
  assert.equal(via.ok, true)
  assert.ok(via.real.endsWith(join('docs', 'a.md')))

  const wt = resolveServable(roots, 'wt:S1', 'docs/w.md', fsx)
  assert.equal(wt.ok, true)

  assert.ok(!calls.some((p) => p.endsWith('.env')), 'no fs call touched a .env path')
})

test('a direct .env request is refused before any fs call', (t) => {
  const { roots, fsx, calls, cleanup } = fixture()
  t.after(cleanup)
  const r = resolveServable(roots, 'main', '.env', fsx)
  assert.deepEqual([r.ok, r.status, r.reason], [false, 403, 'env file'])
  assert.deepEqual(calls, [])
})
