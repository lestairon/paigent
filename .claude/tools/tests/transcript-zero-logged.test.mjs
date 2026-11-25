// Fixture tests/fixtures/transcripts/sess-b/subagents/agent-plan1.jsonl (planner, version 2.1.200), hand counts:
//   five turns pm1..pm5, one REPL each; one virtual Read right after pm5, credited to pm5's script
//   zero-virtual scripts: edit( and file( -> helper, tools.Grep -> tool, x.slice -> none
//   zeroLogged: scripts 5, zero 4, helper 2, tool 1, none 1
// agent-impl1 (implementer, 2.1.300): scripts [inner 2, inner 0 'big.length'] -> zero 1, none 1;
//   Task 1's figures: modelTurns 3, actions 3, actionsPerTurn 1
// agent-rev1 (reviewer, 2.1.250): no scripts, so no zeroByVersion key
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseTranscript, zeroLogged, measureFile, rollUp } from '../lib/transcript-measures.mjs'

const dir = new URL('./fixtures/transcripts/', import.meta.url)
const read = (p) => readFileSync(new URL(p, dir), 'utf8')
const plan = read('sess-b/subagents/agent-plan1.jsonl')
const impl = read('sess-a/subagents/agent-impl1.jsonl')
const rev = read('sess-a/subagents/agent-rev1.jsonl')
const all = () => [
  measureFile(impl, 'implementer', {}),
  measureFile(rev, 'reviewer', {}),
  measureFile(plan, 'planner', {}),
]

test('zeroLogged classes the zero-virtual scripts, first match wins', () => {
  assert.deepEqual(zeroLogged(parseTranscript(plan)), { scripts: 5, zero: 4, helper: 2, tool: 1, none: 1 })
})

test('the helper regex needs a word boundary before file(', () => {
  const s = (code) => ({ scripts: [{ inner: 0, code, ts: 0 }] })
  assert.deepEqual(zeroLogged(s('profile(x)')), { scripts: 1, zero: 1, helper: 0, tool: 0, none: 1 })
  assert.deepEqual(zeroLogged(s('myfile (x)')), { scripts: 1, zero: 1, helper: 0, tool: 0, none: 1 })
  assert.deepEqual(zeroLogged(s('write (x)')), { scripts: 1, zero: 1, helper: 1, tool: 0, none: 0 })
  assert.deepEqual(zeroLogged(s('await $`ls`')), { scripts: 1, zero: 1, helper: 0, tool: 1, none: 0 })
  assert.deepEqual(zeroLogged(s('$ (cmd)')), { scripts: 1, zero: 1, helper: 0, tool: 1, none: 0 })
  assert.deepEqual(zeroLogged(s('tools["Read"](x)')), { scripts: 1, zero: 1, helper: 0, tool: 1, none: 0 })
})

test('zeroLogged honours a window and never throws', () => {
  const p = parseTranscript(plan)
  assert.deepEqual(zeroLogged(p, { from: '2026-11-20T14:02:30Z', to: '2026-11-20T14:04:30Z' }), { scripts: 2, zero: 2, helper: 0, tool: 1, none: 1 })
  for (const x of [null, undefined, 'x', {}, parseTranscript('')]) {
    assert.deepEqual(zeroLogged(x), { scripts: 0, zero: 0, helper: 0, tool: 0, none: 0 })
  }
})

test('measureFile gives type, version, window flag and numbers', () => {
  const m = measureFile(plan, 'planner', {})
  assert.equal(m.agentType, 'planner')
  assert.equal(m.version, '2.1.200')
  assert.equal(m.inWindow, true)
  assert.ok(m.firstUserText.includes('.worktrees/S990-other/'))
  assert.equal(m.turns.modelTurns, 5)
  assert.equal(m.zeroLogged.zero, 4)
  assert.equal(measureFile(plan, 'planner', { from: '2026-11-21' }).inWindow, false)
  const bad = measureFile('not json', '', {})
  assert.equal(bad.agentType, 'other')
  assert.equal(bad.version, 'unknown')
  assert.equal(bad.inWindow, false)
  assert.equal(measureFile(null, undefined).agentType, 'other')
})

test('rollUp gives one entry per type and zero-logged counts by version', () => {
  const r = rollUp(all())
  assert.deepEqual(Object.keys(r.byType).sort(), ['implementer', 'planner', 'reviewer'])
  assert.deepEqual(Object.keys(r.zeroByVersion).sort(), ['2.1.200', '2.1.300'])
  assert.deepEqual(r.zeroByVersion['2.1.200'], { zero: 4, helper: 2, tool: 1, none: 1 })
  assert.deepEqual(r.zeroByVersion['2.1.300'], { zero: 1, helper: 0, tool: 0, none: 1 })
  const i = r.byType.implementer
  assert.equal(i.files, 1)
  assert.equal(i.modelTurns, 3)
  assert.equal(i.actionsPerTurn, 1)
  assert.equal(i.turnsPerAgent, 3)
  assert.equal(i.innerPerScript, 1)
  assert.deepEqual(i.buckets, { '0': 1, '1': 0, '2-3': 1, '4+': 0 })
  assert.deepEqual(i.zeroLogged, { scripts: 2, zero: 1, helper: 0, tool: 0, none: 1 })
  const p = r.byType.planner
  assert.equal(p.actionsPerTurn, 0.2)
  assert.equal(p.innerPerScript, 0.2)
  assert.equal(r.byType.reviewer.innerPerScript, null)
  assert.equal(r.byType.reviewer.rewrites.compaction.events, 1)
})

test('rollUp sums files of one type and rounds ratios', () => {
  const r = rollUp([measureFile(impl, 'implementer', {}), measureFile(plan, 'implementer', {})])
  const i = r.byType.implementer
  assert.equal(i.files, 2)
  assert.equal(i.modelTurns, 8)
  assert.equal(i.turnsPerAgent, 4)
  assert.equal(i.actionsPerTurn, 0.5) // (3 + 1) / 8
  assert.equal(i.innerPerScript, 0.43) // 3 / 7
})

test('a type with zero turns has null ratios', () => {
  const r = rollUp([measureFile(plan, 'planner', { from: '2026-11-21' })])
  const p = r.byType.planner
  assert.equal(p.modelTurns, 0)
  assert.equal(p.actionsPerTurn, null)
  assert.equal(p.innerPerScript, null)
  // turnsPerAgent's denominator is files (at least 1 per type), so it is 0, not null
  assert.equal(p.turnsPerAgent, 0)
  assert.deepEqual(r.zeroByVersion, {})
})

test('rollUp output carries no transcript text', () => {
  const s = JSON.stringify(rollUp(all()))
  assert.ok(!s.includes('CANARY-7f3a'))
  assert.ok(!s.includes('S990-other'))
})

test('rollUp of bad input is empty', () => {
  for (const x of [null, undefined, 'x', {}, []]) assert.deepEqual(rollUp(x), { byType: {}, zeroByVersion: {} })
  assert.deepEqual(Object.keys(rollUp([null, 42]).byType), [])
})
