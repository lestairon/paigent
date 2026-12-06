import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { collapse, parseSpecRules, sectionWithin } from '../../core/lib/spec-rules.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..', '..', '..')
const GOOD = readFileSync(join(HERE, 'fixtures', 'rules', 'spec-good.md'), 'utf8')
const EMPTY = { stages: null, blocks: [], rules: [], prose: '' }

test('stages come from the header line, not the fenced one', () => {
  assert.deepEqual(parseSpecRules(GOOD).stages, ['plan', 'run', 'merge'])
})

test('two blocks, owned by 2.1 and 2.2; the fenced block is not counted', () => {
  const { blocks } = parseSpecRules(GOOD)
  assert.equal(blocks.length, 2)
  assert.deepEqual(blocks.map((b) => b.section), ['2.1', '2.2'])
  assert.deepEqual(blocks.map((b) => b.group), ['one economy lane, and main gets only checked trees.', 'rules no longer held.'])
  assert.deepEqual(blocks.map((b) => b.problems), [[], []])
  assert.deepEqual(blocks.map((b) => b.rules.map((r) => r.id)), [['R1', 'R2'], ['R3']])
})

test('R1 is read field by field', () => {
  const r1 = parseSpecRules(GOOD).rules[0]
  assert.equal(r1.id, 'R1')
  assert.equal(r1.n, 1)
  assert.equal(r1.name, 'One economy lane')
  assert.equal(r1.stage, 'run')
  assert.equal(r1.provenance, 'call')
  assert.equal(r1.section, '2.1')
  assert.equal(r1.retired, null)
  assert.deepEqual(r1.problems, [])
  assert.deepEqual(
    r1.clauses.map(({ kind, text, sources }) => ({ kind, text, sources })),
    [
      { kind: 'When', text: 'two child steps run at once', sources: ['§2.1'] },
      { kind: 'Never', text: 'both touch economy or saboteur scope', sources: ['owner 2026-11-24'] },
    ],
  )
  assert.deepEqual(r1.says, ['At most one lane at a time touches economy or saboteur scope.'])
  assert.equal(GOOD.split('\n')[r1.line - 1], '- **R1 One economy lane** · stage: run · [call]')
  assert.equal(GOOD.split('\n')[r1.clauses[0].line - 1], '  - When: two child steps run at once (§2.1)')
})

test('R2 has Must and Unless, with two sources on one clause', () => {
  const r2 = parseSpecRules(GOOD).rules[1]
  assert.equal(r2.provenance, 'owner')
  assert.deepEqual(r2.clauses.map((c) => c.kind), ['Must', 'Unless'])
  assert.deepEqual(r2.clauses[1].sources, ['study: lanes', '§2.1'])
  assert.deepEqual(r2.problems, [])
})

test('R3 is retired, dated, with a reason, and keeps its lines without problems', () => {
  const { rules } = parseSpecRules(GOOD)
  assert.equal(rules.length, 3)
  const r3 = rules[2]
  assert.equal(r3.id, 'R3')
  assert.equal(r3.section, '2.2')
  assert.deepEqual(r3.retired, { date: '2026-12-01', reason: 'two lanes proved safe' })
  assert.equal(r3.clauses.length, 1)
  assert.deepEqual(r3.problems, [])
})

test('prose holds each Says after collapse and none of the rule lines', () => {
  const { prose, rules } = parseSpecRules(GOOD)
  for (const r of rules.slice(0, 2)) assert.ok(prose.includes(collapse(r.says[0])), r.says[0])
  assert.ok(!prose.includes('R1 One economy lane'))
  assert.ok(!prose.includes('Group:'))
  assert.ok(!prose.includes('#### Rules'))
  assert.ok(!prose.includes('Ignored.'))
  assert.ok(prose.includes('### 2.2 Retired'))
})

test('a stray line in a block is one block problem', () => {
  const text = GOOD.replace('Group: rules no longer held.\n', 'Group: rules no longer held.\n- stray text\n')
  const { blocks, rules } = parseSpecRules(text)
  assert.equal(blocks[1].problems.length, 1)
  assert.equal(text.split('\n')[blocks[1].problems[0].line - 1], '- stray text')
  assert.equal(blocks[0].problems.length, 0)
  assert.ok(rules.every((r) => r.problems.length === 0))
})

test('a clause without a trailing source group is still listed and is one rule problem', () => {
  const text = GOOD.replace('  - When: two child steps run at once (§2.1)', '  - When: two child steps run at once')
  const r1 = parseSpecRules(text).rules[0]
  assert.equal(r1.problems.length, 1)
  assert.deepEqual(r1.clauses[0].sources, [])
  assert.equal(r1.clauses[0].text, 'two child steps run at once')
})

test('a malformed source is a rule problem', () => {
  const text = GOOD.replace('(owner 2026-11-24)', '(owner yesterday)')
  assert.equal(parseSpecRules(text).rules[0].problems.length, 1)
})

test('a first line that is not Group: is a block problem, and the line is still read', () => {
  const text = GOOD.replace('Group: rules no longer held.\n', '')
  const { blocks } = parseSpecRules(text)
  assert.equal(blocks[1].group, null)
  assert.equal(blocks[1].problems.length, 1)
  assert.deepEqual(blocks[1].rules.map((r) => r.id), ['R3'])
})

test('a malformed rule header is a block problem and its sub-lines do not join the rule above', () => {
  const text = GOOD.replace('- **R2 Checked before merge** · stage: merge · [owner]', '- **R2 Checked before merge** · stage: merge · [boss]')
  const { blocks, rules } = parseSpecRules(text)
  assert.deepEqual(rules.map((r) => r.id), ['R1', 'R3'])
  assert.equal(rules[0].clauses.length, 2)
  assert.equal(rules[0].says.length, 1)
  assert.deepEqual(rules[0].problems, [])
  assert.equal(blocks[0].problems.length, 4)
})

test('a Stages line inside a fence in the header is ignored', () => {
  const text = GOOD.replace('**Stages:** plan, run, merge\n', '~~~text\n**Stages:** fake\n~~~\n')
  assert.equal(parseSpecRules(text).stages, null)
})

test('a fenced ## line in the header does not end the header', () => {
  const text = GOOD.replace('**Stages:** plan, run, merge\n', '~~~text\n## x\n~~~\n**Stages:** plan, run, merge\n')
  assert.deepEqual(parseSpecRules(text).stages, ['plan', 'run', 'merge'])
})

test('non-string and empty input give the empty shape without throwing', () => {
  for (const v of [null, 42, '', undefined, {}]) assert.deepEqual(parseSpecRules(v), EMPTY)
})

test('a spec with no header Stages line gives stages null', () => {
  assert.equal(parseSpecRules(GOOD.replace('**Stages:** plan, run, merge\n', '')).stages, null)
})

test('the pipeline spec has no block and no Stages line', () => {
  const spec = readFileSync(join(ROOT, 'docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md'), 'utf8')
  const parsed = parseSpecRules(spec)
  assert.equal(parsed.blocks.length, 0)
  assert.equal(parsed.stages, null)
})

test('collapse folds whitespace and trims; non-string gives empty', () => {
  assert.equal(collapse('  a\n  b\tc  '), 'a b c')
  assert.equal(collapse(null), '')
})

test('sectionWithin compares dot parts', () => {
  assert.equal(sectionWithin('6', '6.4'), true)
  assert.equal(sectionWithin('5.1', '5.12'), false)
  assert.equal(sectionWithin('6.4', '6.4'), true)
  assert.equal(sectionWithin('§6', '6.4'), true)
  assert.equal(sectionWithin('6.4', '6'), false)
  assert.equal(sectionWithin(null, '6'), false)
})
