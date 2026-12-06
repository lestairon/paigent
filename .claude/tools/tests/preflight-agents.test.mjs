import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { shippedAgents } from '../lib/preflight-agents.mjs'

const CLI = join(dirname(fileURLToPath(import.meta.url)), '..', 'preflight.mjs')
const A = '.claude/agents/a.md'
const B = '.claude/agents/b.md'
const MINE = '.claude/agents/mine.md'

test('lock: checks only the agents it names', () => {
  assert.deepEqual(shippedAgents({ lock: { files: [A, '.claude/tools/x.mjs'] }, manifest: null, agentFiles: [A, MINE] }), { check: [A], missing: [] })
})
test('lock: a named agent absent on disk is missing', () => {
  assert.deepEqual(shippedAgents({ lock: { files: [A, B] }, manifest: null, agentFiles: [A] }), { check: [A], missing: [B] })
})
test('lock wins over manifest', () => {
  assert.deepEqual(shippedAgents({ lock: { files: [A] }, manifest: { include: ['agents/'] }, agentFiles: [A, MINE] }).check, [A])
})
test('manifest prefix agents/ checks every present agent', () => {
  assert.deepEqual(shippedAgents({ lock: null, manifest: { include: ['agents/'] }, agentFiles: [A, MINE] }), { check: [A, MINE], missing: [] })
})
test('manifest exact entry checks only it, missing when absent', () => {
  assert.deepEqual(shippedAgents({ lock: null, manifest: { include: ['agents/a.md'] }, agentFiles: [A, MINE] }), { check: [A], missing: [] })
  assert.deepEqual(shippedAgents({ lock: null, manifest: { include: ['agents/a.md'] }, agentFiles: [MINE] }), { check: [], missing: [A] })
})
test('manifest exclude is honoured', () => {
  assert.deepEqual(shippedAgents({ lock: null, manifest: { include: ['agents/', 'agents/b.md'], exclude: ['agents/mine.md', 'agents/b.md'] }, agentFiles: [A, MINE] }), { check: [A], missing: [] })
})
test('neither lock nor manifest: every agent', () => {
  assert.deepEqual(shippedAgents({ lock: null, manifest: null, agentFiles: [A, MINE] }), { check: [A, MINE], missing: [] })
})

const GOOD = '---\nname: a\ndescription: d\ntools: Read\n---\noutput-contract: report\n'
function root(files) {
  const r = mkdtempSync(join(tmpdir(), 'pf-agents-'))
  for (const [rel, text] of Object.entries(files)) {
    mkdirSync(dirname(join(r, rel)), { recursive: true })
    writeFileSync(join(r, rel), text)
  }
  return r
}
const run = (r) => spawnSync(process.execPath, [CLI, '--root', r], { encoding: 'utf8' })

test('cli: a project agent without frontmatter is not checked when the lock names only a valid agent', () => {
  const r = run(root({ [A]: GOOD, [MINE]: 'no frontmatter\n', '.claude/framework.lock.json': JSON.stringify({ files: [A] }) }))
  assert.equal(r.status, 0, r.stdout)
  assert.doesNotMatch(r.stdout, /mine\.md/)
})
test('cli: a lock naming an absent agent is a missing-agent finding', () => {
  const r = run(root({ [A]: GOOD, '.claude/framework.lock.json': JSON.stringify({ files: [A, B] }) }))
  assert.equal(r.status, 1)
  assert.ok(r.stdout.includes(`- ✗ ${B}: missing-agent — shipped agent \`${B}\` does not exist`), r.stdout)
})
test('cli: no lock and no manifest still checks every agent', () => {
  const r = run(root({ [A]: GOOD, [MINE]: 'no frontmatter\n' }))
  assert.equal(r.status, 1)
  assert.match(r.stdout, /mine\.md: bad-frontmatter/)
})
test('cli: an unreadable lock falls back without throwing', () => {
  const r = run(root({ [A]: GOOD, [MINE]: 'no frontmatter\n', '.claude/framework.lock.json': '{not json' }))
  assert.equal(r.status, 1)
  assert.match(r.stdout, /mine\.md: bad-frontmatter/)
  assert.equal(r.stderr, '')
})
