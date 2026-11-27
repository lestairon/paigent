import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, cpSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defaultTranscripts, render, firstTurn } from '../step-measures.mjs'

const cli = fileURLToPath(new URL('../step-measures.mjs', import.meta.url))
const T = fileURLToPath(new URL('./fixtures/transcripts', import.meta.url))
const L = fileURLToPath(new URL('./fixtures/step-ledger', import.meta.url))
const R = fileURLToPath(new URL('./fixtures/reads/reads.jsonl', import.meta.url))
const NOT_YET = "- not measured here: read-ahead time to first commit and waste (prep fates are on the attempts line); lanes (the umbrella's lanes marks line); untraced rules (validate-plan trace-untraced) and rulings (the item's Decisions)"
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
  assert.equal(lines.filter(Boolean).at(-1), NOT_YET)
  assert.match(r.stdout, /^- orchestrator: 1 sessions, 2 turns, 1 wait-only /m)
  assert.match(r.stdout, /^- summaries: \d+ errors \(safe \d+\); /m)
  assert.match(r.stdout, /^- history: \d+ task fix rounds, \d+ branch fix waves, \d+ reports lost$/m)
})

test('json parses; evidence is one line', () => {
  assert.ok(JSON.parse(run(...base, '--match', '.worktrees/S99-demo', '--json').stdout))
  const e = run(...base, '--match', '.worktrees/S99-demo', '--evidence')
  assert.equal(e.stdout.trim().split('\n').length, 1)
  assert.match(e.stdout, /^measures: 2 agents, /)
  assert.match(e.stdout, /^measures: 2 agents, actions\/turn implementer [\d.]+, reviewer [\d.]+, /)
  assert.ok(e.stdout.includes('orchestrator 1 wait-only of 2 turns'))
  const j = JSON.parse(run(...base, '--match', '.worktrees/S99-demo', '--json').stdout)
  assert.equal(typeof j.orchestrator, 'object')
  assert.notEqual(j.orchestrator, null)
  assert.equal(j.orchestrator.turns, 2)
})

test('all counts the turn before the step', () => {
  assert.match(run(...base, '--all').stdout, /^- orchestrator: 1 sessions, 3 turns, 1 wait-only /m)
})

test('a transcripts root with no session file says the orchestrator is not recorded', () => {
  const dir = mkdtempSync(join(tmpdir(), 'step-measures-'))
  try {
    cpSync(join(T, 'sess-a'), join(dir, 'sess-a'), { recursive: true })
    const r = run('--from', '2026-11-20', '--to', '2026-11-20', '--transcripts', dir, '--ledger', L, '--match', '.worktrees/S99-demo')
    assert.equal(r.status, 0)
    assert.match(r.stdout, /^- orchestrator: not recorded \(no session transcript\)$/m)
    assert.match(run('--from', '2026-11-20', '--to', '2026-11-20', '--transcripts', dir, '--ledger', L, '--match', '.worktrees/S99-demo', '--evidence').stdout, /, orchestrator n\/a$/m)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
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

test('reads: the read log line sits before the fixed last line', () => {
  const r = run(...base, '--all', '--reads', R)
  assert.equal(r.status, 0)
  assert.match(r.stdout, /^- reads: \d+ reads \(/m)
  assert.ok(r.stdout.includes('- reads: 6 reads (3.8k tok); by type: implementer 2 (1.5k tok), reviewer 2 (0.2k tok), main 2 (2.1k tok); tool code 2 (1.5k tok); graph snippets 1 (0.1k tok); partial 1\n'))
  const lines = r.stdout.split('\n').filter(Boolean)
  assert.equal(lines.at(-1), NOT_YET)
  assert.match(lines.at(-2), /^- reads: /)
  assert.ok(!r.stdout.includes('CANARY-7f3a'))
})

test('summaries line labels the ledger token figure as final context, not usage', () => {
  const r = run(...base, '--all', '--reads', R)
  assert.equal(r.status, 0)
  const line = r.stdout.split('\n').find((l) => l.startsWith('- summaries:'))
  assert.ok(line, r.stdout)
  assert.ok(line.includes('ledger tokens, final context not usage'), line)
  assert.ok(!line.includes(' step tokens'), line)
})

test('the last line names no plan part number and no "not recorded yet"', () => {
  const r = run(...base, '--all', '--reads', R)
  assert.equal(r.status, 0)
  const last = r.stdout.split('\n').filter(Boolean).at(-1)
  for (const bad of ['P6', 'P8', 'P9', 'not recorded yet']) assert.ok(!last.includes(bad), last)
})

test('reads: with --match only the kept sessions count', () => {
  const r = run(...base, '--match', '.worktrees/S99-demo', '--reads', R)
  assert.equal(r.status, 0)
  assert.match(r.stdout, /^- reads: not recorded \(no read log rows in the window\)$/m)
})

test('reads: a missing read log says not recorded and exits 0', () => {
  const r = run(...base, '--all', '--reads', '/nonexistent/reads.jsonl')
  assert.equal(r.status, 0)
  assert.match(r.stdout, /^- reads: not recorded \(no read log rows in the window\)$/m)
  assert.equal(r.stdout.split('\n').filter(Boolean).at(-1), NOT_YET)
})

test('reads: json has a reads key, object or null', () => {
  const j = JSON.parse(run(...base, '--all', '--reads', R, '--json').stdout)
  assert.equal(typeof j.reads, 'object')
  assert.equal(j.reads.reads, 6)
  const n = JSON.parse(run(...base, '--all', '--reads', '/nonexistent/reads.jsonl', '--json').stdout)
  assert.ok('reads' in n)
  assert.equal(n.reads, null)
})

test('reads: evidence line is unchanged by --reads', () => {
  assert.equal(run(...base, '--all', '--reads', R, '--evidence').stdout, run(...base, '--all', '--reads', '/nonexistent/reads.jsonl', '--evidence').stdout)
})

test('reads: --reads with no value exits 2', () => {
  assert.equal(run(...base, '--all', '--reads').status, 2)
})

test('firstTurn handles 200,000 turn times without throwing', () => {
  const t0 = Date.parse('2026-11-20T00:00:00.000Z')
  const lines = []
  for (let i = 0; i < 200000; i++) {
    lines.push(JSON.stringify({ type: 'assistant', uuid: 'u' + i, timestamp: new Date(t0 + 200000 - i).toISOString(), message: { id: 'm' + i, role: 'assistant', content: [{ type: 'text', text: 'x' }] } }))
  }
  assert.equal(firstTurn(lines.join('\n'), t0, t0 + 10 ** 9), t0 + 1)
})
