// backlog-check on ## Deferred records (S25).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const CLI = join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-check.mjs')

const run = (root, ...args) => {
  const r = spawnSync(process.execPath, [CLI, '--root', root, ...args], { encoding: 'utf8' })
  return { code: r.status, out: r.stdout, err: r.stderr }
}
const tmp = () => mkdtempSync(join(tmpdir(), 'backlog-cli-deferred-'))
const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}
const FROM = '.superpowers/sdd/x/progress.md'
const withRecord = (fields) =>
  `---\nid: S18\ntitle: "step S18"\nkind: step\nstatus: built\norder: 1\n---\n## Evidence\n\n## Decisions\n\n## Deferred\n- S18-D1 — a finding\n${fields.join('\n')}\n`
const GOOD = [`  - from: \`${FROM}\``, '  - touches: `.claude/tools/lib/`', '  - state: 2026-11-25 — open']
const BAD = [`  - from: \`${FROM}\``, '  - touches: `.claude/tools/lib/`', '  - state: someday']

const rootWith = (fields) => {
  const root = tmp()
  put(root, '.claude/backlog/items/S18.md', withRecord(fields))
  put(root, FROM, '# progress\n')
  run(root)
  return root
}

test('--check is clean with a valid record whose from file exists', () => {
  const r = run(rootWith(GOOD), '--check')
  assert.equal(r.code, 0, r.out)
  assert.match(r.out, /no contradictions/)
})

test('a malformed record is an error and the item stays in the index', () => {
  const root = rootWith(BAD)
  const r = run(root, '--check')
  assert.equal(r.code, 1, r.out)
  assert.match(r.out, /^- ✗ S18: deferred-format — /m)
  assert.match(readFileSync(join(root, '.claude', 'backlog.md'), 'utf8'), /S18/)
})

test('--summary counts the malformed record and still names the current step', () => {
  const r = run(rootWith(BAD), '--summary')
  assert.equal(r.code, 0)
  assert.match(r.out, /errors: 1/)
  assert.match(r.out, /^current:/m)
  assert.doesNotMatch(r.out, /unreadable/)
})
