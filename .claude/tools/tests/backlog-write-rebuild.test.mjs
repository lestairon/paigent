// The ledger rebuild op: backlog-write ledger <dir> rebuild.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const TOOLS = join(dirname(fileURLToPath(import.meta.url)), '..')
const CLI = join(TOOLS, 'backlog-write.mjs')
const CHECK = join(TOOLS, 'backlog-check.mjs')
const L = '.superpowers/sdd/p'
const PLAN = 'docs/p.md'
const A = 'aaaaaaa'
const B = 'bbbbbbb'
const C = 'ccccccc'
const D = 'ddddddd'

const planText = ['# Plan', '', '## Global Constraints', '', '### Task 1: one', '', '**Files:** x', '- [ ] Commit', '', '### Task 2: two', '', '**Files:** y', '- [ ] Commit', ''].join('\n')
const SUMMARY = ['## Summary', 'did: a', 'found: b', 'differs: none', 'open: none', 'safe: none']
const pass = ({ range, verdict = 'approved', fault = '—', why = 'approved, fine', heading = '# Task review' }) =>
  [heading, '', 'full check: EXIT=0', 'amend: none', '', `range: ${range}`, `verdict: ${verdict}`, `fault: ${fault}`, `why: ${why}`, '', ...SUMMARY, ''].join('\n')
const REVIEW1 = pass({ range: `${A}..${B}` })
const REVIEW2 = [pass({ range: `${B}..${C}`, verdict: 'changes_requested', fault: 'unit', why: 'wrong' }), pass({ range: `${C}..${D}`, heading: '## Re-review 1' })].join('\n')
const PROGRESS = [
  '# SDD ledger — plan: docs/p.md', '',
  '## Cost', '| step | agent | model | tokens | duration |', '|---|---|---|---|---|',
  '| plan | planner | opus | 1 | 1 s |', '| T1 | implementer | sonnet | 1 | 1 s |', '',
  '## Summary', 'did: a', 'found: b', 'differs: none', 'open: none', 'safe: none', '',
  '## History', '- 2026-11-28 10:00 branch plan written: 2 tasks (p.md)', '',
].join('\n')

const git = (root, ...args) => {
  const r = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
}
const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}
const read = (root, rel) => readFileSync(join(root, rel), 'utf8')
const run = (root, ...args) => {
  const r = spawnSync(process.execPath, [CLI, '--root', root, '--date', '2026-11-28', '--time', '10:00', ...args], { encoding: 'utf8' })
  return { code: r.status, out: r.stdout, err: r.stderr }
}
function repo(files = {}) {
  const root = mkdtempSync(join(tmpdir(), 'backlog-write-rebuild-'))
  git(root, 'init', '-q', '-b', 'main')
  git(root, 'config', 'user.name', 't')
  git(root, 'config', 'user.email', 't@t')
  git(root, 'config', 'commit.gpgsign', 'false')
  put(root, '.claude/backlog/items/S1.md', '---\nid: S1\ntitle: "step S1"\nkind: step\nstatus: planned\norder: 1\n---\n## Evidence\n')
  const gen = spawnSync(process.execPath, [CHECK, '--root', root], { encoding: 'utf8' })
  assert.equal(gen.status, 0, gen.stdout)
  const all = { [PLAN]: planText, [`${L}/plan-path`]: `${PLAN}\n`, [`${L}/progress.md`]: PROGRESS, [`${L}/task-1-review.md`]: REVIEW1, [`${L}/task-2-review.md`]: REVIEW2, ...files }
  for (const [rel, text] of Object.entries(all)) if (text !== null) put(root, rel, text)
  git(root, 'add', '.')
  git(root, 'commit', '-q', '-m', 'one')
  return root
}
const progressOf = (root) => read(root, `${L}/progress.md`)

test('rebuild writes the Task lines and the Attempts rows', () => {
  const root = repo()
  const r = run(root, 'ledger', L, 'rebuild')
  assert.equal(r.code, 0, r.out + r.err)
  assert.equal(r.out + r.err, '')
  const p = progressOf(root)
  assert.ok(p.includes(`Task 1: complete (commits ${A}..${B}, review approved: task-1-review.md)`))
  assert.ok(p.includes(`Task 2: complete (commits ${B}..${D}, review approved: task-1-review.md)`.replace('task-1-review', 'task-2-review')))
  assert.ok(p.includes('| T1 | 1 | first | — |  | approved, fine (task-1-review.md) |'))
  assert.ok(p.includes('| T2 | 1 | first | unit |  | wrong (task-2-review.md) |'))
  assert.ok(p.includes('| T2 | 2 | fix | — |  | approved, fine (task-2-review.md) |'))
  assert.equal(p.split('\n').filter((l) => /^\| T\d \| \d \|/.test(l)).length, 3)
  for (const kept of PROGRESS.split('\n').filter((l) => l.startsWith('|') || l.startsWith('did:') || l.startsWith('- 2026'))) assert.ok(p.includes(kept + '\n'), kept)
  assert.ok(p.includes('## Summary\ndid: a\nfound: b\ndiffers: none\nopen: none\nsafe: none\n\n## History\n- 2026-11-28 10:00 branch plan written: 2 tasks (p.md)\n'))
  assert.ok(p.startsWith(PROGRESS.slice(0, PROGRESS.indexOf('| T1 | implementer | sonnet | 1 | 1 s |\n') + '| T1 | implementer | sonnet | 1 | 1 s |\n'.length)))
})

test('rebuild twice changes nothing the second time', () => {
  const root = repo()
  assert.equal(run(root, 'ledger', L, 'rebuild').code, 0)
  const once = progressOf(root)
  const r = run(root, 'ledger', L, 'rebuild')
  assert.equal(r.code, 0, r.out + r.err)
  assert.equal(progressOf(root), once)
})

test('rebuild refuses an old-form review', () => {
  const root = repo({ [`${L}/task-1-review.md`]: '# Task 1 review\n\nverdict: approved\n\n## Summary\ndid: a\nfound: b\ndiffers: none\nopen: none\nsafe: none\n' })
  const r = run(root, 'ledger', L, 'rebuild')
  assert.equal(r.code, 1)
  const j = JSON.parse(r.out.trim())
  assert.equal(r.out.trim().split('\n').length, 1)
  assert.equal(j.op, 'ledger')
  assert.equal(j.file, `${L}/progress.md`)
  assert.ok(j.error.includes('task-1-review.md'), j.error)
  assert.equal(progressOf(root), PROGRESS)
})

test('rebuild without plan-path or plan fails', () => {
  const noPath = repo({ [`${L}/plan-path`]: null })
  const a = run(noPath, 'ledger', L, 'rebuild')
  assert.equal(a.code, 1)
  assert.ok(JSON.parse(a.out).error.includes(`no ${L}/plan-path`), a.out)
  const noPlan = repo({ [PLAN]: null })
  const b = run(noPlan, 'ledger', L, 'rebuild')
  assert.equal(b.code, 1)
  assert.ok(JSON.parse(b.out).error.includes(`no plan file ${PLAN}`), b.out)
  assert.equal(progressOf(noPlan), PROGRESS)
})

test('rebuild runs in a batch after cost, reading the batch state through ctx.read', () => {
  const root = repo()
  const cost = ['ledger', L, 'cost', '--step', 'T2', '--agent', 'implementer', '--model', 'sonnet', '--tokens', '5', '--seconds', '6']
  const r = run(root, 'batch', '--json', JSON.stringify([cost, ['ledger', L, 'rebuild']]))
  assert.equal(r.code, 0, r.out + r.err)
  const p = progressOf(root)
  assert.ok(p.includes('| T2 | implementer | sonnet | 5 | 6 s |'))
  assert.ok(p.includes('Task 1: complete'))

  const esc = repo()
  const fix = ['ledger', L, 'cost', '--step', 'T2 fix 1', '--agent', 'implementer', '--model', 'opus', '--tokens', '5', '--seconds', '6']
  const t2 = ['ledger', L, 'cost', '--step', 'T2', '--agent', 'implementer', '--model', 'sonnet', '--tokens', '5', '--seconds', '6']
  const e = run(esc, 'batch', '--json', JSON.stringify([t2, fix, ['ledger', L, 'rebuild']]))
  assert.equal(e.code, 0, e.out + e.err)
  assert.ok(progressOf(esc).includes('| T2 | 2 | escalate | — |  | approved, fine (task-2-review.md) |'))
  assert.ok(!progressOf(repo()).includes('escalate'))
})

test('rebuild takes no flags', () => {
  const root = repo()
  const r = run(root, 'ledger', L, 'rebuild', '--n', '1')
  assert.equal(r.code, 2)
  assert.equal(progressOf(root), PROGRESS)
})

test('usage names rebuild', () => {
  const r = spawnSync(process.execPath, [CLI], { encoding: 'utf8' })
  assert.equal(r.status, 2)
  assert.ok(r.stderr.includes('ledger <dir> rebuild'), r.stderr)
})
