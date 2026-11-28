// Gaps found while running /step S39: ledger init and preflight, missing item
// headings, an absolute ledger dir under --root, and "T<n>" for attempt --task.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const TOOLS = join(dirname(fileURLToPath(import.meta.url)), '..')
const CLI = join(TOOLS, 'backlog-write.mjs')
const CHECK = join(TOOLS, 'backlog-check.mjs')
const STEP_RESUME = join(TOOLS, 'step-resume.mjs')
const D = '2026-11-28'
const L = '.superpowers/sdd/p'
const item = (id, body) => `---\nid: ${id}\ntitle: "step ${id}"\nkind: step\nstatus: planned\norder: ${id.slice(1)}\n---\n${body}`
const itemPath = (id) => `.claude/backlog/items/${id}.md`

const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}
const read = (root, rel) => readFileSync(join(root, rel), 'utf8')
const run = (root, ...args) => {
  const r = spawnSync(process.execPath, [CLI, '--root', root, '--date', D, '--time', '10:00', ...args], { encoding: 'utf8' })
  return { code: r.status, out: r.stdout, err: r.stderr }
}
const git = (root, ...args) => {
  const r = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
}
function repo(items) {
  const root = mkdtempSync(join(tmpdir(), 'backlog-write-gaps-'))
  git(root, 'init', '-q', '-b', 'main')
  git(root, 'config', 'user.name', 't')
  git(root, 'config', 'user.email', 't@t')
  git(root, 'config', 'commit.gpgsign', 'false')
  put(root, 'a.txt', 'a\n')
  for (const [id, body] of Object.entries(items ?? { S1: '## Evidence\n' })) put(root, itemPath(id), item(id, body))
  const gen = spawnSync(process.execPath, [CHECK, '--root', root], { encoding: 'utf8' })
  assert.equal(gen.status, 0, gen.stdout)
  git(root, 'add', '.')
  git(root, 'commit', '-q', '-m', 'one')
  return root
}
function snapshot(root) {
  const out = new Map()
  const walk = (rel) => {
    for (const name of readdirSync(join(root, rel)).sort()) {
      if (rel === '' && name === '.git') continue
      const r = rel === '' ? name : `${rel}/${name}`
      if (statSync(join(root, r)).isDirectory()) walk(r)
      else out.set(r, readFileSync(join(root, r)))
    }
  }
  walk('')
  return out
}
const succeeds = (root, ...args) => {
  const r = run(root, ...args)
  assert.equal(r.code, 0, r.out + r.err)
  assert.equal(r.out + r.err, '')
  const c = spawnSync(process.execPath, [CHECK, '--check', '--root', root], { encoding: 'utf8' })
  assert.equal(c.status, 0, c.stdout)
}
const INIT = ['ledger', L, 'init', '--plan', 'docs/p.md', '--branch', 'step/S1-x', '--worktree', '.worktrees/S1-x', '--created', '2026-11-28T08:00:00Z', '--written', '2026-11-28']

test('ledger init creates progress.md (and its directory), and every ledger write then reads it', () => {
  const root = repo()
  succeeds(root, ...INIT)
  assert.equal(
    read(root, `${L}/progress.md`),
    '# SDD ledger — plan: docs/p.md\n\nBranch `step/S1-x`, worktree `.worktrees/S1-x` (created 2026-11-28T08:00:00Z; plan written 2026-11-28).\n\n## Cost\n| step | agent | model | tokens | duration |\n|---|---|---|---|---|\n',
  )
  succeeds(root, 'ledger', L, 'cost', '--step', 'plan', '--agent', 'planner', '--model', 'opus', '--tokens', '10', '--seconds', '5')
  succeeds(root, 'ledger', L, 'preflight', '--scope', 'plan', '--what', 'pairs', '--finding', 'none')
  succeeds(root, 'ledger', L, 'task', '--n', '1', '--range', 'aaaaaaa..bbbbbbb')
  succeeds(root, 'ledger', L, 'history', '--unit', 'branch', '--event', 'plan written', '--why', '1 task', '--source', 'p.md')
  const text = read(root, `${L}/progress.md`)
  assert.match(text, /\| plan \| planner \| opus \| 10 \| 5 s \|\n\nTask 1: complete[^\n]*\n\n## Pre-flight scan\n\| scope \| what was checked \| finding \|\n\|---\|---\|---\|\n\| plan \| pairs \| none \|\n\n## History\n- 2026-11-28 10:00 branch plan written: 1 task \(p\.md\)\n$/)
  put(root, 'docs/p.md', '# Plan\n\n### Task 1: x\n')
  const r = spawnSync(process.execPath, [STEP_RESUME, '--ledger', join(root, L), '--plan', 'docs/p.md', '--root', root], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stdout + r.stderr)
})

test('ledger init on an existing progress.md fails with one JSON line and changes nothing', () => {
  const root = repo()
  succeeds(root, ...INIT)
  const before = snapshot(root)
  const r = run(root, ...INIT)
  assert.equal(r.code, 1, r.out + r.err)
  assert.equal(r.out.trim().split('\n').length, 1)
  const j = JSON.parse(r.out)
  assert.deepEqual(Object.keys(j).sort(), ['error', 'file', 'op'])
  assert.equal(j.file, `${L}/progress.md`)
  assert.match(j.error, /already exists/)
  assert.deepEqual(snapshot(root), before)
})

test('ledger init fails on a missing flag with exit 2, and preflight on a ledger that does not exist with exit 1', () => {
  const root = repo()
  assert.equal(run(root, 'ledger', L, 'init', '--plan', 'p.md').code, 2)
  assert.equal(run(root, 'ledger', L, 'preflight', '--scope', 's', '--what', 'w').code, 2)
  const r = run(root, 'ledger', L, 'preflight', '--scope', 's', '--what', 'w', '--finding', 'f')
  assert.equal(r.code, 1)
  assert.match(JSON.parse(r.out).error, /no \.superpowers\/sdd\/p\/progress\.md/)
})

test('usage names the two new ops', () => {
  const r = spawnSync(process.execPath, [CLI], { encoding: 'utf8' })
  assert.equal(r.status, 2)
  for (const w of ['init', 'preflight', '--plan', '--branch', '--worktree', '--created', '--written', '--scope', '--what', '--finding']) assert.ok(r.stderr.includes(w), w)
})

test('evidence, decision and deferred --add add the missing heading in the canonical place', () => {
  const root = repo({ S1: '## Scope\nx\n', S2: '## Evidence\n- 2026-11-01 — a\n\n## Scope\nx\n' })
  succeeds(root, 'evidence', 'S1', '--line', 'built')
  assert.equal(read(root, itemPath('S1')), item('S1', '## Evidence\n- 2026-11-28 — built\n\n## Scope\nx\n'))
  succeeds(root, 'decision', 'S2', '--owner', 'go')
  assert.equal(read(root, itemPath('S2')), item('S2', '## Evidence\n- 2026-11-01 — a\n\n## Decisions\n- 2026-11-28 — owner — go\n\n## Scope\nx\n'))
  succeeds(root, 'decision', 'S1', '--ruling', '--what', 'w', '--why', 'y', '--cost', 'c')
  assert.equal(read(root, itemPath('S1')), item('S1', '## Evidence\n- 2026-11-28 — built\n\n## Decisions\n- 2026-11-28 — ruling — w; why: y; cost if wrong: c\n\n## Scope\nx\n'))
  succeeds(root, 'deferred', 'S2', '--add', '--what', 'a minor', '--from', 'a.txt', '--touches', 'a.txt')
  const t = read(root, itemPath('S2'))
  assert.ok(t.endsWith('\n## Deferred\n- S2-D1 — a minor\n  - from: `a.txt`\n  - touches: `a.txt`\n  - state: 2026-11-28 — open\n'), t)
  assert.ok(t.indexOf('## Scope') < t.indexOf('## Deferred'))
})

test('the ledger dir may be absolute under --root, and one outside --root fails', () => {
  const root = repo()
  succeeds(root, ...INIT)
  succeeds(root, 'ledger', join(root, L), 'cost', '--step', 'plan', '--agent', 'planner', '--model', 'opus', '--tokens', '10', '--seconds', '5')
  succeeds(root, 'ledger', `${join(root, L)}/`, 'preflight', '--scope', 's', '--what', 'w', '--finding', 'f')
  const text = read(root, `${L}/progress.md`)
  assert.ok(text.includes('| plan | planner | opus | 10 | 5 s |') && text.includes('| s | w | f |'))
  const other = mkdtempSync(join(tmpdir(), 'backlog-write-other-'))
  put(other, 'progress.md', '# x\n')
  const before = snapshot(root)
  const r = run(root, 'ledger', other, 'cost', '--step', 'plan', '--agent', 'planner', '--model', 'opus', '--tokens', '1', '--seconds', '1')
  assert.equal(r.code, 1, r.out + r.err)
  assert.match(JSON.parse(r.out).error, /not under --root/)
  assert.deepEqual(snapshot(root), before)
})

test('attempt --task accepts T1 as well as 1', () => {
  const root = repo()
  succeeds(root, ...INIT)
  succeeds(root, 'ledger', L, 'attempt', '--task', 'T1', '--try', '1', '--kind', 'first', '--why', 'approved', '--review', 'task-1-review.md')
  succeeds(root, 'ledger', L, 'attempt', '--task', '2', '--try', '1', '--kind', 'first', '--why', 'approved', '--review', 'task-2-review.md')
  const text = read(root, `${L}/progress.md`)
  assert.ok(text.includes('| T1 | 1 | first | — |  | approved (task-1-review.md) |\n| T2 | 1 | first |'), text)
})
