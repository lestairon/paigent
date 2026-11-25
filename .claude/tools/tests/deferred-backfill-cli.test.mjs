// The back-fill CLI on a temp repository (S25, Task 7).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const TOOLS = join(dirname(fileURLToPath(import.meta.url)), '..')
const CLI = join(TOOLS, 'deferred-backfill.mjs')
const CHECK = join(TOOLS, 'backlog-check.mjs')

const node = (script, root, ...args) => {
  const r = spawnSync(process.execPath, [script, '--root', root, ...args], { cwd: root, encoding: 'utf8' })
  return { code: r.status, out: r.stdout, err: r.stderr }
}
const tmp = () => mkdtempSync(join(tmpdir(), 'deferred-backfill-'))
const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}
const read = (root, rel) => readFileSync(join(root, rel), 'utf8')
const git = (root, ...args) => {
  const r = spawnSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...args], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  return r.stdout.trim()
}

const S1 = '.claude/backlog/items/S1.md'
const S2 = '.claude/backlog/items/S2.md'
const step = (id, order, status, extra) =>
  `---\nid: ${id}\ntitle: "step ${id}"\nkind: step\nstatus: ${status}\norder: ${order}\n${extra}---\n## Evidence\n\n## Decisions\n`

// S1 is closed on main and claims the ledger `one`; S2 claims none; no item
// claims the ledger `stray`, which stays untracked.
function fixture() {
  const root = tmp()
  git(root, 'init', '-q', '-b', 'main')
  put(root, 'docs/plans/one.md', '# one\n')
  put(root, 'src/persist.rs', '// persist\n')
  put(root, '.superpowers/sdd/one/progress.md', '# ledger\n## Carried minors (deferred)\n- task-1: persist.rs drops a byte\n- task-2: none\nTask 3: complete, review deferred\n')
  git(root, 'add', '.')
  git(root, 'commit', '-q', '-m', 'one')
  const sha = git(root, 'rev-parse', '--short', 'HEAD')
  put(root, S1, step('S1', 1, 'closed', `commit: ${sha}\nplan: docs/plans/one.md\n`))
  put(root, S2, step('S2', 2, 'planned', ''))
  git(root, 'add', '.')
  git(root, 'commit', '-q', '-m', 'two')
  put(root, '.superpowers/sdd/stray/progress.md', '## Deferred\n- branch: nobody owns this\n')
  put(root, '.superpowers/sdd/no-ledger/notes.md', 'x\n')
  return root
}

const SUMMARY = 'back-fill: 1 records on 1 items; 1 unplaced; 3 not selected'

test('the dry run prints the counts and changes no file', () => {
  const root = fixture()
  const before = [read(root, S1), read(root, S2)]
  const r = node(CLI, root)
  assert.equal(r.code, 0, r.err)
  assert.deepEqual(r.out.trimEnd().split('\n'), [SUMMARY, '  S1: 1'])
  assert.deepEqual([read(root, S1), read(root, S2)], before)
  assert.equal(git(root, 'status', '--porcelain', '--', '.claude'), '')
})

test('--write writes the records and the report; backlog-check accepts them; a second run adds nothing', () => {
  const root = fixture()
  const untouched = read(root, S2)
  const w = node(CLI, root, '--write', '--date', '2026-11-25', '--report', 'r.md')
  assert.equal(w.code, 0, w.err)
  assert.match(w.out, new RegExp(`^${SUMMARY}$`, 'm'))
  const written = read(root, S1)
  assert.ok(
    written.endsWith(
      '## Decisions\n\n## Deferred\n- S1-D1 — task-1: persist.rs drops a byte\n' +
        '  - from: back-fill — `.superpowers/sdd/one/progress.md`:3\n' +
        '  - touches: `src/persist.rs`\n' +
        '  - state: 2026-11-25 — open\n',
    ),
    written,
  )
  assert.equal(read(root, S2), untouched)
  const rule = 'not a deferred-finding line by the rule'
  assert.equal(
    read(root, 'r.md'),
    [
      '# Back-fill report (S25)',
      '',
      '## Placed',
      '',
      '- S1: 1',
      '',
      '## Unplaced',
      '',
      '- `.superpowers/sdd/stray/progress.md`:2 — no item claims this ledger — - branch: nobody owns this',
      '',
      '## Not selected',
      '',
      `- \`.superpowers/sdd/one/progress.md\`:2 — ${rule} — ## Carried minors (deferred)`,
      `- \`.superpowers/sdd/one/progress.md\`:5 — ${rule} — Task 3: complete, review deferred`,
      `- \`.superpowers/sdd/stray/progress.md\`:1 — ${rule} — ## Deferred`,
      '',
    ].join('\n'),
  )

  assert.equal(node(CHECK, root).code, 0)
  const c = node(CHECK, root, '--check')
  assert.equal(c.code, 0, c.out + c.err)
  assert.doesNotMatch(c.out, /deferred-/)

  const again = node(CLI, root, '--write', '--date', '2026-11-26')
  assert.equal(again.code, 0, again.err)
  assert.match(again.out, /^back-fill: 0 records on 0 items; /)
  assert.equal(read(root, S1), written)
  assert.equal(read(root, S2), untouched)
})

test('without --date the records carry today in UTC', () => {
  const root = fixture()
  const day = () => new Date().toISOString().slice(0, 10)
  const before = day()
  assert.equal(node(CLI, root, '--write').code, 0)
  const written = read(root, S1)
  assert.ok([before, day()].some((d) => written.includes(`  - state: ${d} — open`)), written)
})

test('a usage error exits 2 and writes nothing', () => {
  const root = fixture()
  const before = read(root, S1)
  for (const args of [['--date', 'nope'], ['--date', '2026-02-30'], ['--date'], ['--report'], ['--bogus'], ['extra']]) {
    const r = node(CLI, root, '--write', ...args)
    assert.equal(r.code, 2, args.join(' '))
    assert.match(r.err, /^usage: deferred-backfill\.mjs /)
  }
  assert.equal(read(root, S1), before)
})

test('a root where git ls-files fails exits 2 with a message and writes nothing', () => {
  const root = tmp()
  const r = node(CLI, root, '--write', '--report', 'r.md')
  assert.equal(r.code, 2)
  assert.match(r.err, /git ls-files failed/)
  assert.equal(existsSync(join(root, 'r.md')), false)
})
