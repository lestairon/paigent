import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { defaultTranscripts, render } from '../step-measures.mjs'

const cli = fileURLToPath(new URL('../step-measures.mjs', import.meta.url))
const T = fileURLToPath(new URL('./fixtures/transcripts', import.meta.url))
const L = fileURLToPath(new URL('./fixtures/step-ledger', import.meta.url))
const base = ['--from', '2026-11-20', '--to', '2026-11-20', '--transcripts', T, '--ledger', L]

function run(...a) {
  const r = spawnSync(process.execPath, [cli, ...a], { encoding: 'utf8' })
  assert.ok(!(r.stdout + r.stderr).includes('CANARY-7f3a'))
  return r
}

test('match selects only the named worktree; the S990 planner is not selected', () => {
  const r = run(...base, '--match', '.worktrees/S99-demo')
  assert.equal(r.status, 0)
  const lines = r.stdout.split('\n')
  assert.equal(lines[0], '## Measures')
  assert.match(r.stdout, /^- implementer: /m)
  assert.match(r.stdout, /^- reviewer: /m)
  assert.doesNotMatch(r.stdout, /planner/)
  assert.match(r.stdout, /transcripts: 2/)
  assert.equal(lines.filter(Boolean).at(-1), '- not recorded yet: summary errors and summary cost (P4), read-ahead time and waste (P8), lanes (P6), untraced rules and rulings (P9)')
})

test('json parses; evidence is one line', () => {
  assert.ok(JSON.parse(run(...base, '--match', '.worktrees/S99-demo', '--json').stdout))
  const e = run(...base, '--match', '.worktrees/S99-demo', '--evidence')
  assert.equal(e.stdout.trim().split('\n').length, 1)
  assert.match(e.stdout, /^measures: 2 agents, /)
})

test('a prefix of the name matches neither S99-demo nor S990-other', () => {
  const r = run(...base, '--match', '.worktrees/S99')
  assert.equal(r.status, 1)
  assert.match(r.stdout, /not recorded: no transcripts matched/)
})

test('all lists every agent type, planner included, in text and evidence', () => {
  const r = run(...base, '--all')
  assert.equal(r.status, 0)
  assert.match(r.stdout, /^- planner: 1 agents, /m)
  assert.match(r.stdout, /^- implementer: /m)
  assert.match(r.stdout, /^- reviewer: /m)
  assert.match(run(...base, '--all', '--evidence').stdout, /^measures: 3 agents, /)
})

test('all selects the three files; all with match is a usage error', () => {
  assert.match(run(...base, '--all').stdout, /transcripts: 3/)
  assert.equal(run(...base, '--all', '--match', 'x').status, 2)
})

test('usage errors exit 2', () => {
  assert.equal(run('--to', '2026-11-20', '--transcripts', T, '--ledger', L, '--all').status, 2)
  assert.equal(run(...base, '--all', '--bogus').status, 2)
  assert.equal(run('--from', 'nope', '--transcripts', T, '--ledger', L, '--all').status, 2)
  assert.equal(run(...base.slice(0, 2), '--transcripts', T, '--ledger', '/nonexistent-dir', '--all').status, 2)
})

test('a window outside every timestamp exits 1', () => {
  const r = run('--from', '2026-12-01', '--to', '2026-12-02', '--transcripts', T, '--ledger', L, '--all')
  assert.equal(r.status, 1)
})

test('default transcript root maps worktree and main to the same slug', () => {
  assert.equal(defaultTranscripts('/a/b/.worktrees/S1-x', '/h'), '/h/.claude/projects/-a-b')
  assert.equal(defaultTranscripts('/a/b', '/h'), '/h/.claude/projects/-a-b')
})

test('render of an empty roll-up still ends with the fixed line', () => {
  const out = render({ byType: {}, zeroByVersion: {} }, {}, { from: 0, to: 1 }, 'text')
  assert.match(out, /- attempts: not recorded\n- findings: not recorded/)
})
