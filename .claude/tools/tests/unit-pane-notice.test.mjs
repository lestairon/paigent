// S44 Task 4 (S20-D8): the hidden-summary notice shows once, on the step pane, and
// --pane --show-summary dumps the pane with the summary row shown. summary rows carry show here, so
// SUMMARY_ROW's value does not move these tests.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { HIDDEN_RESULTS, SUMMARY_ROW, paneRows, paneText } from '../lib/unit-pane.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const SERVER = join(HERE, '..', 'backlog-view', 'server.mjs')
const FIX = join(HERE, 'fixtures', 'unit', 'new')
const NOTICE = 'summary row hidden: acceptance re-run failed'
const rowOf = (rows, name) => rows.find((r) => r.row === name)

test('paneRows: the hidden notice is on a step only; every other kind has a summary row with no lines', () => {
  const step = rowOf(paneRows({ id: 'S7', kind: 'step' }, { show: false }), 'summary')
  assert.deepEqual(step.lines, [{ text: NOTICE, muted: false, link: { root: 'main', path: HIDDEN_RESULTS }, files: null }])
  for (const kind of ['task', 'criterion', 'idea', 'part']) {
    const rows = paneRows({ id: 'x', kind }, { show: false })
    assert.deepEqual(rowOf(rows, 'summary'), { row: 'summary', label: 'summary', lines: [] }, kind)
    assert.equal(rows[1].row, 'summary', kind)
  }
})

test('paneText: a task with the row hidden prints summary with no line under it', () => {
  const text = paneText(paneRows({ id: 'S7/T1', kind: 'task' }, { show: false }))
  assert.ok(text.includes('\nsummary\nladder\n'), text)
  assert.ok(!text.includes(NOTICE), text)
})

test('app.js: renderUnit skips a row with no lines before it appends a section', () => {
  const js = readFileSync(join(HERE, '..', 'backlog-view', 'static', 'app.js'), 'utf8')
  const start = js.indexOf('function renderUnit(')
  const body = js.slice(start, js.indexOf('\n}\n', start))
  assert.ok(start >= 0 && body.length > 0)
  const check = body.search(/\.length\s*===\s*0\)\s*continue/)
  assert.ok(check >= 0, body)
  assert.ok(check < body.indexOf("el('section'"), body)
  assert.ok(check < body.indexOf('box.appendChild(sec)'), body)
})

const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}
const item = (id, kind, status, order, extra = '') =>
  `---\nid: ${id}\ntitle: "${kind} ${id}"\nkind: ${kind}\nstatus: ${status}\norder: ${order}\n${extra}---\n## Evidence\n\n## Decisions\n`
const git = (root, ...args) => {
  const r = spawnSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...args], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  return r.stdout.trim()
}
const temps = []
after(() => {
  for (const d of temps) rmSync(d, { recursive: true, force: true })
})

const PLAN = 'docs/superpowers/plans/p7.md'
const LEDGER = '.superpowers/sdd/p7'

// A repository with step S7 on its plan, one task commit, and a ledger whose progress.md has the
// step's ## Summary and whose task 1 has a report and a review (Task 1's new-shape fixtures).
function fixture() {
  const repo = mkdtempSync(join(tmpdir(), 'unit-pane-notice-'))
  temps.push(repo)
  git(repo, 'init', '-q', '-b', 'main')
  put(repo, '.claude/backlog/items/K1.md', item('K1', 'criterion', 'open', 100))
  put(repo, '.claude/backlog/items/S7.md', item('S7', 'step', 'in-progress', 10, `tests: [K1]\nplan: ${PLAN}\n`))
  put(repo, PLAN, '# Plan p7\n\n**Goal:** Build the unit. More text.\n\n### Task 1: One\n\n- Produces: the first file.\n')
  git(repo, 'add', '.')
  git(repo, 'commit', '-q', '-m', 'plan p7')
  const base = git(repo, 'rev-parse', 'HEAD')
  put(repo, 'docs/a.md', 'a\n')
  git(repo, 'add', '.')
  git(repo, 'commit', '-q', '-m', 'task one')
  const c1 = git(repo, 'rev-parse', 'HEAD')
  mkdirSync(join(repo, LEDGER), { recursive: true })
  for (const f of ['task-1-review.md', 'task-1-report.md', 'branch-review.md']) copyFileSync(join(FIX, f), join(repo, LEDGER, f))
  put(repo, `${LEDGER}/progress.md`, [
    `# SDD ledger — plan: ${PLAN}`, '',
    `Task 1: complete (commits ${base.slice(0, 7)}..${c1.slice(0, 7)}, review approved)`, '',
    '## Summary', 'did: the unit is built', 'found: none', 'differs: none', 'open: none', 'safe: none', '',
  ].join('\n'))
  return repo
}

// A dump cut in two: the summary row's lines, and everything else (the summary label kept).
function cut(text) {
  const lines = text.split('\n')
  const at = lines.indexOf('summary')
  assert.ok(at >= 0, text)
  let end = at + 1
  while (end < lines.length && lines[end].startsWith('  ')) end++
  return { summary: lines.slice(at + 1, end), rest: [...lines.slice(0, at + 1), ...lines.slice(end)].join('\n') }
}

test('server: --pane --show-summary shows the summary row; without it the dump is the hidden one', async (t) => {
  const repo = fixture()
  const run = (...args) => spawnSync(process.execPath, [SERVER, '--root', repo, ...args], { encoding: 'utf8' })
  const dump = (...args) => {
    const r = run(...args)
    assert.equal(r.status, 0, r.stderr)
    return r.stdout
  }

  // Without the flag the row follows SUMMARY_ROW: hidden today, else the same as with the flag.
  await t.test('a step: the plain dump has the notice, the flag shows the five lines and changes nothing else', () => {
    const plain = cut(dump('--pane', 'S7'))
    const shown = cut(dump('--pane', 'S7', '--show-summary'))
    assert.deepEqual(plain.summary, SUMMARY_ROW ? shown.summary : ['  ' + NOTICE])
    assert.equal(shown.summary[0], '  did: the unit is built')
    assert.ok(!shown.summary.includes('  ' + NOTICE))
    assert.equal(shown.rest, plain.rest)
  })

  await t.test('a task: no line under summary without the flag, its did line with it', () => {
    const plain = cut(dump('--pane', 'S7/T1'))
    const shown = cut(dump('--show-summary', '--pane', 'S7/T1'))
    assert.deepEqual(plain.summary, SUMMARY_ROW ? shown.summary : [])
    assert.ok(shown.summary[0].startsWith('  did: '), shown.summary[0])
    assert.equal(shown.rest, plain.rest)
  })

  await t.test('--show-summary without --pane is a usage error', () => {
    for (const args of [['--show-summary'], ['--show-summary', '--dump']]) {
      const r = run(...args)
      assert.equal(r.status, 2, args.join(' '))
      assert.equal(r.stdout, '')
      assert.match(r.stderr, /--show-summary needs --pane/)
      assert.match(r.stderr, /\[--show-summary\]/)
    }
  })
})
