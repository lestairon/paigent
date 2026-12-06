import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseSpecRules } from '../../core/lib/spec-rules.mjs'
import { checkPlanTrace } from '../../core/lib/plan-trace.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const GOOD = readFileSync(join(HERE, 'fixtures', 'rules', 'spec-good.md'), 'utf8')
const RULES = parseSpecRules(GOOD).rules
const LIVE = RULES.filter((r) => !r.retired)
const byId = (id) => RULES.find((r) => r.id === id)

const ROWS = ['| 1 | R1 |', '| 2 | R2 |']

// A two-task plan; trace or readings null leaves that section out.
function plan({ rows = ROWS, readings = ['- none'], trace = true, tasks = 2 } = {}) {
  const out = ['# X Implementation Plan', '', '## Global Constraints', '']
  if (trace) out.push('### Rule trace', '', '| Task | Rules |', '|---|---|', ...rows, '')
  if (readings) out.push('### Readings', '', ...readings, '')
  for (let n = 1; n <= tasks; n++) out.push(`### Task ${n}: Do ${n}`, '', '- [ ] step', '')
  return out.join('\n')
}

const ids = (findings) => findings.map((f) => f.rule)
const check = (text, opts = {}) => checkPlanTrace(text, { rules: RULES, inScope: LIVE, ...opts })

test('fixture: live R1, R2 and retired R3', () => {
  assert.deepEqual(LIVE.map((r) => r.id), ['R1', 'R2'])
  assert.ok(byId('R3').retired)
})

test('a full trace with Readings - none gives []', () => {
  assert.deepEqual(check(plan()), [])
})

test('no Rule trace gives trace-missing and no other trace id', () => {
  assert.deepEqual(ids(check(plan({ trace: false }))), ['trace-missing'])
})

test('no Readings gives trace-missing', () => {
  assert.deepEqual(ids(check(plan({ readings: null }))), ['trace-missing'])
})

test('both sections absent gives one trace-missing each', () => {
  const f = check(plan({ trace: false, readings: null }))
  assert.deepEqual(ids(f), ['trace-missing', 'trace-missing'])
  assert.match(f[0].message, /### Rule trace/)
  assert.match(f[1].message, /### Readings/)
})

test('a task with no row gives trace-task', () => {
  assert.deepEqual(ids(check(plan({ rows: ['| 1 | R1, R2 |'] }))), ['trace-task'])
})

test('a row with an empty rules cell gives trace-task', () => {
  assert.deepEqual(ids(check(plan({ rows: ['| 1 | R1, R2 |', '| 2 |  |'] }))), ['trace-task'])
})

test('a row for Task 5 in a two-task plan gives trace-task', () => {
  assert.deepEqual(ids(check(plan({ rows: [...ROWS, '| Task 5 | R1 |'] }))), ['trace-task'])
})

test('two rows for Task 1 give trace-task', () => {
  assert.deepEqual(ids(check(plan({ rows: [...ROWS, '| 1 | R2 |'] }))), ['trace-task'])
})

test('a row | x | R1 | gives trace-task', () => {
  assert.deepEqual(ids(check(plan({ rows: [...ROWS, '| x | R1 |'] }))), ['trace-task'])
})

test('a wrong header row gives trace-task', () => {
  const text = plan().replace('| Task | Rules |', '| Step | Rules |')
  assert.deepEqual(ids(check(text)), ['trace-task'])
})

test('a cited R9 gives trace-unknown', () => {
  assert.deepEqual(ids(check(plan({ rows: ['| 1 | R1, R9 |', '| 2 | R2 |'] }))), ['trace-unknown'])
})

test('a cited retired R3 gives trace-unknown', () => {
  const f = check(plan({ rows: ['| 1 | R1, R3 |', '| 2 | R2 |'] }))
  assert.deepEqual(ids(f), ['trace-unknown'])
  assert.match(f[0].message, /retired/)
})

test('a cited range R1-R2 gives trace-unknown', () => {
  const f = check(plan({ rows: ['| 1 | R1, R1-R2 |', '| 2 | R2 |'] }))
  assert.deepEqual(ids(f), ['trace-unknown'])
  assert.match(f[0].message, /write ids out, no ranges/)
})

test('R2 neither cited nor read gives trace-untraced', () => {
  const f = check(plan({ rows: ['| 1 | R1 |', '| 2 | R1 |'] }))
  assert.deepEqual(ids(f), ['trace-untraced'])
  assert.match(f[0].message, /R2/)
})

test('a no task reading clears trace-untraced', () => {
  const text = plan({ rows: ['| 1 | R1 |', '| 2 | R1 |'], readings: ['- R2 no task: covered by S30'] })
  assert.deepEqual(check(text), [])
})

test('a reading or ruling alone does not clear trace-untraced', () => {
  const text = plan({ rows: ['| 1 | R1 |', '| 2 | R1 |'], readings: ['- R2 reading: x'] })
  assert.deepEqual(ids(check(text)), ['trace-untraced'])
})

test('R2 out of scope and uncited gives nothing', () => {
  const text = plan({ rows: ['| 1 | R1 |', '| 2 | R1 |'] })
  assert.deepEqual(check(text, { inScope: [byId('R1')] }), [])
})

test('a cited rule outside the scope is allowed', () => {
  assert.deepEqual(check(plan(), { inScope: [byId('R1')] }), [])
})

test('a reading of R9 gives reading-id', () => {
  assert.deepEqual(ids(check(plan({ readings: ['- R9 reading: x'] }))), ['reading-id'])
})

test('a malformed - R2 maybe: x gives reading-id', () => {
  assert.deepEqual(ids(check(plan({ readings: ['- R2 maybe: x'] }))), ['reading-id'])
})

test('a ruling on retired R3 gives nothing', () => {
  assert.deepEqual(check(plan({ readings: ['- R3 ruling: kept as history'] })), [])
})

test('scopeNote is appended to the trace-untraced message', () => {
  const note = 'scope: all rules (part not found)'
  const f = check(plan({ rows: ['| 1 | R1 |', '| 2 | R1 |'] }), { scopeNote: note })
  assert.deepEqual(ids(f), ['trace-untraced'])
  assert.ok(f[0].message.endsWith(note), f[0].message)
})

test('rules: [] gives [] for any plan', () => {
  for (const text of [plan(), plan({ trace: false, readings: null }), plan({ rows: ['| x | R9 |'], readings: ['- bad'] }), '', null]) {
    assert.deepEqual(checkPlanTrace(text, { rules: [], inScope: [] }), [])
  }
})

test('never throws on odd input', () => {
  for (const args of [[undefined], [null, null], [42, { rules: 'x' }], [plan(), { rules: [null, 3, {}] }], [plan(), { rules: RULES, inScope: 'R1' }]]) {
    assert.ok(Array.isArray(checkPlanTrace(...args)))
  }
})

test('inScope defaults to every live rule', () => {
  assert.deepEqual(ids(checkPlanTrace(plan({ rows: ['| 1 | R1 |', '| 2 | R1 |'] }), { rules: RULES })), ['trace-untraced'])
})
