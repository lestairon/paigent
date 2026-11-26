import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SERVER = join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-view', 'server.mjs')
const tmp = () => mkdtempSync(join(tmpdir(), 'backlog-view-split-'))
const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}
const item = (id, kind, status, order, extra = '', body = '') =>
  `---\nid: ${id}\ntitle: "${kind} ${id}"\nkind: ${kind}\nstatus: ${status}\norder: ${order}\n${extra}---\n## Evidence\n${body}\n## Decisions\n`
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

const findNode = (nodes, id) => {
  for (const n of nodes) {
    if (n.id === id) return n
    const c = findNode(n.children, id)
    if (c) return c
  }
  return null
}

const PROPOSAL = 'docs/superpowers/plans/p-split.md'

function proposal({ p1Title = 'Places and homes', p1Resp = 'P1 owns the places module' } = {}) {
  return [
    '# P Split Proposal',
    '',
    '**Backlog item:** S9',
    '**Spec:** `docs/spec.md`',
    '**Version:** 2',
    '',
    '## Why split',
    '',
    'Two concerns.',
    '',
    '## Parts',
    '',
    '### P1: ' + p1Title,
    '',
    '**Covers:** §1',
    '**Depends on:** none',
    '**Tasks (estimate):** 2',
    '**Responsibility:** ' + p1Resp,
    '**Rule check:** fine',
    '**Becomes:** —',
    '**Task outline:**',
    '- Labels',
    '- Homes',
    '',
    '### P2: Guests',
    '',
    '**Covers:** §2',
    '**Depends on:** P1',
    '**Tasks (estimate):** 1',
    '**Responsibility:** P2 owns guests',
    '**Rule check:** fine',
    '**Becomes:** S19',
    '**Task outline:**',
    '- Guests',
    '',
    '### P3: Votes later',
    '',
    '**Covers:** §3',
    '**Depends on:** none',
    '**Tasks (estimate):** 1',
    '**Responsibility:** P3 owns votes',
    '**Rule check:** fine',
    '**Becomes:** dropped — later',
    '**Task outline:**',
    '- Votes',
    '',
    '## Coverage',
    '',
    '- §1 — P1',
    '- §2 — P2',
    '- §3 — P3',
    '',
  ].join('\n')
}

function fixture() {
  const root = tmp()
  temps.push(root)
  put(root, '.claude/backlog/items/K4.md', item('K4', 'criterion', 'open', 100))
  put(root, '.claude/backlog/items/S9.md', item('S9', 'step', 'in-progress', 75, `tests: [K4]\nsplit: ${PROPOSAL}\n`))
  put(root, '.claude/backlog/items/S19.md', item('S19', 'step', 'planned', 76, 'parent: S9\ntests: [K4]\n'))
  put(root, '.claude/backlog/items/S30.md', item('S30', 'step', 'planned', 80, 'tests: [K4]\nsplit: .env\n'))
  put(root, PROPOSAL, proposal())
  put(root, '.superpowers/sdd/p/split-v1.md', proposal({ p1Resp: 'P1 owned something else' }))
  put(root, '.env', 'SECRET=x\n')
  return root
}

test('server --dump: split proposal parts and outlines under the step', () => {
  const root = fixture()
  const r = spawnSync(process.execPath, [SERVER, '--root', root, '--dump'], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  const { roots } = JSON.parse(r.stdout)
  const k4 = roots.find((n) => n.id === 'K4')
  assert.deepEqual(k4.children.map((c) => c.id), ['S9', 'S30'])
  const s9 = findNode(roots, 'S9')
  assert.ok(s9.badges.some((b) => b.text === 'split proposal v2'))
  assert.deepEqual(s9.children.map((c) => c.id), ['S19', 'S9/P1', 'S9/P3'])
  const p1 = findNode(roots, 'S9/P1')
  assert.ok(p1.badges.some((b) => b.type === 'changed'))
  const p3 = findNode(roots, 'S9/P3')
  assert.ok(!p3.badges.some((b) => b.type === 'changed'))
  assert.equal(p3.status, 'dropped')
  assert.ok(findNode(roots, 'S9/P1/1'))
  assert.ok(findNode(roots, 'S9/P1/2'))
  assert.equal(findNode(roots, 'S9/P2'), null)
  const s30 = findNode(roots, 'S30')
  assert.ok(s30.badges.some((b) => b.text === 'split proposal not readable: .env'))
  assert.deepEqual(s30.children, [])
  assert.ok(!r.stdout.includes('SECRET'))
})

test('server: part panes, live rebuild of a proposal, no writes', async (t) => {
  const root = fixture()
  const before = listing(root)
  const { child, ready } = start(root)
  after(() => child.kill())
  const port = await ready
  const base = `http://127.0.0.1:${port}`
  const get = async (path, expect = 200) => {
    const r = await fetch(base + path)
    assert.equal(r.status, expect, path)
    return r
  }

  await t.test('part pane', async () => {
    const p1 = await (await get('/api/node?id=S9%2FP1')).json()
    assert.equal(p1.id, 'S9/P1')
    assert.equal(p1.file, PROPOSAL)
    assert.ok(p1.bodyHtml.includes('P1 owns the places module'))
    assert.ok(!p1.bodyHtml.includes('Votes later'))
    assert.equal(p1.links.length, 1)
    assert.deepEqual(
      [p1.links[0].label, p1.links[0].path, p1.links[0].servable],
      ['split proposal', PROPOSAL, true],
    )
    assert.ok(p1.header.some(([k, v]) => k === 'part' && v === 'P1'))
    assert.ok(p1.header.some(([k, v]) => k === 'step' && v === 'S9'))
  })

  await t.test('outline pane', async () => {
    const o = await (await get('/api/node?id=S9%2FP1%2F2')).json()
    assert.ok(o.header.some(([k, v]) => k === 'task' && v === '2'))
    assert.ok(o.header.some(([k, v]) => k === 'part' && v === 'P1'))
  })

  await t.test('a part that became a step resolves to the step pane', async () => {
    const p2 = await (await get('/api/node?id=S9%2FP2')).json()
    assert.deepEqual(
      [p2.id, p2.kind, p2.title, p2.file, p2.unit.alias],
      ['S9/P2', 'step', 'step S19', '.claude/backlog/items/S19.md', 'S9/P2'],
    )
  })

  await t.test('live rebuild', async () => {
    const { version } = await (await get('/api/tree')).json()
    const path = join(root, PROPOSAL)
    writeFileSync(path, proposal({ p1Title: 'Places renamed' }))
    utimesSync(path, new Date(), new Date(Date.now() + 5000))
    const deadline = Date.now() + 5000
    let body
    for (;;) {
      body = await (await get(`/api/tree?since=${version}`)).json()
      if (!body.unchanged || Date.now() > deadline) break
      await new Promise((ok) => setTimeout(ok, 200))
    }
    assert.notEqual(body.version, version)
    assert.equal(findNode(body.roots, 'S9/P1').title, 'Places renamed')
  })

  child.kill()
  await new Promise((ok) => (child.exitCode !== null ? ok() : child.once('exit', ok)))

  await t.test('no writes', () => {
    const now = listing(root).filter((l) => !l.startsWith(PROPOSAL))
    assert.deepEqual(now, before.filter((l) => !l.startsWith(PROPOSAL)))
  })
})
