import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const CLI = join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-check.mjs')
const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}
const step = (id, order, status, extra = '') =>
  `---\nid: ${id}\ntitle: "step ${id}"\nkind: step\nstatus: ${status}\norder: ${order}\n${extra}---\n## Evidence\n\n## Decisions\n`
const HISTORY = '# Progress\n\n## History\n- 2026-01-03 configured line\n'
const CURRENT = 'current: F1 step F1 [in-progress]'

// A main checkout with F1 in progress and a worktree .worktrees/F1-x whose item names a plan.
const setup = (paths, ledgerRel) => {
  const root = mkdtempSync(join(tmpdir(), 'history-paths-'))
  put(root, '.claude/backlog/items/F1.md', step('F1', 1, 'in-progress'))
  const wt = join(root, '.worktrees', 'F1-x')
  put(wt, '.claude/backlog/items/F1-x.md', step('F1', 1, 'in-progress', 'plan: docs/superpowers/plans/2026-01-01-x.md\n'))
  if (paths !== null) put(wt, '.claude/paths.json', paths)
  put(wt, ledgerRel + '/2026-01-01-x/progress.md', HISTORY)
  return root
}
const current = (root) => {
  const r = spawnSync(process.execPath, [CLI, '--root', root, '--summary'], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  return r.stdout.split('\n').find((l) => l.startsWith('current:'))
}

test('--summary finds history under a configured ledger', () => {
  const root = setup('{ "ledger": "ledgers" }', 'ledgers')
  assert.equal(current(root), `${CURRENT} · last: 2026-01-03 configured line`)
})

test('a configured ledger hides the default one', () => {
  const root = setup('{ "ledger": "ledgers" }', '.superpowers/sdd')
  assert.equal(current(root), CURRENT)
})

test('a config error falls back to the default ledger', () => {
  const root = setup('{ "ledger": "../out" }', '.superpowers/sdd')
  assert.equal(current(root), `${CURRENT} · last: 2026-01-03 configured line`)
})
