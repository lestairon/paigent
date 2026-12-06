import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { golden } from './pane-golden.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const SERVER = join(HERE, '..', 'backlog-view', 'server.mjs')
const FIX = join(HERE, 'fixtures', 'unit', 'new')
const tmp = () => mkdtempSync(join(tmpdir(), 'backlog-view-unit-'))
const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}
const item = (id, kind, status, order, extra = '', body = '') =>
  `---\nid: ${id}\ntitle: "${kind} ${id}"\nkind: ${kind}\nstatus: ${status}\norder: ${order}\n${extra}---\n## Evidence\n${body}\n## Decisions\n`
// Every commit is dated 2026-11-25 12:00 UTC, so the History order does not depend on today.
const DATE = '2026-11-25T12:00:00Z'
const git = (root, ...args) => {
  const env = { ...process.env, GIT_COMMITTER_DATE: DATE, GIT_AUTHOR_DATE: DATE }
  // gc.auto/maintenance.auto off: git's detached auto-maintenance creates .git/objects/maintenance.lock, which vanishes mid-listing()
  const r = spawnSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', '-c', 'gc.auto=0', '-c', 'maintenance.auto=false', ...args], { encoding: 'utf8', env })
  assert.equal(r.status, 0, r.stderr)
  return r.stdout.trim()
}
const temps = []
after(() => {
  for (const d of temps) rmSync(d, { recursive: true, force: true })
})

function listing(dir, rel = '') {
  const out = []
  for (const e of readdirSync(join(dir, rel), { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name
    if (e.isDirectory()) out.push(`${r}/`, ...listing(dir, r))
    else out.push(`${r}\t${statSync(join(dir, r)).size}\t${statSync(join(dir, r)).mtimeMs}`)
  }
  return out.sort()
}

function start(root) {
  const child = spawn(process.execPath, [SERVER, '--root', root, '--port', '0'], { stdio: ['ignore', 'pipe', 'pipe'] })
  const ready = new Promise((ok, fail) => {
    let out = ''
    let err = ''
    const timer = setTimeout(() => fail(new Error(`no URL within 5 s: ${out} ${err}`)), 5000)
    child.stderr.on('data', (d) => { err += d })
    child.on('exit', (code) => { clearTimeout(timer); fail(new Error(`server exited ${code}: ${err}`)) })
    child.stdout.on('data', (d) => {
      out += d
      const m = /^backlog-view: http:\/\/127\.0\.0\.1:(\d+)\/$/m.exec(out)
      if (m) { clearTimeout(timer); ok(Number(m[1])) }
    })
  })
  return { child, ready }
}

const PLAN = 'docs/superpowers/plans/p7.md'
const PROPOSAL = 'docs/superpowers/plans/p9-split.md'
const LEDGER = '.superpowers/sdd/p7'
const proposal = [
  '# P9 Split Proposal', '', '**Backlog item:** S9', '**Spec:** `docs/spec.md`', '**Version:** 1', '',
  '## Why split', '', 'Two concerns.', '', '## Parts', '',
  '### P1: The built part', '', '**Covers:** §1', '**Depends on:** none', '**Tasks (estimate):** 2',
  '**Responsibility:** P1 owns the unit', '**Rule check:** fine', '**Becomes:** S7', '**Task outline:**', '- One', '- Two', '',
  '### P2: The later part', '', '**Covers:** §2', '**Depends on:** P1', '**Tasks (estimate):** 1',
  '**Responsibility:** P2 owns the rest', '**Rule check:** fine', '**Becomes:** —', '**Task outline:**', '- Three', '',
  '## Coverage', '', '- §1 — P1', '- §2 — P2', '',
].join('\n')

// A repository with a closed step S7 merged from step/S7-unit (two task commits), its ledger
// (Task 1's new-shape fixtures), and a split step S9 whose part P1 became S7.
function fixture() {
  const top = tmp()
  temps.push(top)
  const repo = join(top, 'repo')
  mkdirSync(repo)
  git(repo, 'init', '-q', '-b', 'main')
  put(repo, '.claude/backlog/items/K1.md', item('K1', 'criterion', 'open', 100))
  put(repo, '.claude/backlog/items/S9.md', item('S9', 'step', 'in-progress', 20, `tests: [K1]\nsplit: ${PROPOSAL}\n`))
  put(repo, PROPOSAL, proposal)
  put(repo, '.claude/backlog/items/S7.md', item('S7', 'step', 'in-progress', 10, `tests: [K1]\nplan: ${PLAN}\n`))
  git(repo, 'add', '.')
  git(repo, 'commit', '-q', '-m', 'base')
  git(repo, 'checkout', '-q', '-b', 'step/S7-unit')
  put(repo, PLAN, '# Plan p7\n\n**Goal:** Build the unit. More text.\n\n### Task 1: One\n\n- Produces: the first file.\n\n### Task 2: Two\n\n- Produces: the second file.\n')
  git(repo, 'add', '.')
  git(repo, 'commit', '-q', '-m', 'plan p7')
  const base = git(repo, 'rev-parse', 'HEAD')
  put(repo, 'docs/a.md', 'a\n')
  git(repo, 'add', '.')
  git(repo, 'commit', '-q', '-m', 'task one')
  const c1 = git(repo, 'rev-parse', 'HEAD')
  put(repo, 'docs/b.md', 'b\nb\n')
  git(repo, 'add', '.')
  git(repo, 'commit', '-q', '-m', 'task two')
  const c2 = git(repo, 'rev-parse', 'HEAD')
  git(repo, 'checkout', '-q', 'main')
  git(repo, 'merge', '-q', '--no-ff', '-m', 'Merge step/S7-unit', 'step/S7-unit')
  const merge = git(repo, 'rev-parse', 'HEAD')
  put(repo, '.claude/backlog/items/S7.md', item('S7', 'step', 'closed', 10,
    `tests: [K1]\nplan: ${PLAN}\nbranch: step/S7-unit\ncommit: ${merge}\n`, '- 2026-11-26 — merged to main\n'))
  mkdirSync(join(repo, LEDGER), { recursive: true })
  for (const f of ['task-1-review.md', 'task-1-report.md', 'task-2-report.md', 'branch-review.md']) copyFileSync(join(FIX, f), join(repo, LEDGER, f))
  put(repo, `${LEDGER}/progress.md`, [
    `# SDD ledger — plan: ${PLAN}`, '',
    `Task 1: complete (commits ${base.slice(0, 7)}..${c1.slice(0, 7)}, review approved)`,
    `Task 2: complete (commits ${c1.slice(0, 7)}..${c2.slice(0, 7)}, review approved)`, '',
    '## Summary', 'did: the unit is built', 'found: none', 'differs: none', 'open: none', 'safe: none', '',
    '## History', '- 2026-11-26 10:00 T1 started', '',
  ].join('\n'))
  return { repo, base, c1, c2, merge }
}

test('server: unit pane in /api/node, the alias on its item, --pane, no writes', async (t) => {
  const { repo, c1 } = fixture()
  const before = listing(repo)
  const { child, ready } = start(repo)
  after(() => child.kill())
  const port = await ready
  const get = async (path, expect = 200) => {
    const r = await fetch(`http://127.0.0.1:${port}${path}`)
    assert.equal(r.status, expect, path)
    return r
  }
  const rowOf = (unit, name) => unit.rows.find((r) => r.row === name)
  const texts = (row) => row.lines.map((l) => l.text)

  await t.test('a closed step: rows in order, changed from the merge', async () => {
    const s7 = await (await get('/api/node?id=S7')).json()
    assert.equal(s7.id, 'S7')
    for (const k of ['header', 'bodyHtml', 'links']) assert.ok(Object.hasOwn(s7, k), k)
    assert.equal(s7.unit.key, '10')
    assert.equal(s7.unit.alias, 'S9/P1')
    assert.deepEqual(s7.unit.rows.map((r) => r.row).filter((r) => r !== 'summary'),
      ['name', 'ladder', 'changed', 'safe', 'history', 'deferred', 'links'])
    assert.equal(s7.unit.rows[0].row, 'name')
    assert.equal(rowOf(s7.unit, 'name').label, 'S7 · 10')
    assert.deepEqual(texts(rowOf(s7.unit, 'name')), ['step S7', 'why: Build the unit.', 'also S9/P1'])
    assert.deepEqual(texts(rowOf(s7.unit, 'ladder')),
      ['  briefed 2 of 2', '  committed 2 of 2', '  check passes 2 of 2', '  review clean 2 of 2', '▶ merged 2 of 2', 'own: merged'])
    assert.deepEqual(texts(rowOf(s7.unit, 'safe')),
      ['hard: fail · findings: 1 critical, 1 important, 1 minor, 2 unrated · world code: none · pinned: settings.json autoMode count 8'])
    assert.deepEqual(texts(rowOf(s7.unit, 'changed')), ['3 files, +14 −0', 'docs/a.md +1 −0', 'docs/b.md +2 −0', `${PLAN} +11 −0`])
    const history = rowOf(s7.unit, 'history').lines
    assert.deepEqual(history.map((l) => l.text), ['2026-11-26 10:00 T1 started', '2026-11-26 merged to main', '2026-11-25 plan p7'])
    assert.deepEqual(history[0].link, { root: 'main', path: `${LEDGER}/progress.md` })
    assert.deepEqual(rowOf(s7.unit, 'deferred').lines, [])
    assert.deepEqual(texts(rowOf(s7.unit, 'links')), [PLAN, `${LEDGER}/progress.md`, `${LEDGER}/branch-review.md`])
  })

  await t.test('a part alias id answers with its step pane under the requested id', async () => {
    const s7 = await (await get('/api/node?id=S7')).json()
    const p1 = await (await get('/api/node?id=S9%2FP1')).json()
    assert.deepEqual(
      [p1.id, p1.kind, p1.title, p1.file, p1.unit.key, p1.unit.alias],
      ['S9/P1', 'step', 'step S7', '.claude/backlog/items/S7.md', '10', 'S9/P1'],
    )
    assert.deepEqual(p1.unit.rows, s7.unit.rows)
  })

  await t.test('a task: its commits with their files', async () => {
    const t1 = await (await get('/api/node?id=S7%2FT1')).json()
    for (const k of ['header', 'bodyHtml', 'links']) assert.ok(Object.hasOwn(t1, k), k)
    const changed = rowOf(t1.unit, 'changed').lines
    assert.deepEqual(changed.map((l) => l.text), ['1 files, +1 −0', `${c1.slice(0, 7)} task one`])
    assert.deepEqual(changed[1].files, ['docs/a.md +1 −0'])
    assert.deepEqual(texts(rowOf(t1.unit, 'name')), ['One', 'why: the first file.'])
    assert.deepEqual(texts(rowOf(t1.unit, 'links')),
      [`${LEDGER}/task-1-report.md`, `${LEDGER}/task-1-review.md`, PLAN])
  })

  await t.test('a criterion and a proposed part have a unit', async () => {
    const k1 = await (await get('/api/node?id=K1')).json()
    assert.ok(k1.unit)
    assert.equal(k1.unit.rows[0].label, 'K1 · 100')
    const p2 = await (await get('/api/node?id=S9%2FP2')).json()
    assert.ok(p2.unit)
    assert.deepEqual(texts(rowOf(p2.unit, 'ladder')), ['▶ proposed'])
    await get('/api/node?id=S9%2FP9', 404)
  })

  await t.test('--pane prints the text pane', () => {
    const r = spawnSync(process.execPath, [SERVER, '--root', repo, '--pane', 'S7'], { encoding: 'utf8' })
    assert.equal(r.status, 0, r.stderr)
    assert.ok(r.stdout.startsWith('S7 · 10\n  step S7\n'), r.stdout.slice(0, 80))
    const alias = spawnSync(process.execPath, [SERVER, '--root', repo, '--pane', 'S9/P1'], { encoding: 'utf8' })
    assert.equal(alias.status, 0, alias.stderr)
    assert.equal(alias.stdout, r.stdout)
    const bad = spawnSync(process.execPath, [SERVER, '--root', repo, '--pane', 'nope'], { encoding: 'utf8' })
    assert.equal(bad.status, 2)
    assert.match(bad.stderr, /unknown node: nope/)
  })

  await t.test('no writes', () => {
    child.kill()
    assert.deepEqual(listing(repo), before)
  })
})

// S49 Task 1 (R1): --pane output is pinned byte for byte.
test('--pane golden: S7, S7/T1 and the alias S9/P1 print exactly as before', () => {
  const { repo } = fixture()
  for (const [id, name] of [['S7', 'server-S7.txt'], ['S7/T1', 'server-S7-T1.txt'], ['S9/P1', 'server-S9-P1.txt']]) {
    const r = spawnSync(process.execPath, [SERVER, '--root', repo, '--pane', id], { encoding: 'utf8' })
    assert.equal(r.status, 0, r.stderr)
    golden(name, r.stdout)
  }
})
