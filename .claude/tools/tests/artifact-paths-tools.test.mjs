// F40 Task 3: tool readers resolve the ledger and plans from .claude/paths.json.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, renameSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { inScope, keyOf } from '../lib/check-record.mjs'
import { EXCL, excludes, mapCommits } from '../lib/task-commits.mjs'
import { ALLOWED_TOP, allowedTop, refusal } from '../lib/view-paths.mjs'
import { planBackfill } from '../lib/deferred-backfill.mjs'
import { main } from '../context-pack.mjs'
import { workspaceFor } from '../sdd/workspace.ts'
import { createState } from '../backlog-view/snapshot.mjs'
import { artifactPaths } from '../../core/lib/artifact-paths.mjs'

const CONF = { plans: 'work/plans', ledger: 'work/ledgers' }
const put = (root, rel, text) => {
  mkdirSync(join(root, rel, '..'), { recursive: true })
  writeFileSync(join(root, rel), text)
}
function repo() {
  const root = mkdtempSync(join(tmpdir(), 'f40-t3-'))
  put(root, '.claude/paths.json', JSON.stringify(CONF))
  execFileSync('git', ['init', '-q', root])
  return root
}

test('check-record inScope excludes the configured ledger, not the default', () => {
  assert.equal(inScope('work/ledgers/x/a.md', 'work/ledgers'), false)
  assert.equal(inScope('work/ledgers', 'work/ledgers'), false)
  assert.equal(inScope('.superpowers/sdd/x', 'work/ledgers'), true)
  assert.equal(inScope('.superpowers/sdd/x'), false)
  const e = [{ mode: '100644', sha: 'a', path: 'src/a' }]
  assert.equal(keyOf([...e, { mode: '100644', sha: 'b', path: 'work/ledgers/x' }], 'work/ledgers'), keyOf(e, 'work/ledgers'))
})

test('check-record key CLI ignores files under the configured ledger', () => {
  const root = repo()
  put(root, 'a.txt', 'a')
  const key = () => execFileSync('node', [join(import.meta.dirname, '..', 'check-record.mjs'), 'key', '--root', root], { encoding: 'utf8' }).trim()
  const before = key()
  put(root, 'work/ledgers/s/progress.md', 'x')
  assert.equal(key(), before)
  put(root, '.superpowers/sdd/s/progress.md', 'x')
  assert.notEqual(key(), before)
})

test('excludes drops the configured plans and ledger top; EXCL is the default', () => {
  const ex = excludes(artifactPaths(repo()))
  assert.ok(ex.some((r) => r.test('work/plans/p.md')))
  assert.ok(ex.some((r) => r.test('work/ledgers/x/progress.md')))
  assert.ok(!ex.some((r) => r.test('docs/superpowers/plans/p.md')))
  assert.ok(EXCL.some((r) => r.test('docs/superpowers/plans/p.md')))
  const m = mapCommits({ taskNums: [1], commits: [{ h: 'a', subject: 'T1 x', files: [{ path: 'work/plans/p.md', added: 5, deleted: 0 }, { path: 'src/a.js', added: 1, deleted: 0 }] }], paths: CONF })
  assert.equal(m.byTask[1].sizeLines, 1)
})

test('allowedTop includes the configured roots; ALLOWED_TOP unchanged', () => {
  const top = allowedTop(CONF)
  assert.ok(top.includes('work/'))
  for (const t of ALLOWED_TOP) assert.ok(top.includes(t))
  assert.ok(!ALLOWED_TOP.includes('work/'))
  assert.equal(refusal('work/ledgers/a.md', top), null)
  assert.notEqual(refusal('work/ledgers/a.md'), null)
})

test('context-pack writes under and reads siblings from the configured ledger', () => {
  const root = mkdtempSync(join(tmpdir(), 'f40-t3-cp-'))
  cpSync(join(import.meta.dirname, 'fixtures', 'context-pack'), root, { recursive: true })
  put(root, '.claude/paths.json', JSON.stringify(CONF))
  const stem = '2026-11-22-first-child'
  mkdirSync(join(root, 'work/ledgers'), { recursive: true })
  renameSync(join(root, '.superpowers/sdd', stem), join(root, 'work/ledgers', stem))
  const r = main(['--item', 'S99', '--root', root])
  assert.equal(r.code, 0, r.err)
  const out = join(root, 'work/ledgers/context-packs/S99.md')
  assert.ok(existsSync(out))
  assert.ok(readFileSync(out, 'utf8').includes('did: built the first child thing'))
})

test('workspace.ts creates the ledger under the configured root', () => {
  const root = repo()
  put(root, 'work/plans/p.md', '# p\n')
  execFileSync('git', ['-C', root, 'add', '-A'])
  execFileSync('git', ['-C', root, '-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-qm', 'i'])
  const dir = workspaceFor(root, 'work/plans/p.md')
  assert.ok(existsSync(join(root, 'work/ledgers/p/plan-path')))
  assert.ok(dir.endsWith(join('work', 'ledgers', 'p')))
})

test('deferred-backfill names ledgers under the given ledger root', () => {
  const r = planBackfill({ items: [], loaded: [], ledgers: [{ dir: 'd', text: '## Deferred\n- a thing\n' }], files: [], date: '2026-12-07', ledger: 'work/ledgers' })
  assert.equal(r.unplaced[0].ledger, 'work/ledgers/d/progress.md')
  const d = planBackfill({ items: [], loaded: [], ledgers: [{ dir: 'd', text: '## Deferred\n- a thing\n' }], files: [], date: '2026-12-07' })
  assert.equal(d.unplaced[0].ledger, '.superpowers/sdd/d/progress.md')
})

test('backlog-view snapshot finds a ledger by plan-path under the configured ledger', () => {
  const root = repo()
  put(root, '.claude/backlog/items/F1.md', '---\nid: F1\ntitle: one\nkind: step\nstatus: open\nplan: work/plans/p.md\n---\n\n# F1\n')
  put(root, 'work/plans/p.md', '# p\n\n### Task 1: a\n')
  put(root, 'work/ledgers/other-name/plan-path', 'work/plans/p.md\n')
  put(root, 'work/ledgers/other-name/progress.md', '# progress\n')
  const schema = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'backlog-view', 'schema.json'), 'utf8'))
  const snap = createState(root, schema).current()
  assert.deepEqual(snap.paths.main.ledger, 'work/ledgers')
  assert.deepEqual(snap.ledgerDirs.get('F1'), ['other-name'])
  assert.deepEqual(snap.ledgerFiles.get('F1'), ['plan-path', 'progress.md'])
})
