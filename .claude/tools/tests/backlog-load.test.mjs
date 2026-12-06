import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadItems } from '../../core/lib/backlog-load.mjs'

const CLI = join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-check.mjs')
const run = (root, ...args) => {
  const r = spawnSync(process.execPath, [CLI, '--root', root, ...args], { encoding: 'utf8' })
  return { code: r.status, out: r.stdout, err: r.stderr }
}
const tmp = () => mkdtempSync(join(tmpdir(), 'backlog-load-'))
const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}
const step = (id, order, status, extra = '') =>
  `---\nid: ${id}\ntitle: "step ${id}"\nkind: step\nstatus: ${status}\norder: ${order}\n${extra}---\n## Evidence\n\n## Decisions\n`
const criterion = (id, order, status) =>
  `---\nid: ${id}\ntitle: "criterion ${id}"\nkind: criterion\nstatus: ${status}\norder: ${order}\n---\n## Evidence\n\n## Decisions\n`

const ITEMS = '.claude/backlog/items'
const validFixture = () => {
  const root = tmp()
  put(root, `${ITEMS}/S2-b.md`, step('S2', 20, 'planned'))
  put(root, `${ITEMS}/S1-a.md`, step('S1', 10, 'built'))
  put(root, `${ITEMS}/K1.md`, criterion('K1', 1, 'open'))
  return root
}

test('loads the .md files under items, sorted by file name, broken ones included', () => {
  const root = validFixture()
  put(root, `${ITEMS}/notes.txt`, 'not an item\n')
  put(root, `${ITEMS}/broken.md`, '---\nid: X\n')
  const items = loadItems(root)
  assert.deepEqual(
    items.map((it) => it.file),
    ['K1.md', 'S1-a.md', 'S2-b.md', 'broken.md'].map((f) => `${ITEMS}/${f}`),
  )
  assert.deepEqual(items.slice(0, 3).map((it) => it.errors), [[], [], []])
  assert.ok(items[3].errors.length > 0)
})

test('a root without an items directory loads nothing', () => {
  assert.deepEqual(loadItems(tmp()), [])
})

test('backlog-check counts the same items loadItems loads', () => {
  const root = validFixture()
  const w = run(root)
  assert.equal(w.code, 0, w.out + w.err)
  const r = run(root, '--check')
  assert.equal(r.code, 0, r.out + r.err)
  const m = /^backlog: (\d+) items, no contradictions$/m.exec(r.out)
  assert.ok(m, r.out)
  assert.equal(Number(m[1]), loadItems(root).length)
  assert.equal(loadItems(root).length, 3)
})
