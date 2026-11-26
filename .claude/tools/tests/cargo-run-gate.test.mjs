import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HOOK = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'hooks', 'cargo-run-gate.sh')

function repo() {
  const tmp = realpathSync(mkdtempSync(join(tmpdir(), 'cargo-run-gate-')))
  const g = spawnSync('git', ['init', '-q'], { cwd: tmp, encoding: 'utf8' })
  assert.equal(g.status, 0, g.stderr)
  return tmp
}

function marker(tmp, text) {
  mkdirSync(join(tmp, '.claude', '.cache'), { recursive: true })
  writeFileSync(join(tmp, '.claude', '.cache', 'run.json'), text)
}

function deadPid() {
  const r = spawnSync('true')
  assert.ok(Number.isInteger(r.pid) && r.pid > 1)
  return r.pid
}

function run(input, env) {
  const r = spawnSync('bash', [HOOK], { input, encoding: 'utf8', env })
  assert.equal(r.status, 0, r.stderr)
  return r.stdout
}

function hook(tmp, command, cwd) {
  return run(JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd }), { ...process.env, CLAUDE_PROJECT_DIR: tmp })
}

function decision(out) {
  const h = JSON.parse(out).hookSpecificOutput
  assert.equal(h.hookEventName, 'PreToolUse')
  assert.ok(h.permissionDecisionReason.startsWith("No cargo in a live run's worktree: "), h.permissionDecisionReason)
  return h
}

const live = (tmp) => JSON.stringify({ name: 'n', db: 'd', max_usd: 1, pid: process.pid, worktree: join(tmp, 'run') })

test('live marker, cd into the run worktree then cargo: deny naming it', () => {
  const tmp = repo()
  try {
    marker(tmp, live(tmp))
    const h = decision(hook(tmp, `cd ${join(tmp, 'run')} && cargo test`, tmp))
    assert.equal(h.permissionDecision, 'deny')
    assert.ok(h.permissionDecisionReason.includes(join(tmp, 'run')), h.permissionDecisionReason)
  } finally { rmSync(tmp, { recursive: true, force: true }) }
})

test('live marker, cargo with cwd below the run worktree: deny', () => {
  const tmp = repo()
  try {
    marker(tmp, live(tmp))
    assert.equal(decision(hook(tmp, 'cargo test', join(tmp, 'run', 'crates'))).permissionDecision, 'deny')
  } finally { rmSync(tmp, { recursive: true, force: true }) }
})

test('live marker, cargo in another directory: allowed', () => {
  const tmp = repo()
  try {
    marker(tmp, live(tmp))
    assert.equal(hook(tmp, 'cargo test', join(tmp, 'other')), '')
  } finally { rmSync(tmp, { recursive: true, force: true }) }
})

test('no marker file: allowed', () => {
  const tmp = repo()
  try {
    assert.equal(hook(tmp, `cd ${join(tmp, 'run')} && cargo test`, tmp), '')
  } finally { rmSync(tmp, { recursive: true, force: true }) }
})

test('marker that is not JSON: ask', () => {
  const tmp = repo()
  try {
    marker(tmp, 'not json')
    assert.equal(decision(hook(tmp, 'cargo test', tmp)).permissionDecision, 'ask')
  } finally { rmSync(tmp, { recursive: true, force: true }) }
})

test('marker with a dead pid: ask, saying the pid is not running', () => {
  const tmp = repo()
  try {
    const pid = deadPid()
    marker(tmp, JSON.stringify({ pid, worktree: join(tmp, 'run') }))
    const h = decision(hook(tmp, `cd ${join(tmp, 'run')} && cargo test`, tmp))
    assert.equal(h.permissionDecision, 'ask')
    assert.ok(h.permissionDecisionReason.includes('not running'), h.permissionDecisionReason)
    assert.ok(h.permissionDecisionReason.includes(String(pid)), h.permissionDecisionReason)
  } finally { rmSync(tmp, { recursive: true, force: true }) }
})

test('no cargo in the command, bad marker: no output', () => {
  const tmp = repo()
  try {
    marker(tmp, 'not json')
    assert.equal(hook(tmp, 'ls -la && git status', tmp), '')
  } finally { rmSync(tmp, { recursive: true, force: true }) }
})

test('stdin not JSON: nothing, unless it mentions cargo, then ask', () => {
  const tmp = repo()
  try {
    const env = { ...process.env, CLAUDE_PROJECT_DIR: tmp }
    assert.equal(run('not json', env), '')
    assert.equal(decision(run('not json cargo', env)).permissionDecision, 'ask')
  } finally { rmSync(tmp, { recursive: true, force: true }) }
})

test('CLAUDE_PROJECT_DIR unset and cwd outside git: ask for cargo, nothing without', () => {
  const tmp = realpathSync(mkdtempSync(join(tmpdir(), 'cargo-run-gate-nogit-')))
  try {
    const top = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: tmp, encoding: 'utf8' })
    assert.notEqual(top.status, 0, 'temp dir must be outside any git checkout')
    const env = { ...process.env }
    delete env.CLAUDE_PROJECT_DIR
    const input = (command) => JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd: tmp })
    assert.equal(decision(run(input('cargo test'), env)).permissionDecision, 'ask')
    assert.equal(run(input('ls'), env), '')
  } finally { rmSync(tmp, { recursive: true, force: true }) }
})
