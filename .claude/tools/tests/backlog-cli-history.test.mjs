import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const CLI = join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-check.mjs')

const run = (root, ...args) => {
  const r = spawnSync(process.execPath, [CLI, '--root', root, ...args], { encoding: 'utf8' })
  return { code: r.status, out: r.stdout, err: r.stderr }
}
const tmp = () => mkdtempSync(join(tmpdir(), 'backlog-cli-history-'))
const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}
const step = (id, order, status, extra = '') =>
  `---\nid: ${id}\ntitle: "step ${id}"\nkind: step\nstatus: ${status}\norder: ${order}\n${extra}---\n## Evidence\n\n## Decisions\n`
const item = (root, id, text) => put(root, `.claude/backlog/items/${id}.md`, text)

const HISTORY = '# Progress\n\n## History\n- 2026-01-02 10:00 T1 fix 1: fault context — first\n- 2026-01-03 second line\n'
const LAST = '2026-01-03 second line'
const CURRENT = 'current: S1 step S1 [in-progress]'
const NEXT = 'next: S2 step S2'

// A root with S1 (in-progress) and S2 (planned).
const base = () => {
  const root = tmp()
  item(root, 'S1', step('S1', 1, 'in-progress'))
  item(root, 'S2', step('S2', 2, 'planned'))
  return root
}
// A worktree of step id under <wts>/<dir> whose item names plan stem, with an optional ledger.
const worktree = (wts, dir, id, { plan = 'docs/superpowers/plans/2026-01-01-x.md', ledger = HISTORY, stem = '2026-01-01-x' } = {}) => {
  put(wts, `${dir}/.claude/backlog/items/${id}-x.md`, step(id, 1, 'in-progress', plan === null ? '' : `plan: ${plan}\n`))
  if (ledger !== null) put(wts, `${dir}/.superpowers/sdd/${stem}/progress.md`, ledger)
}
const summary = (root) => {
  const r = run(root, '--summary')
  assert.equal(r.code, 0, r.err)
  const lines = r.out.trim().split('\n')
  assert.ok(lines.length <= 8, r.out)
  return lines
}
const lineOf = (lines, prefix) => lines.find((l) => l.startsWith(prefix))

test('baseline: no worktrees, the step lines carry no suffix', () => {
  const lines = summary(base())
  assert.equal(lineOf(lines, 'current:'), CURRENT)
  assert.equal(lineOf(lines, 'next:'), NEXT)
})

test('the current line ends with the in-flight step\'s last History line', () => {
  const root = base()
  worktree(join(root, '.worktrees'), 'S1-x', 'S1')
  const lines = summary(root)
  assert.equal(lineOf(lines, 'current:'), `${CURRENT} · last: ${LAST}`)
  assert.equal(lineOf(lines, 'next:'), NEXT)
})

test('no ledger file: the line is unchanged', () => {
  const root = base()
  worktree(join(root, '.worktrees'), 'S1-x', 'S1', { ledger: null })
  assert.equal(lineOf(summary(root), 'current:'), CURRENT)
})

test('worktree item without plan: the line is unchanged', () => {
  const root = base()
  worktree(join(root, '.worktrees'), 'S1-x', 'S1', { plan: null })
  assert.equal(lineOf(summary(root), 'current:'), CURRENT)
})

test('a History block with no readable line: the line is unchanged', () => {
  const root = base()
  worktree(join(root, '.worktrees'), 'S1-x', 'S1', { ledger: '## History\n- nothing dated\nloose text\n' })
  assert.equal(lineOf(summary(root), 'current:'), CURRENT)
})

test('a prefix id never picks another step\'s worktree (S1 vs S10-*)', () => {
  const root = base()
  // An S10-y directory holding an item with id S1 and a readable ledger: only the
  // directory-name rule keeps it out.
  worktree(join(root, '.worktrees'), 'S10-y', 'S1')
  assert.equal(lineOf(summary(root), 'current:'), CURRENT)
})

test('the item file must carry the step id', () => {
  const root = base()
  const wts = join(root, '.worktrees')
  put(wts, 'S1-x/.claude/backlog/items/S1-x.md', step('S9', 1, 'in-progress', 'plan: docs/superpowers/plans/2026-01-01-x.md\n'))
  put(wts, 'S1-x/.superpowers/sdd/2026-01-01-x/progress.md', HISTORY)
  assert.equal(lineOf(summary(root), 'current:'), CURRENT)
})

test('a later directory yields the line when an earlier one has none', () => {
  const root = base()
  const wts = join(root, '.worktrees')
  worktree(wts, 'S1-a', 'S1', { ledger: null })
  worktree(wts, 'S1-b', 'S1')
  assert.equal(lineOf(summary(root), 'current:'), `${CURRENT} · last: ${LAST}`)
})

test('the next line ends with its own step\'s History line', () => {
  const root = base()
  worktree(join(root, '.worktrees'), 'S2-y', 'S2', { ledger: '## History\n- 2026-02-01 09:30 plan rev 2: S2 moved\n' })
  const lines = summary(root)
  assert.equal(lineOf(lines, 'current:'), CURRENT)
  assert.equal(lineOf(lines, 'next:'), `${NEXT} · last: 2026-02-01 09:30 plan rev 2: S2 moved`)
})

test('a worktree root reads .worktrees under the main checkout', () => {
  const b = tmp()
  const wt = join(b, 'wt')
  item(wt, 'S1', step('S1', 1, 'in-progress'))
  item(wt, 'S2', step('S2', 2, 'planned'))
  put(wt, '.git', `gitdir: ${join(b, 'main', '.git', 'worktrees', 'w')}\n`)
  put(b, 'main/.git/worktrees/w/commondir', '../..\n')
  worktree(join(b, 'main', '.worktrees'), 'S1-x', 'S1')
  // A decoy under the worktree root itself is not read.
  worktree(join(wt, '.worktrees'), 'S1-x', 'S1', { ledger: '## History\n- 2026-09-09 decoy\n' })
  assert.equal(lineOf(summary(wt), 'current:'), `${CURRENT} · last: ${LAST}`)
})

test('a long History line is cut to 100 characters', () => {
  const root = base()
  worktree(join(root, '.worktrees'), 'S1-x', 'S1', { ledger: `## History\n- 2026-01-02 ${'x'.repeat(200)}\n` })
  const line = lineOf(summary(root), 'current:')
  assert.equal(line, `${CURRENT} · last: ${('2026-01-02 ' + 'x'.repeat(200)).slice(0, 99)}…`)
})
