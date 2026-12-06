import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, appendFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createState } from '../backlog-view/snapshot.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const SERVER = join(HERE, '..', 'backlog-view', 'server.mjs')
const SPEC_GOOD = join(HERE, 'fixtures', 'rules', 'spec-good.md')
const SCHEMA = JSON.parse(readFileSync(join(HERE, '..', 'backlog-view', 'schema.json'), 'utf8'))
const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}
const item = (id, kind, status, order, extra = '') =>
  `---\nid: ${id}\ntitle: "${kind} ${id}"\nkind: ${kind}\nstatus: ${status}\norder: ${order}\n${extra}---\n## Evidence\n\n## Decisions\n`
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

const SPEC = 'docs/spec.md'
const PLAN = 'docs/superpowers/plans/plan-traced.md'
const PLAN_TRACED = join(HERE, 'fixtures', 'rules', 'plan-traced.md')
const LEDGER = '.superpowers/sdd/plan-traced'
const reviewText = (...lines) => ['## Verdict', '', 'approved', '', ...lines, ''].join('\n')
const PROPOSAL = 'docs/superpowers/plans/p2-split.md'
const proposal = [
  '# P2 Split Proposal', '', '**Backlog item:** S2', `**Spec:** \`${SPEC}\``, '**Version:** 1', '',
  '## Why split', '', 'Two concerns.', '', '## Parts', '',
  '### P1: The lane part', '', '**Covers:** §2.1', '**Depends on:** none', '**Tasks (estimate):** 2',
  '**Responsibility:** P1 owns the lane', '**Rule check:** fine', '**Becomes:** S3', '**Task outline:**', '- One', '',
  '### P2: The retired part', '', '**Covers:** §2.2', '**Depends on:** P1', '**Tasks (estimate):** 1',
  '**Responsibility:** P2 owns the rest', '**Rule check:** fine', '**Becomes:** —', '**Task outline:**', '- Two', '',
  '## Coverage', '', '- §2.1 — P1', '- §2.2 — P2', '',
].join('\n')

function fixture() {
  const top = mkdtempSync(join(tmpdir(), 'backlog-view-rules-'))
  temps.push(top)
  const repo = join(top, 'repo')
  mkdirSync(repo)
  git(repo, 'init', '-q', '-b', 'main')
  mkdirSync(join(repo, 'docs'), { recursive: true })
  copyFileSync(SPEC_GOOD, join(repo, SPEC))
  put(repo, 'docs/plain.md', '# Plain\n\n## 1. Intent\n\nNo rules here.\n')
  put(repo, PLAN, readFileSync(PLAN_TRACED, 'utf8'))
  put(repo, `${LEDGER}/plan-path`, PLAN + '\n')
  put(repo, `${LEDGER}/progress.md`, '# Progress\n')
  put(repo, `${LEDGER}/task-1-review.md`, reviewText('## Findings', '- important: lanes doubled — rule: R1 — check: hard'))
  put(repo, `${LEDGER}/branch-review.md`, reviewText('No findings block here.'))
  put(repo, PROPOSAL, proposal)
  put(repo, '.claude/backlog/items/K1.md', item('K1', 'criterion', 'open', 100))
  put(repo, '.claude/backlog/items/S1.md', item('S1', 'step', 'in-progress', 10, `tests: [K1]\nspec: ${SPEC}\nplan: ${PLAN}\n`))
  put(repo, '.claude/backlog/items/S2.md', item('S2', 'step', 'in-progress', 20, `tests: [K1]\nspec: ${SPEC}\nsplit: ${PROPOSAL}\n`))
  put(repo, '.claude/backlog/items/S3.md', item('S3', 'step', 'open', 30, `tests: [K1]\nparent: S2\nspec: ${SPEC}\n`))
  put(repo, '.claude/backlog/items/S5.md', item('S5', 'step', 'open', 50, `tests: [K1]\nparent: S2\nspec: ${SPEC}\n`))
  put(repo, '.claude/backlog/items/S4.md', item('S4', 'step', 'open', 40, 'tests: [K1]\nspec: docs/plain.md\n'))
  put(repo, '.claude/backlog/items/S6.md', item('S6', 'step', 'open', 60, 'tests: [K1]\nspec: docs/missing.md\n'))
  git(repo, 'add', '.')
  git(repo, 'commit', '-q', '-m', 'base')
  return repo
}

function dump(repo) {
  const r = spawnSync(process.execPath, [SERVER, '--dump', '--root', repo], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  assert.equal(r.stderr, '')
  return JSON.parse(r.stdout)
}

function index(roots) {
  const out = new Map()
  const walk = (n) => {
    if (!out.has(n.id)) out.set(n.id, n)
    for (const c of n.children ?? []) walk(c)
  }
  for (const r of roots) walk(r)
  return out
}

const texts = (n) => n.badges.map((b) => b.text)

test('the snapshot reads step specs and child scopes (server --dump)', () => {
  const repo = fixture()
  const before = listing(repo)
  const nodes = index(dump(repo).roots)

  const s1 = nodes.get('S1')
  assert.ok(s1, 'S1 in the tree')
  assert.equal(s1.children[0].id, 'S1/rules')
  assert.ok(s1.children.length > 1, 'S1 keeps its plan tasks after the rules node')
  assert.deepEqual(s1.children[0].children.map((c) => c.id), ['S1/rules/2.1', 'S1/rules/2.2'])

  const s3 = nodes.get('S3/rules')
  assert.ok(s3, 'S3 has a rules node')
  assert.deepEqual(s3.children.map((c) => c.id), ['S3/rules/2.1'])
  assert.deepEqual(s3.children[0].children.map((c) => c.id), ['S3/rules/R1', 'S3/rules/R2'])
  assert.ok(texts(s3).includes('scope: §2.1'), texts(s3).join(' | '))

  const s5 = nodes.get('S5/rules')
  assert.ok(s5, 'S5 has a rules node')
  assert.deepEqual(s5.children.map((c) => c.id), ['S5/rules/2.1', 'S5/rules/2.2'])
  assert.ok(texts(s5).includes('scope: all rules (part not found)'), texts(s5).join(' | '))

  assert.ok(nodes.get('S4'), 'S4 in the tree')
  assert.equal(nodes.has('S4/rules'), false)
  assert.ok(!nodes.get('S4').children.some((c) => c.kind === 'rules'))
  assert.ok(nodes.get('S6'), 'S6 in the tree')
  assert.equal(nodes.has('S6/rules'), false)
  assert.ok(!nodes.get('S6').badges.some((b) => b.type === 'error'))

  assert.deepEqual(listing(repo), before)
})

test('a spec edit is a new version with the new rule; no writes', () => {
  const repo = fixture()
  const before = listing(repo)
  const state = createState(repo, SCHEMA)
  const first = state.current()
  assert.ok(first.specRules instanceof Map)
  assert.equal(first.specRules.get('S1').rules.length, 3)
  assert.equal(index(first.tree).has('S1/rules/R4'), false)
  assert.equal(state.current(), first, 'no change, same snapshot')
  const spec = join(repo, SPEC)
  const text = readFileSync(spec, 'utf8').replace(
    '### 2.2 Retired',
    '- **R4 Fresh rule here** · stage: plan · [call]\n  - Must: plan first (§2.1)\n  - Says: "Plan first."\n\n### 2.2 Retired',
  )
  writeFileSync(spec, text)
  const second = state.current()
  assert.notEqual(second.version, first.version)
  assert.ok(index(second.tree).has('S1/rules/R4'))
  assert.ok(index(second.tree).has('S3/rules/R4'))
  const after = listing(repo).filter((l) => !l.startsWith(SPEC + '\t'))
  assert.deepEqual(after, before.filter((l) => !l.startsWith(SPEC + '\t')))
})

// Task 7: the rules field in /api/node and --pane.

async function serve(repo) {
  const { spawn } = await import('node:child_process')
  const child = spawn(process.execPath, [SERVER, '--root', repo, '--port', '0'], { stdio: ['ignore', 'pipe', 'pipe'] })
  const url = await new Promise((ok, fail) => {
    let out = ''
    child.stdout.on('data', (d) => {
      out += d
      const m = /http:\/\/127\.0\.0\.1:\d+\//.exec(out)
      if (m) ok(m[0])
    })
    child.on('exit', (code) => fail(new Error('server exited ' + code)))
  })
  return { url, stop: () => child.kill() }
}

const getNode = async (url, id) => {
  const r = await fetch(url + 'api/node?id=' + encodeURIComponent(id))
  assert.equal(r.status, 200, id)
  return r.json()
}

const PANE_FIELDS = ['id', 'kind', 'title', 'status', 'root', 'file', 'header', 'errors', 'badges', 'bodyHtml', 'links']

test('/api/node answers rules, rule-group and rule nodes with a rules field; no writes', async () => {
  const repo = fixture()
  const before = listing(repo)
  const { url, stop } = await serve(repo)
  try {
    const r = await getNode(url, 'S1/rules')
    for (const k of PANE_FIELDS) assert.ok(Object.hasOwn(r, k), k)
    assert.equal(r.id, 'S1/rules')
    assert.equal(r.kind, 'rules')
    assert.equal(r.file, SPEC)
    assert.equal(r.bodyHtml, '')
    assert.deepEqual(r.header, [['step', 'S1'], ['spec', SPEC], ['scope', 'all rules']])
    assert.deepEqual(r.links.map((l) => [l.label, l.path, l.servable]), [['spec', SPEC, true], ['plan', PLAN, true]])
    assert.ok(r.badges.some((b) => b.text === '2 rules'))
    assert.equal(r.rules.kind, 'rules')
    assert.deepEqual(Object.keys(r.rules.pane.tabs), ['rules', 'flow', 'trace'])
    assert.deepEqual(r.rules.pane.unread, ['branch-review.md'])
    const marked = r.rules.pane.tabs.trace.rules.filter((x) => x.marked).map((x) => x.id)
    assert.deepEqual(marked, ['R2'])
    assert.equal(r.rules.pane.tabs.trace.planned, true)

    const r1 = await getNode(url, 'S1/rules/R1')
    for (const k of PANE_FIELDS) assert.ok(Object.hasOwn(r1, k), k)
    assert.equal(r1.rules.kind, 'rule')
    assert.deepEqual(r1.rules.pane.tasks, [1, 2])
    assert.deepEqual(r1.rules.pane.findings, [{ severity: 'important', check: 'hard', text: 'lanes doubled', file: 'task-1-review.md' }])
    assert.deepEqual(r1.rules.pane.unread, ['branch-review.md'])

    const g = await getNode(url, 'S1/rules/2.2')
    assert.equal(g.rules.kind, 'group')
    assert.equal(g.rules.pane.section, '2.2')
    assert.deepEqual(g.rules.pane.rules.map((x) => x.id), ['R3'])
    assert.ok(g.rules.pane.rules[0].retired, 'R3 is retired')

    const s3 = await getNode(url, 'S3/rules')
    assert.deepEqual(s3.header, [['step', 'S3'], ['spec', SPEC], ['scope', '§2.1']])
    assert.deepEqual(s3.links.map((l) => l.label), ['spec'])
    assert.equal(s3.rules.pane.tabs.trace.planned, false)
    assert.ok(s3.rules.pane.tabs.trace.rules.every((x) => x.marked === false))

    const s1 = await getNode(url, 'S1')
    assert.equal(s1.kind, 'step')
    assert.equal(Object.hasOwn(s1, 'rules'), false)
    assert.ok(Array.isArray(s1.unit?.rows) && s1.unit.rows.length > 0, 'S1 keeps its unit rows')
  } finally {
    stop()
  }
  assert.deepEqual(listing(repo), before)
})

test('--pane prints the rules text and a rule; exit 0; no writes', () => {
  const repo = fixture()
  const before = listing(repo)
  const pane = (id) => spawnSync(process.execPath, [SERVER, '--pane', id, '--root', repo], { encoding: 'utf8' })
  const all = pane('S1/rules')
  assert.equal(all.status, 0, all.stderr)
  assert.equal(all.stderr, '')
  assert.match(all.stdout, /^Rules\nscope: all rules\n/)
  assert.match(all.stdout, /\nFlow\n/)
  assert.match(all.stdout, /\nTrace\n/)
  assert.match(all.stdout, /R2 \(untraced\): 0 tasks, 0 findings/)
  assert.match(all.stdout, /not read: branch-review\.md/)
  const r2 = pane('S1/rules/R2')
  assert.equal(r2.status, 0, r2.stderr)
  assert.match(r2.stdout, /^R2 Checked before merge \[owner\]\nstage: merge\n/)
  assert.match(r2.stdout, /tasks: none/)
  const g = pane('S1/rules/2.1')
  assert.equal(g.status, 0, g.stderr)
  assert.match(g.stdout, /^§2\.1 /)
  assert.match(g.stdout, /\nR1 One economy lane/)
  assert.match(g.stdout, /\nR2 Checked before merge/)
  const step = pane('S1')
  assert.equal(step.status, 0, step.stderr)
  assert.doesNotMatch(step.stdout, /^Rules\n/)
  assert.deepEqual(listing(repo), before)
})

// A real spec may carry a rules block, so the rules source may add nodes: only
// nodes under "<item id>/rules" (the pane node and everything below it).
const isRulesNode = (n) => n.id.split('/')[1] === 'rules'
const pruneRules = (nodes, removed) =>
  nodes.filter((n) => !isRulesNode(n) || (removed.push(n.id), false)).map((n) => (n.children ? { ...n, children: pruneRules(n.children, removed) } : n))

test('the real repository: the rules source adds only rules nodes', () => {
  const root = join(HERE, '..', '..', '..')
  const bare = structuredClone(SCHEMA)
  delete bare.rules
  for (const k of ['rules', 'rule-group', 'rule']) delete bare.kinds[k]
  const removed = []
  const pruned = pruneRules(createState(root, SCHEMA).current().tree, removed)
  assert.deepEqual(pruned, createState(root, bare).current().tree)
  for (const id of removed) assert.match(id, /^[^/]+\/rules(\/|$)/, id)
})
