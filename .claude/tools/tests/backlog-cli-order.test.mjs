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
const tmp = () => mkdtempSync(join(tmpdir(), 'backlog-cli-order-'))
const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}
const step = (id, order, status, extra = '') =>
  `---\nid: ${id}\ntitle: "step ${id}"\nkind: step\nstatus: ${status}\norder: ${order}\n${extra}---\n## Evidence\n\n## Decisions\n`
const item = (root, id, text) => put(root, `.claude/backlog/items/${id}.md`, text)

const siblings = () => {
  const root = tmp()
  item(root, 'S20', step('S20', 95, 'planned'))
  item(root, 'S21', step('S21', 2, 'planned', 'parent: S20\n'))
  item(root, 'S22', step('S22', 2, 'planned', 'parent: S20\n'))
  run(root)
  return root
}

test('--check exits 1 on two siblings with the same order', () => {
  const r = run(siblings(), '--check')
  assert.equal(r.code, 1)
  assert.match(r.out, /^- ✗ S21: duplicate-order — S21 and S22 share order 2 under S20 \(key 95\.2\)$/m)
})

test('--summary counts the duplicate as one error and exits 0', () => {
  const r = run(siblings(), '--summary')
  assert.equal(r.code, 0)
  assert.match(r.out, /^errors: 1 — run/m)
  assert.match(r.out, /duplicate-order/)
})

test('--check is clean when siblings have distinct orders', () => {
  const root = tmp()
  item(root, 'S20', step('S20', 95, 'planned'))
  item(root, 'S21', step('S21', 1, 'planned', 'parent: S20\n'))
  item(root, 'S22', step('S22', 2, 'planned', 'parent: S20\n'))
  run(root)
  const r = run(root, '--check')
  assert.equal(r.code, 0, r.out)
  assert.match(r.out, /no contradictions/)
})
