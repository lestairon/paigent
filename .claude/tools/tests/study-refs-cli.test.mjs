import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const CLI = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'scripts', 'study-refs.mjs')
const NO_LEAVE = join(mkdtempSync(join(tmpdir(), 'study-refs-leave-')), 'leave.json')
writeFileSync(NO_LEAVE, '[]\n')
const run = (root, ...args) => {
  const leave = args.includes('--leave') ? [] : ['--leave', NO_LEAVE]
  const r = spawnSync(process.execPath, [CLI, '--root', root, ...leave, ...args], { encoding: 'utf8' })
  return { code: r.status, out: r.stdout + r.stderr }
}
const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}
const item = (id) => `---\nid: ${id}\ntitle: "x"\nkind: step\nstatus: built\norder: 1\n---\n## Evidence\n\n## Decisions\n`
const MD = 'docs/studies/2026-01-01-x/study.md'
const CSV = 'docs/studies/2026-01-01-x/data.csv'
const MD_TEXT = '# S13 notes\n\nSee S13 and `/step S13`.\n'
const CSV_TEXT = 'id,v\nS13,1\n'

// parent/{agent-pipeline,agent-world?}; returns the agent-pipeline root.
function tree({ sibling = ['S13'], extra = '' } = {}) {
  const parent = mkdtempSync(join(tmpdir(), 'study-refs-cli-'))
  const root = join(parent, 'agent-pipeline')
  put(root, MD, MD_TEXT + extra)
  put(root, CSV, CSV_TEXT)
  if (sibling) for (const id of sibling) put(parent, `agent-world/.claude/backlog/items/${id}-x.md`, item(id))
  return root
}

test('dry-run lists every change and writes nothing', () => {
  const root = tree()
  const r = run(root)
  assert.equal(r.code, 0, r.out)
  assert.match(r.out, /^docs\/studies\/2026-01-01-x\/study\.md:1$/m)
  assert.match(r.out, /^\+ # agent-world:S13 notes$/m)
  assert.match(r.out, /^\+ See agent-world:S13 and `\/step S13`\.$/m)
  assert.match(r.out, /^total: 2 changed lines/m)
  assert.equal(readFileSync(join(root, MD), 'utf8'), MD_TEXT)
  assert.equal(readFileSync(join(root, CSV), 'utf8'), CSV_TEXT)
})

test('--apply writes the md only, and a second --apply changes nothing', () => {
  const root = tree()
  const a = run(root, '--apply')
  assert.equal(a.code, 0, a.out)
  assert.equal(readFileSync(join(root, MD), 'utf8'), '# agent-world:S13 notes\n\nSee agent-world:S13 and `/step S13`.\n')
  assert.equal(readFileSync(join(root, CSV), 'utf8'), CSV_TEXT)
  const b = run(root, '--apply')
  assert.equal(b.code, 0, b.out)
  assert.match(b.out, /^total: 0 changed lines/m)
  assert.doesNotMatch(b.out, /^\+ /m)
})

test('--scan exits 1 before apply and 0 after, with the sibling present', () => {
  const root = tree()
  const before = run(root, '--scan')
  assert.equal(before.code, 1, before.out)
  assert.match(before.out, /^docs\/studies\/2026-01-01-x\/study\.md:3 S13 reference$/m)
  run(root, '--apply')
  const after = run(root, '--scan')
  assert.equal(after.code, 0, after.out)
  assert.doesNotMatch(after.out, / reference$/m)
  assert.match(after.out, /^checked: 1 ids against agent-world$/m)
  assert.match(after.out, /^docs\/studies\/2026-01-01-x\/data\.csv:2 S13 not-prose$/m)
  const counts = [...after.out.matchAll(/^class \S+: (\d+)$/gm)].reduce((s, m) => s + Number(m[1]), 0)
  assert.equal(counts, Number(/^total: (\d+) tokens$/m.exec(after.out)[1]))
  assert.equal(counts, 4)
})

test('--scan with the sibling absent warns unchecked and exits 0', () => {
  const root = tree({ sibling: null })
  run(root, '--apply')
  const r = run(root, '--scan')
  assert.equal(r.code, 0, r.out)
  assert.match(r.out, /^unchecked: agent-world is not checked out$/m)
  assert.doesNotMatch(r.out, /^checked:/m)
})

test('--scan fails when the sibling lacks a prefixed id', () => {
  const root = tree({ extra: 'Also S14.\n' })
  run(root, '--apply')
  const r = run(root, '--scan')
  assert.equal(r.code, 1, r.out)
  assert.match(r.out, /^checked: 2 ids against agent-world$/m)
  assert.match(r.out, /^unknown: agent-world:S14$/m)
  assert.doesNotMatch(r.out, /unknown: agent-world:S13/)
})

test('from a worktree the sibling resolves beside the main checkout', () => {
  const root = tree({ sibling: ['S13'] })
  const wt = join(root, '.worktrees', 'x')
  put(root, '.git/worktrees/x/commondir', '../..\n')
  put(wt, '.git', 'gitdir: ' + join(root, '.git', 'worktrees', 'x') + '\n')
  put(wt, MD, MD_TEXT)
  const a = run(wt, '--apply')
  assert.equal(a.code, 0, a.out)
  const r = run(wt, '--scan')
  assert.equal(r.code, 0, r.out)
  assert.match(r.out, /^checked: 1 ids against agent-world$/m)
})

test('--scan: a leave entry takes its token as listed; one matching no token fails', () => {
  const root = tree()
  run(root, '--apply')
  put(root, MD, readFileSync(join(root, MD), 'utf8') + 'Session S1 ended.\n')
  const lf = join(root, 'leave.json')
  writeFileSync(lf, JSON.stringify([{ file: MD, line: 4, token: 'S1', reason: 'session label' }]))
  const ok = run(root, '--scan', '--leave', lf)
  assert.equal(ok.code, 0, ok.out)
  assert.match(ok.out, /^docs\/studies\/2026-01-01-x\/study\.md:4 S1 listed$/m)
  writeFileSync(lf, JSON.stringify([{ file: MD, line: 3, token: 'S1', reason: 'stale key' }]))
  const dead = run(root, '--scan', '--leave', lf)
  assert.equal(dead.code, 1, dead.out)
  assert.match(dead.out, /^dead leave entry: docs\/studies\/2026-01-01-x\/study\.md:3 S1$/m)
})

test('a binary file is skipped and counted', () => {
  const root = tree()
  put(root, 'docs/studies/2026-01-01-x/img.bin', Buffer.from([83, 49, 51, 0, 1]))
  const r = run(root)
  assert.match(r.out, /^binary skipped: 1$/m)
})
