import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HOOK = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'hooks', 'session-digest.sh')

test('in this repo the hook prints the digest, at most 8 lines, and exits 0', () => {
  const r = spawnSync('bash', [HOOK], { encoding: 'utf8' })
  assert.equal(r.status, 0)
  const lines = r.stdout.trim().split('\n')
  assert.match(lines[0], /^backlog: /)
  assert.ok(lines.length <= 8, `${lines.length} lines`)
})

test('in this repo the digest plus preflight output stays within 11 lines and exits 0', () => {
  const r = spawnSync('bash', [HOOK], { encoding: 'utf8' })
  assert.equal(r.status, 0)
  assert.ok(r.stdout.trim().split('\n').length <= 11, r.stdout)
})

test('a stale reference shows up after the digest, at most 3 lines of it', () => {
  const root = mkdtempSync(join(tmpdir(), 'digest-pf-'))
  mkdirSync(join(root, '.claude', 'hooks'), { recursive: true })
  mkdirSync(join(root, '.claude', 'tools'), { recursive: true })
  mkdirSync(join(root, 'docs'))
  const tools = join(dirname(HOOK), '..', 'tools')
  copyFileSync(HOOK, join(root, '.claude', 'hooks', 'session-digest.sh'))
  cpSync(tools, join(root, '.claude', 'tools'), { recursive: true })
  cpSync(join(dirname(HOOK), '..', 'core'), join(root, '.claude', 'core'), { recursive: true })
  writeFileSync(join(root, 'CLAUDE.md'), ['a', 'b', 'c', 'd', 'e'].map((n) => `\`docs/${n}.md\``).join('\n'))
  const r = spawnSync('bash', [join(root, '.claude', 'hooks', 'session-digest.sh')], { encoding: 'utf8' })
  assert.equal(r.status, 0)
  const lines = r.stdout.trim().split('\n')
  assert.equal(lines.filter((l) => l.startsWith('- ✗ ')).length, 3)
})

test('copied alone into an empty directory the hook prints nothing and exits 0', () => {
  const dir = join(mkdtempSync(join(tmpdir(), 'digest-')), '.claude', 'hooks')
  mkdirSync(dir, { recursive: true })
  const lone = join(dir, 'session-digest.sh')
  copyFileSync(HOOK, lone)
  const r = spawnSync('bash', [lone], { encoding: 'utf8' })
  assert.equal(r.status, 0)
  assert.equal(r.stdout, '')
})

test('the hook exits 0 and prints nothing when node is not on PATH', () => {
  const r = spawnSync('/bin/bash', [HOOK], { encoding: 'utf8', env: { PATH: '/nonexistent' } })
  assert.equal(r.status, 0)
  assert.equal(r.stdout, '')
})
