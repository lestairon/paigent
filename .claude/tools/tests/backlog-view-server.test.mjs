import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import http from 'node:http'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SERVER = join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-view', 'server.mjs')
const tmp = () => mkdtempSync(join(tmpdir(), 'backlog-view-server-'))
const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}
const item = (id, kind, status, order, extra = '', body = '') =>
  `---\nid: ${id}\ntitle: "${kind} ${id}"\nkind: ${kind}\nstatus: ${status}\norder: ${order}\n${extra}---\n## Evidence\n${body}\n## Decisions\n`
const git = (root, ...args) => {
  // gc.auto/maintenance.auto off: git's detached auto-maintenance creates .git/objects/maintenance.lock, which vanishes mid-listing()
  const r = spawnSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', '-c', 'gc.auto=0', '-c', 'maintenance.auto=false', ...args], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  return r.stdout.trim()
}
const temps = []
after(() => {
  for (const d of temps) rmSync(d, { recursive: true, force: true })
})

// names and sizes of every file under dir, sorted
function listing(dir, rel = '') {
  const out = []
  for (const e of readdirSync(join(dir, rel), { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name
    if (e.isDirectory()) out.push(`${r}/`, ...listing(dir, r))
    else out.push(`${r}\t${statSync(join(dir, r)).size}`)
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

function raw(port, path, { method = 'GET', host } = {}) {
  return new Promise((ok, fail) => {
    const req = http.request({ host: '127.0.0.1', port, path, method, headers: host ? { host } : {} }, (res) => {
      let body = ''
      res.setEncoding('utf8')
      res.on('data', (d) => { body += d })
      res.on('end', () => ok({ status: res.statusCode, headers: res.headers, body }))
    })
    req.on('error', fail)
    req.end()
  })
}

const findNode = (nodes, id) => {
  for (const n of nodes) {
    if (n.id === id) return n
    const c = findNode(n.children, id)
    if (c) return c
  }
  return null
}

test('server: tree, node, file, host and method checks, live rebuild, no writes', async (t) => {
  const root = tmp()
  const outside = tmp()
  temps.push(root, outside)
  put(root, '.claude/backlog/items/K1.md', item('K1', 'criterion', 'open', 100))
  put(root, '.claude/backlog/items/S1.md', item('S1', 'step', 'closed', 10,
    'tests: [K1]\nplan: docs/superpowers/plans/p1.md\ncommit: abcdef1\n',
    '- 2026-11-23 — built ([ledger](.superpowers/sdd/p1/progress.md))\n\nsee `bench/results/n.md`\n\n<script>x</script>\n'))
  put(root, '.claude/backlog/items/S2.md', item('S2', 'step', 'planned', 20))
  put(root, 'docs/superpowers/plans/p1.md', '# Plan p1\n\n### Task 1: One\n\nfirst body\n\n### Task 2: Two\n\nsecond body\n')
  put(root, '.superpowers/sdd/p1/progress.md',
    '# progress\n\n## Cost table\n| step | agent | model | tokens | duration |\n|---|---|---|---|---|\n| T1 | implementer | opus | 1,000 | 10 s |\n- Task 1: complete\n')
  put(root, 'bench/results/n.md', '# note\n')
  put(root, '.env', 'SECRET=x\n')
  put(outside, 'outside.md', '# outside\n')
  const before = listing(root)

  const { child, ready } = start(root)
  after(() => child.kill())
  const port = await ready
  const base = `http://127.0.0.1:${port}`
  const responses = []
  const get = async (path, expect = 200) => {
    const r = await fetch(base + path)
    responses.push(r)
    assert.equal(r.status, expect, path)
    return r
  }

  let version
  await t.test('tree', async () => {
    const body = await (await get('/api/tree')).json()
    version = body.version
    assert.match(version, /^[0-9a-f]{12}$/)
    assert.ok(body.statuses.step.closed.icon)
    const k1 = body.roots[0]
    assert.equal(k1.id, 'K1')
    assert.deepEqual(k1.children.map((c) => c.id), ['S1'])
    const [t1, t2] = k1.children[0].children
    assert.equal(t1.id, 'S1/T1')
    assert.equal(t1.status, 'done')
    assert.equal(t1.statusFrom, 'ledger')
    assert.deepEqual(t1.cost, { tokens: 1000, seconds: 10 })
    assert.equal(t2.id, 'S1/T2')
    assert.equal(t2.status, 'done')
    assert.equal(t2.statusFrom, 'step closed')
    const unlinked = body.roots.find((r) => r.id === 'unlinked')
    assert.deepEqual(unlinked.children.map((c) => c.id), ['S2'])
  })

  await t.test('node panes', async () => {
    const s1 = await (await get('/api/node?id=S1')).json()
    assert.ok(s1.bodyHtml.includes('&lt;script&gt;'))
    assert.ok(!s1.bodyHtml.includes('<script'))
    assert.ok(s1.links.some((l) => l.label === 'plan' && l.path === 'docs/superpowers/plans/p1.md' && l.servable === true))
    assert.ok(s1.links.some((l) => l.path === '.superpowers/sdd/p1/progress.md' && l.servable === true))
    assert.ok(s1.links.some((l) => l.label === 'mentioned' && l.path === 'bench/results/n.md'))
    assert.equal(new Set(s1.links.map((l) => l.path)).size, s1.links.length)
    assert.ok(s1.header.some(([k, v]) => k === 'tests' && v === 'K1'))
    const t2 = await (await get('/api/node?id=S1%2FT2')).json()
    assert.ok(t2.bodyHtml.includes('second body'))
    assert.ok(!t2.bodyHtml.includes('first body'))
    assert.ok(t2.links.some((l) => l.label === 'plan'))
    assert.ok(t2.links.some((l) => l.label === 'ledger'))
    await get('/api/node?id=nope', 404)
  })

  await t.test('files through the allowlist', async () => {
    const plan = await (await get('/api/file?root=main&path=docs/superpowers/plans/p1.md')).json()
    assert.ok(plan.html.includes('<h3>'))
    const env = await get('/api/file?root=main&path=.env', 403)
    assert.ok(!(await env.text()).includes('SECRET'))
    await get(`/api/file?root=main&path=../${basename(outside)}/outside.md`, 403)
    await get('/api/file?root=main&path=/etc/passwd', 403)
    await get('/api/file?root=nope&path=docs/superpowers/plans/p1.md', 404)
    const rel = await (await get('/api/file?root=main&path=progress.md&from=.superpowers/sdd/p1/x.md')).json()
    assert.equal(rel.path, '.superpowers/sdd/p1/progress.md')
  })

  await t.test('static, method and host', async () => {
    const page = await get('/')
    assert.match(page.headers.get('content-type'), /^text\/html/)
    await get('/app.js')
    await get('/static/app.js', 404)
    const climb = await raw(port, '/../schema.json')
    assert.equal(climb.status, 404)
    const doubled = await raw(port, '//x/', { host: `127.0.0.1:${port}` })
    assert.equal(doubled.status, 404)
    const post = await raw(port, '/api/tree', { method: 'POST', host: `127.0.0.1:${port}` })
    assert.equal(post.status, 405)
    const evil = await raw(port, '/api/tree', { host: `evil.example:${port}` })
    assert.equal(evil.status, 403)
    const wrongPort = await raw(port, '/api/tree', { host: `127.0.0.1:${port === 1 ? 2 : port - 1}` })
    assert.equal(wrongPort.status, 403)
    const local = await raw(port, '/api/tree', { host: `localhost:${port}` })
    assert.equal(local.status, 200)
    for (const r of [climb, post, evil, local]) assert.ok(r.headers['content-security-policy'].includes("default-src 'none'"))
    for (const r of responses) assert.ok(r.headers.get('content-security-policy').includes("default-src 'none'"), r.url)
  })

  await t.test('version tag and live rebuild', async () => {
    const same = await (await get(`/api/tree?since=${version}`)).json()
    assert.deepEqual(same, { version, unchanged: true })
    const s2 = join(root, '.claude/backlog/items/S2.md')
    writeFileSync(s2, item('S2', 'step', 'in-progress', 20))
    const later = new Date(Date.now() + 5000)
    utimesSync(s2, later, later)
    const deadline = Date.now() + 5000
    let body
    for (;;) {
      body = await (await get(`/api/tree?since=${version}`)).json()
      if (!body.unchanged || Date.now() > deadline) break
      await new Promise((ok) => setTimeout(ok, 200))
    }
    assert.notEqual(body.version, version)
    assert.equal(findNode(body.roots, 'S2').status, 'in-progress')
  })

  await t.test('no writes', () => {
    const now = listing(root).filter((l) => !l.startsWith('.claude/backlog/items/S2.md'))
    assert.deepEqual(now, before.filter((l) => !l.startsWith('.claude/backlog/items/S2.md')))
  })
})

test('server --dump: a step in flight is read from its worktree', () => {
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
  put(wt, '.claude/backlog/items/S3.md', item('S3', 'step', 'planned', 30, 'tests: [K1]\n'))
  const r = spawnSync(process.execPath, [SERVER, '--root', repo, '--dump'], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  const { version, roots } = JSON.parse(r.stdout)
  assert.match(version, /^[0-9a-f]{12}$/)
  const k1 = roots.find((n) => n.id === 'K1')
  const s3 = k1.children.find((n) => n.id === 'S3')
  assert.ok(s3, 'S3 under K1')
  assert.deepEqual(s3.badges.find((b) => b.type === 'flight'), { type: 'flight', text: `in flight · ${realpathSync(wt)}` })
})

test('server: a bad port is a usage error', () => {
  const root = tmp()
  temps.push(root)
  const r = spawnSync(process.execPath, [SERVER, '--root', root, '--port', 'x'], { encoding: 'utf8' })
  assert.equal(r.status, 2)
  assert.match(r.stderr, /usage/)
})
