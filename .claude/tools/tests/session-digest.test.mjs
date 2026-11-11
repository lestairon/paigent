import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync } from 'node:fs'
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
