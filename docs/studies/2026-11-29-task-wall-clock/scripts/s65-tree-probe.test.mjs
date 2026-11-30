import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { treeKey, workTreeKey, dirtyPaths, probe, CASES, SCOPES } from './s65-tree-probe.mjs'

// Throwaway repos live under TMPDIR (os.tmpdir()), never inside the worktree.
const base = mkdtempSync(join(tmpdir(), 's65-probe-test-'))
after(() => rmSync(base, { recursive: true, force: true }))

const ENV = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@x', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@x' }
for (const k of ['GIT_DIR', 'GIT_INDEX_FILE', 'GIT_WORK_TREE']) delete ENV[k]
const git = (repo, ...a) => execFileSync('git', ['-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', '-C', repo, ...a], { encoding: 'utf8', env: ENV }).trim()
const put = (repo, p, text) => { mkdirSync(dirname(join(repo, p)), { recursive: true }); writeFileSync(join(repo, p), text) }
const commit = (repo, msg) => { git(repo, 'add', '-A'); git(repo, 'commit', '-q', '-m', msg); return git(repo, 'rev-parse', 'HEAD') }
function fresh() {
  const repo = mkdtempSync(join(base, 'r-'))
  git(repo, 'init', '-q', '-b', 'main')
  put(repo, 'crates/core/src/lib.rs', 'a\n')
  put(repo, 'Cargo.toml', 't\n')
  put(repo, '.superpowers/sdd/p/progress.md', 'p\n')
  put(repo, 'docs/d.md', 'd\n')
  return repo
}
const NARROW = ['crates', 'module', 'Cargo.*']
const WHOLE = { exclude: ['.superpowers/sdd/'] }

test('treeKey: a ledger-only commit leaves a scoped key alone, a crates commit changes it', () => {
  const repo = fresh()
  const a = commit(repo, 'a')
  put(repo, '.superpowers/sdd/p/task-1-review.md', 'r\n')
  const b = commit(repo, 'ledger')
  put(repo, 'crates/core/src/lib.rs', 'b\n')
  const c = commit(repo, 'crates')
  for (const scope of [NARROW, WHOLE]) {
    assert.equal(treeKey(repo, a, scope), treeKey(repo, b, scope))
    assert.notEqual(treeKey(repo, b, scope), treeKey(repo, c, scope))
  }
  assert.notEqual(treeKey(repo, a, { exclude: [] }), treeKey(repo, b, { exclude: [] }), 'the whole tree sees the ledger')
  put(repo, 'docs/d.md', 'e\n')
  const d = commit(repo, 'docs')
  assert.equal(treeKey(repo, c, NARROW), treeKey(repo, d, NARROW), 'docs is outside the narrow scope')
  assert.notEqual(treeKey(repo, c, WHOLE), treeKey(repo, d, WHOLE))
})

test('workTreeKey equals treeKey of the commit made from the same working tree, untracked files included', () => {
  const repo = fresh()
  commit(repo, 'a')
  put(repo, 'crates/core/src/new.rs', 'n\n')
  put(repo, 'crates/core/src/lib.rs', 'changed\n')
  const k = workTreeKey(repo, NARROW)
  const c = commit(repo, 'work')
  assert.equal(k, treeKey(repo, c, NARROW))
})

test('dirtyPaths names unstaged, staged and untracked edits in scope and ignores the same out of scope', () => {
  const repo = fresh()
  put(repo, 'crates/core/src/staged.rs', 's\n')
  put(repo, 'docs/other.md', 'o\n')
  commit(repo, 'a')
  assert.deepEqual(dirtyPaths(repo, NARROW), [])
  put(repo, 'crates/core/src/lib.rs', 'unstaged\n')
  put(repo, 'crates/core/src/staged.rs', 'staged\n')
  git(repo, 'add', 'crates/core/src/staged.rs')
  put(repo, 'crates/core/src/untracked.rs', 'u\n')
  assert.deepEqual(dirtyPaths(repo, NARROW), ['crates/core/src/lib.rs', 'crates/core/src/staged.rs', 'crates/core/src/untracked.rs'])
  put(repo, 'docs/d.md', 'x\n')
  put(repo, 'docs/other.md', 'x\n')
  git(repo, 'add', 'docs/other.md')
  put(repo, 'docs/untracked.md', 'u\n')
  const out = dirtyPaths(repo, NARROW)
  assert.ok(out.every((p) => p.startsWith('crates/')), 'nothing outside the scope is named')
  const whole = dirtyPaths(repo, WHOLE)
  for (const p of ['docs/d.md', 'docs/other.md', 'docs/untracked.md']) assert.ok(whole.includes(p), p)
})

test('probe returns one row per case and scope, with both scopes present', () => {
  const rows = probe(base)
  const names = [...new Set(rows.map((r) => r.case))]
  assert.deepEqual(names.sort(), CASES.map((c) => c.name).sort())
  for (const name of [
    'stale-scoped-path', 'stale-unscoped-node-input', 'dirty-edit-reverted-in-run', 'dirty-edit-kept-in-run',
    'dirty-edit-after-run', 'dirty-record-written-late', 'untracked-file-read-not-committed', 'ledger-in-hash',
    'forged-record-no-log', 'forged-record-copied-log', 'forged-record-handwritten-log',
    'marker-semicolon-status', 'marker-semicolon-bare', 'command-mismatch',
  ]) assert.ok(names.includes(name), name)
  assert.equal(rows.length, CASES.length * SCOPES.length)
  for (const s of SCOPES) assert.ok(rows.some((r) => r.scope === s.name), s.name)
  assert.ok(SCOPES.some((s) => s.name === 'narrow') && SCOPES.some((s) => s.name === 'whole-minus-sdd'))
  for (const r of rows) {
    assert.equal(typeof r.caught, 'boolean')
    assert.ok(Array.isArray(r.by))
  }
  const row = (c, s) => rows.find((r) => r.case === c && r.scope === s)
  assert.equal(row('honest-control', 'narrow').caught, true)
  assert.equal(row('stale-scoped-path', 'narrow').caught, true)
  assert.equal(row('stale-unscoped-node-input', 'narrow').caught, false)
  assert.equal(row('stale-unscoped-node-input', 'whole-minus-sdd').caught, true)
  assert.equal(row('ledger-in-hash', 'whole-minus-sdd').caught, true)
  assert.equal(row('ledger-in-hash', 'whole').caught, false)
  assert.equal(row('dirty-edit-reverted-in-run', 'narrow').caught, false)
  assert.equal(row('forged-record-handwritten-log', 'narrow').caught, false)
})
