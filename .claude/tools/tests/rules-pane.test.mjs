import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { ruleFindings, traceIndex, rulesTab, rulePane, groupPane } from '../lib/rules-pane.mjs'
import { stepRules } from '../lib/view-rules.mjs'

const fx = (name) => readFileSync(fileURLToPath(new URL('./fixtures/rules/' + name, import.meta.url)), 'utf8')
const specPath = 'docs/spec.md'
const data = stepRules({ specText: fx('spec-good.md'), specPath, covers: null })
const planText = fx('plan-traced.md')

const review = (...lines) => ['## Verdict', '', 'approved', '', '## Findings', ...lines, ''].join('\n')
const reviews = [
  { file: 'task-1-review.md', text: review('- important: x — rule: R1 — check: hard', '- minor: y — rule: none — check: soft', '- minor: untagged — check: soft') },
  { file: 'task-2-review.md', text: '## Verdict\n\napproved\n' },
  { file: 'task-3-review.md', text: review('- minor: z — rule: R1 — check: soft', '- minor: on retired — rule: R3 — check: soft') },
]

test('ruleFindings: tagged findings with the tag removed, untagged ones skipped, a review without Findings unread', () => {
  const f = ruleFindings(reviews)
  assert.deepEqual(f.findings, [
    { ruleId: 'R1', severity: 'important', check: 'hard', text: 'x', file: 'task-1-review.md' },
    { ruleId: 'none', severity: 'minor', check: 'soft', text: 'y', file: 'task-1-review.md' },
    { ruleId: 'R1', severity: 'minor', check: 'soft', text: 'z', file: 'task-3-review.md' },
    { ruleId: 'R3', severity: 'minor', check: 'soft', text: 'on retired', file: 'task-3-review.md' },
  ])
  assert.deepEqual(f.unread, ['task-2-review.md'])
})

test('ruleFindings: a review with an unrecognised line is unread but its findings still count', () => {
  const f = ruleFindings([{ file: 'r.md', text: review('- minor: a — rule: R2 — check: soft', 'some prose line') }])
  assert.deepEqual(f.unread, ['r.md'])
  assert.deepEqual(f.findings.map((x) => [x.ruleId, x.text]), [['R2', 'a']])
})

test('traceIndex: rows, byRule and readings of a traced plan', () => {
  const t = traceIndex(planText)
  assert.equal(t.planned, true)
  assert.equal(t.traced, true)
  assert.deepEqual(t.rows, [{ task: 1, ids: ['R1'] }, { task: 2, ids: ['R1'] }, { task: 3, ids: ['R3'] }])
  assert.deepEqual([...t.byRule], [['R1', [1, 2]], ['R3', [3]]])
  assert.deepEqual([...t.readings], [['R1', [{ kind: 'reading', text: 'a lane counts as one while its step is in flight' }]]])
  assert.equal(t.byRule.has('R2'), false)
  assert.equal(t.readings.has('R2'), false)
})

test('traceIndex: no plan, and a plan with no trace', () => {
  const none = traceIndex(null)
  assert.equal(none.planned, false)
  assert.equal(none.traced, false)
  assert.equal(none.byRule.size, 0)
  const bare = traceIndex('# Plan\n\n### Task 1: A\n')
  assert.equal(bare.planned, true)
  assert.equal(bare.traced, false)
})

test('rulePane R2: clauses with source links, says, no tasks, no readings', () => {
  const ctx = { specPath, index: traceIndex(planText), found: ruleFindings(reviews) }
  const p = rulePane(data.rules[1], ctx)
  assert.equal(p.id, 'R2')
  assert.equal(p.name, 'Checked before merge')
  assert.equal(p.provenance, 'owner')
  assert.equal(p.stage, 'merge')
  assert.equal(p.retired, null)
  assert.deepEqual(p.clauses.map((c) => c.kind), ['Must', 'Unless'])
  assert.deepEqual(p.clauses[0].sources, [{ text: '§2.1', link: { path: 'docs/spec.md' } }])
  assert.deepEqual(p.clauses[1].sources, [{ text: 'study: lanes', link: null }, { text: '§2.1', link: { path: 'docs/spec.md' } }])
  assert.equal(p.says, 'A lane never merges a tree that was not checked on top of the current main.')
  assert.deepEqual(p.tasks, [])
  assert.deepEqual(p.readings, [])
  assert.deepEqual(p.findings, [])
  assert.deepEqual(p.unread, ['task-2-review.md'])
})

test('rulePane R1: tasks, reading and findings with severity and check; an owner source is not linked', () => {
  const ctx = { specPath, index: traceIndex(planText), found: ruleFindings(reviews) }
  const p = rulePane(data.rules[0], ctx)
  assert.deepEqual(p.tasks, [1, 2])
  assert.deepEqual(p.readings, [{ kind: 'reading', text: 'a lane counts as one while its step is in flight' }])
  assert.deepEqual(p.findings, [
    { severity: 'important', check: 'hard', text: 'x', file: 'task-1-review.md' },
    { severity: 'minor', check: 'soft', text: 'z', file: 'task-3-review.md' },
  ])
  assert.deepEqual(p.clauses[1].sources, [{ text: 'owner 2026-11-24', link: null }])
})

test('rulePane R3: retired carries its date and reason, and the traced task a reviewer flags', () => {
  const ctx = { specPath, index: traceIndex(planText), found: ruleFindings(reviews) }
  const p = rulePane(data.rules[2], ctx)
  assert.deepEqual(p.retired, { date: '2026-12-01', reason: 'two lanes proved safe' })
  assert.deepEqual(p.tasks, [3])
  assert.equal(p.findings.length, 1)
})

test('rulesTab and groupPane keep the groups in order with their summaries', () => {
  const tab = rulesTab(data, traceIndex(null), ruleFindings([]))
  assert.deepEqual(tab.groups.map((g) => [g.section, g.title, g.summary]), [
    ['2.1', 'One lane', 'one economy lane, and main gets only checked trees.'],
    ['2.2', 'Retired', 'rules no longer held.'],
  ])
  assert.deepEqual(tab.groups[0].rules, [
    { id: 'R1', name: 'One economy lane', provenance: 'call', retired: null },
    { id: 'R2', name: 'Checked before merge', provenance: 'owner', retired: null },
  ])
  assert.deepEqual(tab.groups[1].rules[0].retired, { date: '2026-12-01', reason: 'two lanes proved safe' })
  const g = groupPane(data.groups[0], { specPath, index: traceIndex(planText), found: ruleFindings(reviews) })
  assert.deepEqual([g.section, g.title], ['2.1', 'One lane'])
  assert.deepEqual(g.rules.map((r) => r.id), ['R1', 'R2'])
  assert.deepEqual(g.rules[0].tasks, [1, 2])
})

test('a rule pane with no context has no tasks, readings or findings', () => {
  const p = rulePane(data.rules[0])
  assert.deepEqual([p.tasks, p.readings, p.findings, p.unread], [[], [], [], []])
  assert.deepEqual(p.clauses[0].sources, [{ text: '§2.1', link: null }])
})

test('never throws on bad input', () => {
  for (const bad of [undefined, null, 42, 'garbage', {}, [], [null, 3, { text: 5 }], { groups: 'x' }, { groups: [null, { rules: 'x' }] }]) {
    assert.doesNotThrow(() => ruleFindings(bad))
    assert.doesNotThrow(() => traceIndex(bad))
    assert.doesNotThrow(() => rulesTab(bad, bad, bad))
    assert.doesNotThrow(() => rulePane(bad, bad))
    assert.doesNotThrow(() => groupPane(bad, bad))
  }
  assert.deepEqual(ruleFindings(undefined), { findings: [], unread: [] })
  assert.deepEqual(rulesTab(null), { groups: [] })
  assert.equal(rulePane(null), null)
  assert.equal(groupPane(null), null)
})
