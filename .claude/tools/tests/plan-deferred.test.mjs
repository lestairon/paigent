import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkPlanDeferred, planDeferred, planFiles, planSections } from '../../core/lib/plan-deferred.mjs'

const TASK = (n, files) => `### Task ${n}: Thing ${n}

**Files:**
${files.map((f) => '- Modify: \`' + f + '\`').join('\n')}

**Interfaces:**
- Consumes: \`not/a-file-of-task.mjs\`

- [ ] **Step 1: Do it** in \`elsewhere/named.mjs\`.
`

const PLAN = ({ section = null, tasks = [TASK(1, ['tools/lib/a.mjs'])], spec = '**Spec:** \`docs/spec.md\` §5.12 (approved)' } = {}) =>
  [
    '# Plan',
    '',
    '**Goal:** Do it.',
    '',
    spec,
    '',
    '**Backlog item:** S2',
    '',
    '## Global Constraints',
    '',
    '- none',
    '',
    '## Review Focus',
    '',
    '- all',
    '',
    ...(section === null ? [] : ['## Deferred records', '', ...section, '']),
    '### Context',
    '',
    'Excerpts naming `tools/lib/other.mjs`.',
    '',
    tasks.join('\n'),
  ].join('\n')

const record = (id, { paths = ['tools/lib/x.mjs'], sections = [], state = { date: '2026-11-25', kind: 'open', by: null, reason: null }, leftBy = [] } = {}) => ({
  id,
  item: id.split('-')[0],
  n: Number(id.split('-D')[1]),
  what: 'a thing',
  line: 1,
  from: { path: 'x/y.md', line: null, backfill: false },
  touches: { paths, sections, unknown: false },
  rule: null,
  state,
  leftBy,
})

const ITEM = { id: 'S2', status: 'planned', spec: 'docs/spec.md' }
const rules = (findings) => findings.map((f) => f.rule)

test('planDeferred reads a taken and a left line', () => {
  const d = planDeferred(PLAN({ section: ['Prose before the lines.', '- S1-D1 — taken — Task 1', '- S1-D2 — left — not this step'] }))
  assert.equal(d.present, true)
  assert.equal(d.none, false)
  assert.deepEqual(d.problems, [])
  assert.deepEqual(
    d.lines.map(({ id, verdict, task, reason }) => ({ id, verdict, task, reason })),
    [
      { id: 'S1-D1', verdict: 'taken', task: 1, reason: null },
      { id: 'S1-D2', verdict: 'left', task: null, reason: 'not this step' },
    ],
  )
  assert.equal(typeof d.lines[0].line, 'number')
})

test('planDeferred reads - none', () => {
  const d = planDeferred(PLAN({ section: ['- none'] }))
  assert.deepEqual({ present: d.present, none: d.none, lines: d.lines, problems: d.problems }, { present: true, none: true, lines: [], problems: [] })
})

test('planDeferred without the section is not present', () => {
  const d = planDeferred(PLAN())
  assert.deepEqual(d, { present: false, none: false, lines: [], problems: [] })
})

for (const [name, section] of [
  ['an unknown verdict', ['- S1-D1 — maybe — Task 1']],
  ['taken without a task number', ['- S1-D1 — taken — Task one']],
  ['left without a reason', ['- S1-D1 — left — ']],
  ['a bad id', ['- S1D1 — taken — Task 1']],
  ['a hyphen for the em dash', ['- S1-D1 - taken - Task 1']],
  ['none beside another line', ['- none', '- S1-D1 — taken — Task 1']],
  ['an id listed twice', ['- S1-D1 — taken — Task 1', '- S1-D1 — left — later']],
]) {
  test(`planDeferred reports ${name}`, () => {
    const d = planDeferred(PLAN({ section }))
    assert.equal(d.problems.length, 1, JSON.stringify(d.problems))
    assert.equal(typeof d.problems[0].line, 'number')
    assert.ok(d.problems[0].message.length > 0)
  })
}

test('planDeferred does not read a fenced example section', () => {
  const text = PLAN().replace('### Context\n\n', '### Context\n\n~~~text\n## Deferred records\n- S1-D1 — taken — Task 9\n- bad line\n~~~\n\n')
  assert.deepEqual(planDeferred(text), { present: false, none: false, lines: [], problems: [] })
})

test('planDeferred ends the section at the next level 1-3 heading and never throws', () => {
  const d = planDeferred(PLAN({ section: ['- none', '#### Sub', 'text'] }) + '\n## Later\n- not a line\n')
  assert.deepEqual(d.problems, [])
  for (const t of ['', '## Deferred records', '\r\n## Deferred records\r\n- none\r\n', undefined, null]) assert.doesNotThrow(() => planDeferred(t))
  assert.equal(planDeferred('## Deferred records\r\n- none\r\n').none, true)
})

test('planFiles returns the Files paths of every task, not paths named elsewhere', () => {
  const text = PLAN({ tasks: [TASK(1, ['tools/lib/a.mjs', 'tools/tests/a.test.mjs']), TASK(2, ['tools/lib/a.mjs', 'docs/b.md'])] })
  assert.deepEqual(planFiles(text), ['tools/lib/a.mjs', 'tools/tests/a.test.mjs', 'docs/b.md'])
  assert.deepEqual(planFiles(''), [])
})

test('planSections reads the sections on the Spec line', () => {
  assert.deepEqual(planSections(PLAN(), 'docs/spec.md'), [{ spec: 'docs/spec.md', section: '§5.12' }])
  assert.deepEqual(planSections(PLAN({ spec: '**Spec:** `docs/spec.md` §5.12 and §7, §5.12' }), 'docs/spec.md'), [
    { spec: 'docs/spec.md', section: '§5.12' },
    { spec: 'docs/spec.md', section: '§7' },
  ])
  assert.deepEqual(planSections(PLAN(), undefined), [])
  assert.deepEqual(planSections(PLAN().replace('§5.12', ''), 'docs/spec.md'), [])
})

test('checkPlanDeferred gives nothing for a null or closed item', () => {
  const text = PLAN()
  const records = [record('S1-D1', { paths: ['tools/lib/a.mjs'] })]
  assert.deepEqual(checkPlanDeferred(text, { item: null, records }), [])
  assert.deepEqual(checkPlanDeferred(text, { item: { ...ITEM, status: 'closed' }, records }), [])
})

test('checkPlanDeferred: deferred-section when a meeting open record exists and there is no section', () => {
  const f = checkPlanDeferred(PLAN(), { item: ITEM, records: [record('S1-D1', { paths: ['tools/lib/b.mjs'] })] })
  assert.deepEqual(rules(f), ['deferred-section'])
  assert.match(f[0].message, /S1-D1/)
})

test('checkPlanDeferred: deferred-section for a malformed line', () => {
  const f = checkPlanDeferred(PLAN({ section: ['- S1-D1 — maybe'] }), { item: ITEM, records: [] })
  assert.deepEqual(rules(f), ['deferred-section'])
})

test('checkPlanDeferred: deferred-unrecorded for a meeting open record with no line', () => {
  const records = [record('S1-D1', { paths: ['tools/lib/b.mjs'] })]
  assert.deepEqual(rules(checkPlanDeferred(PLAN({ section: ['- none'] }), { item: ITEM, records })), ['deferred-unrecorded'])
  const bySection = [record('S1-D2', { paths: ['far/away.mjs'], sections: [{ spec: 'docs/spec.md', section: '§5' }] })]
  assert.deepEqual(rules(checkPlanDeferred(PLAN({ section: ['- none'] }), { item: ITEM, records: bySection })), ['deferred-unrecorded'])
})

test('checkPlanDeferred: deferred-unknown for a missing record or one closed elsewhere', () => {
  assert.deepEqual(rules(checkPlanDeferred(PLAN({ section: ['- S1-D7 — left — gone'] }), { item: ITEM, records: [] })), ['deferred-unknown'])
  const takenElsewhere = record('S1-D1', { state: { date: '2026-11-25', kind: 'taken', by: 'S3', reason: null } })
  assert.deepEqual(rules(checkPlanDeferred(PLAN({ section: ['- S1-D1 — left — no'] }), { item: ITEM, records: [takenElsewhere] })), ['deferred-unknown'])
  const dismissed = record('S1-D1', { state: { date: '2026-11-25', kind: 'dismissed', by: null, reason: 'fixed' } })
  assert.deepEqual(rules(checkPlanDeferred(PLAN({ section: ['- S1-D1 — left — no'] }), { item: ITEM, records: [dismissed] })), ['deferred-unknown'])
})

test('checkPlanDeferred: deferred-task for a taken line naming a missing task', () => {
  const records = [record('S1-D1', { paths: ['tools/lib/b.mjs'] })]
  assert.deepEqual(rules(checkPlanDeferred(PLAN({ section: ['- S1-D1 — taken — Task 4'] }), { item: ITEM, records })), ['deferred-task'])
})

test('checkPlanDeferred: a record that does not meet and is not listed gives nothing', () => {
  const records = [record('S1-D1', { paths: ['elsewhere/far.mjs'], sections: [{ spec: 'docs/other.md', section: '§5.12' }] })]
  assert.deepEqual(checkPlanDeferred(PLAN(), { item: ITEM, records }), [])
})

test('checkPlanDeferred: listed records already taken by or left by this item pass', () => {
  const taken = record('S1-D1', { paths: ['tools/lib/b.mjs'], state: { date: '2026-11-25', kind: 'taken', by: 'S2', reason: null } })
  const left = record('S1-D2', { paths: ['tools/lib/b.mjs'], state: { date: '2026-11-25', kind: 'dismissed', by: null, reason: 'x' }, leftBy: [{ date: '2026-11-26', by: 'S2', reason: 'not now' }] })
  const open = record('S1-D3', { paths: ['tools/lib/b.mjs'] })
  const text = PLAN({ section: ['- S1-D1 — taken — Task 1', '- S1-D2 — left — not now', '- S1-D3 — left — later'] })
  assert.deepEqual(checkPlanDeferred(text, { item: ITEM, records: [taken, left, open] }), [])
})
