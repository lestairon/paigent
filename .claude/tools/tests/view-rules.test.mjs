import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { stepRules, sectionTitles, rulesNodes } from '../lib/view-rules.mjs'

const specText = readFileSync(fileURLToPath(new URL('./fixtures/rules/spec-good.md', import.meta.url)), 'utf8')
const specPath = 'docs/spec.md'
const kinds = { rules: 'rules', group: 'rule-group', rule: 'rule' }
const schema = JSON.parse(readFileSync(fileURLToPath(new URL('../backlog-view/schema.json', import.meta.url)), 'utf8'))

const ids = (d) => d.groups.map((g) => [g.section, g.rules.map((r) => r.id)])

test('no covers: every group, live and retired, stages, the fenced rule absent', () => {
  const d = stepRules({ specText, specPath, covers: null })
  assert.equal(d.scope, 'all')
  assert.equal(d.specPath, specPath)
  assert.deepEqual(d.stages, ['plan', 'run', 'merge'])
  assert.deepEqual(ids(d), [['2.1', ['R1', 'R2']], ['2.2', ['R3']]])
  assert.deepEqual(d.rules.map((r) => r.id), ['R1', 'R2', 'R3'])
  assert.ok(d.rules[2].retired)
  assert.equal(d.rules.some((r) => r.id === 'R9'), false)
  assert.equal(d.groups[0].title, 'One lane')
  assert.equal(d.groups[0].summary, 'one economy lane, and main gets only checked trees.')
  assert.equal(d.groups[1].title, 'Retired')
})

test('covers scope the blocks by section parts', () => {
  const one = stepRules({ specText, specPath, covers: ['2.1'] })
  assert.equal(one.scope, 'covers')
  assert.deepEqual(ids(one), [['2.1', ['R1', 'R2']]])
  assert.deepEqual(ids(stepRules({ specText, specPath, covers: ['2'] })), [['2.1', ['R1', 'R2']], ['2.2', ['R3']]])
  assert.equal(stepRules({ specText, specPath, covers: ['2.12'] }), null)
  assert.equal(stepRules({ specText, specPath, covers: ['3'] }), null)
  assert.equal(stepRules({ specText, specPath, covers: [] }), null)
})

test("'not-found' keeps every rule with scope not-found", () => {
  const d = stepRules({ specText, specPath, covers: 'not-found' })
  assert.equal(d.scope, 'not-found')
  assert.deepEqual(ids(d), [['2.1', ['R1', 'R2']], ['2.2', ['R3']]])
})

test('a spec without a block gives null', () => {
  assert.equal(stepRules({ specText: '# T\n\n## 1. A\n\ntext\n', specPath, covers: null }), null)
})

test('sectionTitles reads numbered headings and ignores fences', () => {
  const t = sectionTitles(specText)
  assert.equal(t.get('2.1'), 'One lane')
  assert.equal(t.get('2'), 'Lanes')
  assert.equal(t.get('3'), 'Example')
  const fenced = sectionTitles('## 1. Real\n\n~~~markdown\n## 2. Fake\n### 2.1 Fake sub\n~~~\n')
  assert.deepEqual([...fenced], [['1', 'Real']])
})

test('a group title falls back to the section when the heading has none', () => {
  const text = '**Stages:** a\n\n## 1.\n\n#### Rules\nGroup: g\n\n- **R1 Some name** · stage: a · [call]\n  - Must: do (§1)\n  - Says: "q"\n'
  const d = stepRules({ specText: text, specPath, covers: null })
  assert.equal(d.groups[0].section, '1')
  assert.equal(d.groups[0].title, '§1')
})

test('rulesNodes: ids, titles, statuses, badges and infos', () => {
  const d = stepRules({ specText, specPath, covers: null })
  const { node, infos } = rulesNodes({ stepId: 'S1', root: 'main', data: d, schema, kinds })
  assert.equal(node.id, 'S1/rules')
  assert.equal(node.kind, 'rules')
  assert.equal(node.title, 'Rules')
  assert.equal(node.status, 'rules')
  assert.equal(node.statusFrom, 'spec')
  assert.equal(node.cost, null)
  assert.deepEqual(node.display, { label: 'rules', icon: '§', colour: '#58a6ff' })
  assert.deepEqual(node.badges.map((b) => b.text), ['2 rules', '1 retired'])
  assert.deepEqual(node.children.map((g) => [g.id, g.kind, g.title, g.status]), [
    ['S1/rules/2.1', 'rule-group', '§2.1 One lane', 'group'],
    ['S1/rules/2.2', 'rule-group', '§2.2 Retired', 'group'],
  ])
  const [r1, r2] = node.children[0].children
  assert.deepEqual([r1.id, r1.kind, r1.title, r1.status], ['S1/rules/R1', 'rule', 'R1 One economy lane', 'live'])
  assert.deepEqual(r1.badges.map((b) => b.text), ['[call]', 'stage: run'])
  assert.deepEqual(r2.badges.map((b) => b.text), ['[owner]', 'stage: merge'])
  const r3 = node.children[1].children[0]
  assert.equal(r3.status, 'retired')
  assert.equal(r3.display.label, 'retired')
  assert.deepEqual(infos.get('S1/rules'), { id: 'S1/rules', kind: 'rules', root: 'main', stepId: 'S1', spec: specPath })
  assert.deepEqual(infos.get('S1/rules/2.1'), { id: 'S1/rules/2.1', kind: 'rule-group', root: 'main', stepId: 'S1', spec: specPath, section: '2.1' })
  assert.deepEqual(infos.get('S1/rules/R3'), { id: 'S1/rules/R3', kind: 'rule', root: 'main', stepId: 'S1', spec: specPath, ruleId: 'R3' })
  assert.equal(infos.size, 6)
})

test('rulesNodes: scope badges', () => {
  const covered = rulesNodes({ stepId: 'S3', root: 'main', data: stepRules({ specText, specPath, covers: ['2.1'] }), schema, kinds })
  assert.deepEqual(covered.node.badges.map((b) => b.text), ['2 rules', 'scope: §2.1'])
  const nf = rulesNodes({ stepId: 'S5', root: 'main', data: stepRules({ specText, specPath, covers: 'not-found' }), schema, kinds })
  assert.deepEqual(nf.node.badges.map((b) => b.text), ['2 rules', '1 retired', 'scope: all rules (part not found)'])
})

test('never throws on bad input', () => {
  for (const bad of [undefined, null, 42, 'garbage', {}, [], { specText: 42 }, { specText: null, covers: 7 }]) {
    assert.doesNotThrow(() => stepRules(bad))
    assert.doesNotThrow(() => sectionTitles(bad))
    assert.doesNotThrow(() => rulesNodes(bad))
  }
  assert.equal(stepRules(undefined), null)
  assert.equal(stepRules({ specText: 'garbage' }), null)
  assert.equal(sectionTitles(42).size, 0)
  assert.equal(rulesNodes({ stepId: 'S1', root: 'main', data: 'x', schema, kinds }), null)
  const odd = { stepId: 'S1', root: 'main', schema, kinds, data: { groups: [{ section: '1', rules: [{ id: 'R1' }] }] } }
  assert.doesNotThrow(() => rulesNodes(odd))
  assert.doesNotThrow(() => rulesNodes({ ...odd, data: { groups: [null] } }))
  assert.doesNotThrow(() => rulesNodes({ stepId: 'S1', data: { groups: [] }, kinds: {} }))
})
