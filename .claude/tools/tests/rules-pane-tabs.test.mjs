import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { flowTab, traceTab, rulesPaneData, rulesText, ruleText, traceIndex, ruleFindings, rulePane } from '../lib/rules-pane.mjs'
import { stepRules } from '../lib/view-rules.mjs'
import { checkPlanTrace } from '../../core/lib/plan-trace.mjs'

const fx = (name) => readFileSync(fileURLToPath(new URL('./fixtures/rules/' + name, import.meta.url)), 'utf8')
const specPath = 'docs/spec.md'
const specText = fx('spec-good.md')
const planText = fx('plan-traced.md')
const mk = (text) => stepRules({ specText: text, specPath, covers: null })
const data = mk(specText)

test('flowTab: live rules pinned to their stage box, retired ones left out', () => {
  assert.deepEqual(flowTab(data), {
    stages: [
      { stage: 'plan', pins: [] },
      { stage: 'run', pins: ['R1'] },
      { stage: 'merge', pins: ['R2'] },
    ],
    always: [],
    unstaged: [],
  })
})

test('flowTab: an always rule and a stage not on the Stages line', () => {
  const always = flowTab(mk(specText.replace('· stage: run ·', '· stage: always ·')))
  assert.deepEqual(always.always, ['R1'])
  assert.deepEqual(always.stages.map((b) => b.pins), [[], [], ['R2']])
  const ship = flowTab(mk(specText.replace('· stage: merge ·', '· stage: ship ·')))
  assert.deepEqual(ship.unstaged, ['R2'])
  assert.deepEqual(ship.stages.map((b) => b.pins), [[], ['R1'], []])
})

test('flowTab: no Stages line gives stages null and the bands only', () => {
  const noStages = flowTab(mk(specText.replace('**Stages:** plan, run, merge\n', '').replace('· stage: run ·', '· stage: always ·')))
  assert.equal(noStages.stages, null)
  assert.deepEqual(noStages.always, ['R1'])
  assert.deepEqual(noStages.unstaged, ['R2'])
})

test('traceTab: columns, rows by task, and the untraced mark', () => {
  const t = traceTab(data, traceIndex(planText), ruleFindings([]))
  assert.equal(t.planned, true)
  assert.equal(t.traced, true)
  assert.deepEqual(t.columns, ['2.1', '2.2'])
  assert.deepEqual(t.rows, [
    { task: 1, cells: { '2.1': ['R1'] } },
    { task: 2, cells: { '2.1': ['R1'] } },
    { task: 3, cells: { '2.2': ['R3'] } },
  ])
  assert.deepEqual(t.rules.map((r) => [r.id, r.section, r.tasks, r.findings, r.marked]), [
    ['R1', '2.1', 2, 0, false],
    ['R2', '2.1', 0, 0, true],
    ['R3', '2.2', 1, 0, false],
  ])
  assert.deepEqual(t.rules[2].retired, { date: '2026-12-01', reason: 'two lanes proved safe' })
})

test('traceTab: finding counts per rule', () => {
  const found = ruleFindings([{ file: 'r.md', text: '## Findings\n- minor: a — rule: R1 — check: soft\n- minor: b — rule: R1 — check: soft\n' }])
  const t = traceTab(data, traceIndex(planText), found)
  assert.deepEqual(t.rules.map((r) => r.findings), [2, 0, 0])
})

test('the marked rules are the ids checkPlanTrace reports as trace-untraced', () => {
  const t = traceTab(data, traceIndex(planText), ruleFindings([]))
  const marked = t.rules.filter((r) => r.marked).map((r) => r.id)
  const untraced = checkPlanTrace(planText, { rules: data.rules }).filter((f) => f.rule === 'trace-untraced').map((f) => f.message.split(' ')[0])
  assert.deepEqual(marked, untraced)
  assert.deepEqual(marked, ['R2'])
})

test('a no task reading clears the mark', () => {
  const withReading = planText.replace('- R1 reading:', '- R2 no task: nothing to build\n- R1 reading:')
  const t = traceTab(data, traceIndex(withReading), ruleFindings([]))
  assert.deepEqual(t.rules.filter((r) => r.marked), [])
  const marked = checkPlanTrace(withReading, { rules: data.rules }).filter((f) => f.rule === 'trace-untraced')
  assert.deepEqual(marked, [])
})

test('no plan: planned false, no rows, nothing marked', () => {
  const t = traceTab(data, traceIndex(null), ruleFindings([]))
  assert.equal(t.planned, false)
  assert.equal(t.traced, false)
  assert.deepEqual(t.rows, [])
  assert.deepEqual(t.rules.filter((r) => r.marked), [])
  assert.equal(t.rules.length, 3)
})

test('a plan without a Rule trace: traced false, nothing marked', () => {
  const t = traceTab(data, traceIndex('# Plan\n\n### Task 1: A\n'), ruleFindings([]))
  assert.equal(t.planned, true)
  assert.equal(t.traced, false)
  assert.deepEqual(t.rows, [])
  assert.deepEqual(t.rules.filter((r) => r.marked), [])
})

test('rulesPaneData and rulesText', () => {
  const reviews = [{ file: 'task-2-review.md', text: '## Verdict\n\napproved\n' }]
  const pane = rulesPaneData({ data, planText, reviews })
  assert.equal(pane.scope, 'all rules')
  assert.deepEqual(Object.keys(pane.tabs), ['rules', 'flow', 'trace'])
  assert.deepEqual(pane.unread, ['task-2-review.md'])
  const text = rulesText(pane)
  for (const s of ['Rules', 'Flow', 'always holds', 'Trace', 'R2 (untraced)', 'not read: task-2-review.md', 'R1 One economy lane [call]']) {
    assert.ok(text.includes(s), s)
  }
  assert.ok(!text.includes('R1 (untraced)'))
  const noPlan = rulesText(rulesPaneData({ data, planText: null, reviews: [] }))
  assert.ok(noPlan.includes('no plan yet: rules only'))
  assert.ok(!noPlan.includes('(untraced)'))
  assert.ok(rulesText(rulesPaneData({ data, planText: '# P\n', reviews: [] })).includes('the plan has no Rule trace'))
})

test('ruleText: one line per clause, says, tasks, readings and findings', () => {
  const index = traceIndex(planText)
  const found = ruleFindings([{ file: 'r.md', text: '## Findings\n- important: x — rule: R1 — check: hard\n' }])
  const text = ruleText(rulePane(data.rules[0], { specPath, index, found }))
  for (const s of ['R1 One economy lane [call]', 'stage: run', 'When: two child steps run at once (§2.1)', 'Says: "At most one lane', 'tasks: 1, 2', 'reading: a lane counts', 'finding: important x (check: hard, r.md)']) {
    assert.ok(text.includes(s), s)
  }
  assert.ok(ruleText(rulePane(data.rules[2], { specPath, index, found })).includes('retired 2026-12-01: two lanes proved safe'))
})

test('never throws on bad input', () => {
  for (const bad of [undefined, null, 42, 'garbage', {}, [], [null, 3], { groups: 'x' }, { groups: [null, { rules: 'x' }] }, { groups: [{ rules: [null, { id: 'R1' }] }], stages: [1, null] }]) {
    assert.doesNotThrow(() => flowTab(bad))
    assert.doesNotThrow(() => traceTab(bad, bad, bad))
    assert.doesNotThrow(() => rulesPaneData(bad))
    assert.doesNotThrow(() => rulesPaneData({ data: bad, planText: bad, reviews: bad }))
    assert.doesNotThrow(() => rulesText(bad))
    assert.doesNotThrow(() => ruleText(bad))
    assert.equal(typeof rulesText(rulesPaneData({ data: bad, planText: bad, reviews: bad })), 'string')
  }
  assert.deepEqual(flowTab(null), { stages: null, always: [], unstaged: [] })
})
