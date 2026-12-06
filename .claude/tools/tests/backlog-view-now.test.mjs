import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const SERVER = join(HERE, '..', 'backlog-view', 'server.mjs')
const ROUTES = join(HERE, '..', 'backlog-view', 'routes.mjs')
const tmp = () => mkdtempSync(join(tmpdir(), 'backlog-view-now-'))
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

const PLAN = 'docs/superpowers/plans/p3.md'
const LEDGER = '.superpowers/sdd/p3'

// main has K1; a worktree on step/S3-new has S3 in progress with a three-task plan and a ledger
// where Task 1 is complete, Task 2 has a brief and the last History line is an owner stop.
function inFlight() {
  const top = tmp()
  temps.push(top)
  const repo = join(top, 'repo')
  mkdirSync(repo)
  git(repo, 'init', '-q', '-b', 'main')
  put(repo, '.claude/backlog/items/K1.md', item('K1', 'criterion', 'open', 100))
  git(repo, 'add', '.')
  git(repo, 'commit', '-q', '-m', 'k1')
  const wt = join(top, 'wt')
  git(repo, 'worktree', 'add', '-q', '-b', 'step/S3-new', wt)
  put(wt, '.claude/backlog/items/S3.md', item('S3', 'step', 'in-progress', 30, `tests: [K1]\nplan: ${PLAN}\n`))
  put(wt, PLAN, '# Plan p3\n\n**Goal:** Build three things.\n\n### Task 1: One\n\n- Produces: a.\n\n### Task 2: Two\n\n- Produces: b.\n\n### Task 3: Three\n\n- Produces: c.\n')
  put(wt, `${LEDGER}/plan-path`, PLAN + '\n')
  put(wt, `${LEDGER}/task-2-brief.md`, '### Task 2: Two\n')
  put(wt, `${LEDGER}/progress.md`, [
    `# SDD ledger — plan: ${PLAN}`, '',
    'Task 1: complete (review approved)', '',
    '| step | agent | model | tokens | duration |', '|---|---|---|---|---|',
    '| T1 | implementer | opus | 1,000 | 10 s |', '',
    '## History', '- 2026-11-26 10:00 T2 owner stop: waiting on the owner (progress.md)', '',
  ].join('\n'))
  return { repo, wt }
}

async function serve(repo) {
  const { child, ready } = start(repo)
  after(() => child.kill())
  const port = await ready
  return (path) => fetch(`http://127.0.0.1:${port}${path}`)
}

test('GET /api/now: a step in flight, read from its worktree', async () => {
  const { repo } = inFlight()
  const get = await serve(repo)
  const r = await get('/api/now')
  assert.equal(r.status, 200)
  assert.match(r.headers.get('content-security-policy') ?? '', /default-src 'none'/)
  const body = await r.json()
  assert.equal(body.steps.length, 1)
  const s3 = body.steps[0]
  assert.equal(s3.id, 'S3')
  assert.deepEqual(s3.task, { k: 2, of: 3, n: 2, title: 'Two' })
  assert.equal(s3.state.plain, 'brief written')
  assert.equal(s3.waiting.kind, 'owner stop')
  assert.deepEqual(s3.spent, { tokens: 1000, seconds: 10, unreadable: 0 })
  assert.deepEqual(s3.last, { date: '2026-11-26', time: '10:00' })
})

test('GET /api/now: no step in flight', async () => {
  const top = tmp()
  temps.push(top)
  const repo = join(top, 'repo')
  mkdirSync(repo)
  git(repo, 'init', '-q', '-b', 'main')
  put(repo, '.claude/backlog/items/K1.md', item('K1', 'criterion', 'open', 100))
  git(repo, 'add', '.')
  git(repo, 'commit', '-q', '-m', 'k1')
  const get = await serve(repo)
  const r = await get('/api/now')
  assert.equal(r.status, 200)
  assert.deepEqual(await r.json(), { steps: [] })
})

test('GET /api/now writes nothing and reads no git log', async () => {
  const { repo, wt } = inFlight()
  const before = [listing(repo), listing(wt)]
  const get = await serve(repo)
  for (let i = 0; i < 2; i++) assert.equal((await get('/api/now')).status, 200)
  assert.deepEqual([listing(repo), listing(wt)], before)
  const src = readFileSync(ROUTES, 'utf8')
  const at = src.indexOf('function nowSteps(')
  assert.ok(at >= 0, 'nowSteps in routes.mjs')
  const fn = src.slice(at, src.indexOf('\n}\n', at))
  assert.ok(!fn.includes('logNumstat'), 'no logNumstat in nowSteps')
  assert.ok(!fn.includes('stepContext'), 'no stepContext in nowSteps')
})
