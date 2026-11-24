import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const CLI = join(dirname(fileURLToPath(import.meta.url)), '..', 'validate-plan.mjs')
const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
  return p
}
const run = (...args) => spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' })

const SPEC = '# Spec\n\n## 1. Why\n\n## 2. Places\n\n### 2.1 A\n\n### 2.2 B\n\n## 3. Talk\n'
const proposal = ({ item = 'S9', spec = 'docs/spec.md', cover = '- §2 — P1\n- §3 — P2\n- §1 — not work — why' } = {}) => [
  '# Demo Split Proposal', '',
  '**Backlog item:** ' + item, '**Spec:** ' + spec, '**Version:** 1', '',
  '## Why split', '', 'Too big.', '',
  '## Parts', '',
  '### P1: Places', '',
  '**Covers:** §2', '**Depends on:** none', '**Tasks (estimate):** 2', '**Responsibility:** places',
  '**Rule check:** ok', '**Becomes:** —', '**Task outline:**', '- one', '- two', '',
  '### P2: Talk', '',
  '**Covers:** §3', '**Depends on:** P1', '**Tasks (estimate):** 1', '**Responsibility:** talk',
  '**Rule check:** ok', '**Becomes:** —', '**Task outline:**', '- one', '',
  '## Coverage', '', cover, '',
  '### Context', '', 'ctx', '',
].join('\n')

function setup(text) {
  const root = mkdtempSync(join(tmpdir(), 'vsplit-'))
  put(root, '.claude/backlog/items/S9-x.md', '---\nid: S9\ntitle: "nine"\nkind: step\nstatus: planned\norder: 9\n---\n## Evidence\n\n## Decisions\n')
  put(root, 'docs/spec.md', SPEC)
  return { root, file: put(root, 'p/demo-split.md', text) }
}

test('valid proposal passes', () => {
  const { root, file } = setup(proposal())
  const r = run('--split', file, '--root', root)
  assert.equal(r.status, 0, r.stdout)
  assert.equal(r.stdout, '')
})

test('--split position is free', () => {
  const { root, file } = setup(proposal())
  assert.equal(run(file, '--split', '--root', root).status, 0)
  assert.equal(run(file, '--root', root, '--split').status, 0)
})

test('missing spec and outside spec are spec-unreadable', () => {
  for (const spec of ['docs/missing.md', '../outside.md']) {
    const { root, file } = setup(proposal({ spec }))
    const r = run('--split', file, '--root', root)
    assert.equal(r.status, 1)
    assert.match(r.stdout, /^- ✗ spec-unreadable — /m)
  }
})

test('coverage gap, unknown item', () => {
  let s = setup(proposal({ cover: '- §2 — P1\n- §1 — not work — why' }))
  let r = run('--split', s.file, '--root', s.root)
  assert.equal(r.status, 1)
  assert.match(r.stdout, /^- ✗ coverage-gap — /m)
  s = setup(proposal({ item: 'S77' }))
  r = run('--split', s.file, '--root', s.root)
  assert.equal(r.status, 1)
  assert.match(r.stdout, /backlog-item-unknown/)
})

test('usage errors exit 2', () => {
  const { root, file } = setup(proposal())
  assert.equal(run('--split', join(root, 'nope.md'), '--root', root).status, 2)
  assert.equal(run('--split', '--split', file, '--root', root).status, 2)
  assert.equal(run('--split', '--root', root).status, 2)
})

test('without --split the proposal is checked as a plan', () => {
  const { root, file } = setup(proposal())
  const r = run(file, '--root', root)
  assert.equal(r.status, 1)
  assert.match(r.stdout, /header-goal/)
})
