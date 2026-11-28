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
const D = '2026-11-27'

const write = (root, ...args) => {
  const r = spawnSync(process.execPath, [CLI, '--root', root, '--date', D, ...args], { encoding: 'utf8' })
  return { code: r.status, out: r.stdout, err: r.stderr }
}
const bare = (...args) => {
  const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' })
  return { code: r.status, out: r.stdout, err: r.stderr }
}
const check = (root) => spawnSync(process.execPath, [CHECK, '--check', '--root', root], { encoding: 'utf8' })
const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}
const read = (root, rel) => readFileSync(join(root, rel), 'utf8')
const git = (root, ...args) => {
  const r = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  return r.stdout.trim()
}
const step = (id, order, status, extra = '', evidence = '') =>
  `---\nid: ${id}\ntitle: "step ${id}"\nkind: step\nstatus: ${status}\norder: ${order}\n${extra}---\n## Evidence\n${evidence}\n## Decisions\n`
const itemPath = (id) => `.claude/backlog/items/${id}.md`

// A git repo on main: S1 and S2 planned, S3 with no ## Decisions, an umbrella
// U with C1 closed on main and C2 planned, a ledger, and a generated index.
function repo() {
  const root = mkdtempSync(join(tmpdir(), 'backlog-write-cli-'))
  git(root, 'init', '-q', '-b', 'main')
  git(root, 'config', 'user.name', 't')
  git(root, 'config', 'user.email', 't@t')
  git(root, 'config', 'commit.gpgsign', 'false')
  put(root, 'a.txt', 'a\n')
  git(root, 'add', '.')
  git(root, 'commit', '-q', '-m', 'one')
  const sha = git(root, 'rev-parse', 'HEAD')
  put(root, itemPath('S1'), step('S1', 1, 'planned'))
  put(root, itemPath('S2'), step('S2', 2, 'planned'))
  put(root, itemPath('S3'), '---\nid: S3\ntitle: "step S3"\nkind: step\nstatus: planned\norder: 3\n---\n## Evidence\n')
  put(root, itemPath('U'), step('U', 4, 'in-progress'))
  put(root, itemPath('C1'), step('C1', 1, 'closed', `parent: U\ncommit: ${sha}\n`))
  put(root, itemPath('C2'), step('C2', 2, 'planned', 'parent: U\n'))
  put(root, '.superpowers/sdd/x/progress.md', '# ledger\n')
  const gen = spawnSync(process.execPath, [CHECK, '--root', root], { encoding: 'utf8' })
  assert.equal(gen.status, 0, gen.stdout)
  git(root, 'add', '.')
  git(root, 'commit', '-q', '-m', 'items')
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

const succeeds = (root, r) => {
  assert.equal(r.code, 0, r.out + r.err)
  assert.equal(r.out, '')
  assert.equal(r.err, '')
  const c = check(root)
  assert.equal(c.status, 0, c.stdout)
}

const failsUntouched = (root, args, file) => {
  const before = snapshot(root)
  const r = write(root, ...args)
  assert.equal(r.code, 1, r.out + r.err)
  const lines = r.out.trim().split('\n')
  assert.equal(lines.length, 1, r.out)
  const j = JSON.parse(lines[0])
  assert.deepEqual(Object.keys(j).sort(), ['error', 'file', 'op'])
  assert.equal(typeof j.error, 'string')
  if (file !== undefined) assert.equal(j.file, file)
  assert.deepEqual(snapshot(root), before)
  return j
}

test('item --set re-renders the index, prints nothing and leaves backlog-check happy', () => {
  const root = repo()
  const before = read(root, itemPath('S1'))
  succeeds(root, write(root, 'item', 'S1', '--set', 'status=in-progress', 'plan=a.txt', '--set', 'branch=step/S1-x'))
  assert.equal(read(root, itemPath('S1')), before.replace('status: planned\n', 'status: in-progress\n').replace('order: 1\n', 'order: 1\nplan: a.txt\nbranch: step/S1-x\n'))
  assert.match(read(root, '.claude/backlog.md'), /\| S1 \| step \| +\| step \| in-progress \| step S1 \| a\.txt \|/)
  succeeds(root, write(root, 'item', 'S1', '--unset', 'plan'))
  assert.doesNotMatch(read(root, itemPath('S1')), /plan:/)
})

test('evidence --line, --line --link and --append write their forms', () => {
  const root = repo()
  const base = read(root, itemPath('S1'))
  succeeds(root, write(root, 'evidence', 'S1', '--line', 'built: T1 to T3'))
  succeeds(root, write(root, 'evidence', 'S1', '--line', 'close-out a..b', '--link', '.superpowers/sdd/x/progress.md'))
  succeeds(root, write(root, 'evidence', 'S1', '--line', 'merged'))
  succeeds(root, write(root, 'evidence', 'S1', '--append', 'owner: yes'))
  assert.equal(
    read(root, itemPath('S1')),
    base.replace(
      '## Evidence\n',
      '## Evidence\n- 2026-11-27 — built: T1 to T3\n- 2026-11-27 — close-out a..b; [progress.md](.superpowers/sdd/x/progress.md); owner: yes\n- 2026-11-27 — merged\n',
    ),
  )
})

test('decision --ruling and --owner write their forms', () => {
  const root = repo()
  const base = read(root, itemPath('S2'))
  succeeds(root, write(root, 'decision', 'S2', '--ruling', '--what', 'three tasks', '--why', 'size', '--cost', 'one spawn'))
  succeeds(root, write(root, 'decision', 'S2', '--owner', 'plan it whole'))
  assert.equal(read(root, itemPath('S2')), `${base}- 2026-11-27 — ruling — three tasks; why: size; cost if wrong: one spawn\n- 2026-11-27 — owner — plan it whole\n`)
})

test('close --sha closes the child and its umbrella', () => {
  const root = repo()
  const sha = git(root, 'rev-parse', 'HEAD')
  succeeds(root, write(root, 'close', 'C2', '--sha', sha))
  assert.equal(read(root, itemPath('C2')), step('C2', 2, 'closed', `parent: U\ncommit: ${sha}\n`, `- 2026-11-27 — merged to main as ${sha.slice(0, 7)} (no push); status closed\n`))
  assert.equal(read(root, itemPath('U')), step('U', 4, 'closed', `commit: ${sha}\n`, '- 2026-11-27 — closed with its last child; children C1, C2\n'))
  assert.match(read(root, '.claude/backlog.md'), /\| U \| step \| +\| umbrella \| closed \|/)
})

test('failures print one JSON line and change no file', () => {
  const root = repo()
  failsUntouched(root, ['item', 'S99', '--set', 'status=built'])
  failsUntouched(root, ['decision', 'S99', '--owner', 'x'])
  const bogus = failsUntouched(root, ['item', 'S1', '--set', 'status=bogus'], itemPath('S1'))
  assert.match(bogus.error, /bad-status/)
  failsUntouched(root, ['evidence', 'S1', '--append', 'owner: yes'], itemPath('S1'))
  const side = git(root, 'commit-tree', 'HEAD^{tree}', '-p', 'HEAD', '-m', 'side')
  const off = failsUntouched(root, ['close', 'C2', '--sha', side])
  assert.match(off.error, /closed-not-on-main/)
})

test('a pre-existing error elsewhere does not block an unrelated write', () => {
  const root = repo()
  put(root, itemPath('S2'), step('S2', 2, 'bogus'))
  assert.equal(check(root).status, 1)
  const r = write(root, 'evidence', 'S1', '--line', 'x')
  assert.equal(r.code, 0, r.out)
  assert.match(read(root, itemPath('S1')), /- 2026-11-27 — x\n/)
})

test('no args and an unknown op exit 2 with usage naming every op and flag', () => {
  for (const r of [bare(), bare('--root', repo(), 'bogus'), bare('item'), bare('--paths', 'a', 'item', 'S1', '--set', 'status=built')]) {
    assert.equal(r.code, 2, r.out + r.err)
    assert.equal(r.out, '')
    for (const word of ['item', 'evidence', 'decision', 'close', 'batch', '--root', '--date', '--time', '--commit', '--paths', '--set', '--unset', '--line', '--link', '--append', '--ruling', '--what', '--why', '--cost', '--owner', '--sha', '--json']) {
      assert.ok(r.err.includes(word), `usage names ${word}`)
    }
  }
  const root = repo()
  const before = snapshot(root)
  assert.equal(write(root, 'item', 'S1', '--bogus', 'x').code, 2)
  assert.equal(write(root, 'batch', '--json', '[["item","S1","--set","status=built"],["nope"]]').code, 2)
  assert.deepEqual(snapshot(root), before)
})

const three = [
  ['item', 'S1', '--set', 'status=in-progress'],
  ['evidence', 'S1', '--line', 'one'],
  ['decision', 'S1', '--owner', 'two'],
]
const afterThree = (root) => {
  const t = read(root, itemPath('S1'))
  assert.match(t, /status: in-progress\n/)
  assert.match(t, /## Evidence\n- 2026-11-27 — one\n/)
  assert.match(t, /## Decisions\n- 2026-11-27 — owner — two\n/)
}

test('batch --json applies three ops as one write', () => {
  const root = repo()
  succeeds(root, write(root, 'batch', '--json', JSON.stringify(three)))
  afterThree(root)
})

test('batch <file> applies three ops as one write', () => {
  const root = repo()
  const dir = mkdtempSync(join(tmpdir(), 'backlog-write-batch-'))
  writeFileSync(join(dir, 'ops.json'), JSON.stringify(three))
  succeeds(root, write(root, 'batch', join(dir, 'ops.json')))
  afterThree(root)
})

test('a batch whose third op fails writes nothing', () => {
  const root = repo()
  const j = failsUntouched(root, ['batch', '--json', JSON.stringify([three[0], three[1], ['item', 'S99', '--set', 'status=built']])])
  assert.equal(j.op, 'item')
  failsUntouched(root, ['batch', '--json', JSON.stringify([three[0], three[1], ['item', 'S2', '--set', 'status=bogus']])])
})

test('--commit commits exactly the item, the index and --paths, and leaves an unrelated staged file staged', () => {
  const root = repo()
  put(root, 'unrelated.txt', 'u\n')
  git(root, 'add', 'unrelated.txt')
  put(root, 'notes.txt', 'n\n')
  succeeds(root, write(root, '--commit', 'S1: start\n\nCo-Authored-By: t <t@t>', '--paths', 'notes.txt', 'item', 'S1', '--set', 'status=in-progress'))
  assert.deepEqual(git(root, 'show', '--name-only', '--format=', 'HEAD').split('\n').sort(), ['.claude/backlog.md', '.claude/backlog/items/S1.md', 'notes.txt'])
  assert.equal(git(root, 'log', '-1', '--format=%B'), 'S1: start\n\nCo-Authored-By: t <t@t>')
  assert.equal(git(root, 'diff', '--cached', '--name-only'), 'unrelated.txt')
  assert.equal(git(root, 'status', '--porcelain', '--', '.claude', 'notes.txt'), '')
})

test('a failing --commit leaves the files written and prints op commit', () => {
  const root = repo()
  const r = write(root, '--commit', 'm', '--paths', 'missing.txt', 'evidence', 'S1', '--line', 'x')
  assert.equal(r.code, 1)
  assert.equal(JSON.parse(r.out.trim()).op, 'commit')
  assert.match(read(root, itemPath('S1')), /- 2026-11-27 — x\n/)
})

test('--date sets the dates; the default is today, local', () => {
  const root = repo()
  succeeds(root, write(root, '--date', '2026-01-02', 'decision', 'S1', '--owner', 'x'))
  assert.match(read(root, itemPath('S1')), /- 2026-01-02 — owner — x\n/)
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  const r = bare('--root', root, 'evidence', 'S1', '--line', 'today')
  succeeds(root, r)
  assert.match(read(root, itemPath('S1')), new RegExp(`- ${today} — today\\n`))
  assert.equal(write(root, '--date', '2026-1-2', 'evidence', 'S1', '--line', 'x').code, 2)
})
