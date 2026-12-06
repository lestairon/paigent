import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkSpecRules } from '../../core/lib/spec-rules.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const GOOD = readFileSync(join(HERE, 'fixtures', 'rules', 'spec-good.md'), 'utf8')
const PIPELINE = readFileSync(join(HERE, '..', '..', '..', 'docs', 'superpowers', 'specs', '2026-11-24-pipeline-from-studies-design.md'), 'utf8')

// The fixture with one exact substring replaced; fails loudly if the anchor is
// missing or not unique, so a fixture edit cannot silently void a test.
const variant = (from, to) => {
  const at = GOOD.indexOf(from)
  assert.ok(at >= 0 && GOOD.indexOf(from, at + 1) < 0, `anchor not unique: ${from}`)
  return GOOD.slice(0, at) + to + GOOD.slice(at + from.length)
}
const ids = (text) => checkSpecRules(text).map((f) => f.rule)

const R1_HEAD = '- **R1 One economy lane** · stage: run · [call]'
const R1_SAYS = '  - Says: "At most one lane at a time touches economy or saboteur scope."'
const R3_HEAD = '- ~~**R3 One lane only** · stage: run · [call]~~'

test('the good fixture has no finding', () => {
  assert.deepEqual(checkSpecRules(GOOD), [])
})

test('a spec with no rules block has no finding, even without a Stages line', () => {
  assert.deepEqual(checkSpecRules('# A spec\n\n## 1. Intent\n\nNo rules here.\n'), [])
  assert.deepEqual(checkSpecRules(PIPELINE), [])
})

test('non-string input has no finding', () => {
  for (const v of [null, undefined, 42, '']) assert.deepEqual(checkSpecRules(v), [])
})

test('rule-format: a line in a block that is no form', () => {
  assert.deepEqual(ids(variant(R1_SAYS, R1_SAYS + '\nthis line is no form')), ['rule-format'])
})

test('rule-format: a block without its Group: line', () => {
  assert.deepEqual(ids(variant('Group: one economy lane, and main gets only checked trees.\n', '')), ['rule-format'])
})

test('rule-format: a second block in 2.1', () => {
  const f = checkSpecRules(variant('### 2.2 Retired', '#### Rules\nGroup: again.\n\n### 2.2 Retired'))
  assert.deepEqual(f.map((x) => x.rule), ['rule-format'])
  assert.match(f[0].message, /2\.1/)
})

test('rule-format: a block above every numbered heading', () => {
  assert.deepEqual(ids(variant('## 1. Intent', '#### Rules\nGroup: early.\n\n## 1. Intent')), ['rule-format'])
})

test('rule-format: a name of one word and one of six words', () => {
  assert.deepEqual(ids(variant(R1_HEAD, '- **R1 Lane** · stage: run · [call]')), ['rule-format'])
  assert.deepEqual(ids(variant(R1_HEAD, '- **R1 One economy lane at one time** · stage: run · [call]')), ['rule-format'])
  // five words is allowed
  assert.deepEqual(ids(variant(R1_HEAD, '- **R1 One economy lane at once** · stage: run · [call]')), [])
})

test('rule-format: a rule with no Must or Never', () => {
  const f = checkSpecRules(variant('  - Never: both touch economy or saboteur scope (owner 2026-11-24)\n', ''))
  assert.deepEqual(f.map((x) => x.rule), ['rule-format'])
  assert.match(f[0].message, /R1/)
  assert.match(f[0].message, /line 21/)
})

test('rule-format: a live rule with no Says, and one with two', () => {
  assert.deepEqual(ids(variant(R1_SAYS + '\n', '')), ['rule-format'])
  assert.deepEqual(ids(variant(R1_SAYS, R1_SAYS + '\n' + R1_SAYS)), ['rule-format'])
})

test('rule-format: a clause without a source, and one with source (see above)', () => {
  assert.deepEqual(ids(variant('(owner 2026-11-24)', '')), ['rule-format'])
  assert.deepEqual(ids(variant('(owner 2026-11-24)', '(see above)')), ['rule-format'])
})

test('rule-stage: no Stages line', () => {
  assert.deepEqual(ids(variant('**Stages:** plan, run, merge\n', '')), ['rule-stage'])
})

test('rule-stage: a Stages line that lists no names', () => {
  assert.deepEqual(ids(variant('**Stages:** plan, run, merge', '**Stages:**')), ['rule-stage'])
})

test('rule-stage: a live rule on a stage the header lacks; always and a retired rule are not', () => {
  const f = checkSpecRules(variant(R1_HEAD, '- **R1 One economy lane** · stage: deploy · [call]'))
  assert.deepEqual(f.map((x) => x.rule), ['rule-stage'])
  assert.match(f[0].message, /R1/)
  assert.match(f[0].message, /deploy/)
  assert.deepEqual(ids(variant(R1_HEAD, '- **R1 One economy lane** · stage: always · [call]')), [])
  assert.deepEqual(ids(variant(R3_HEAD, '- ~~**R3 One lane only** · stage: deploy · [call]~~')), [])
})

test('rule-id: two R2, one of them retired', () => {
  const f = checkSpecRules(variant(R3_HEAD, '- ~~**R2 One lane only** · stage: run · [call]~~'))
  assert.deepEqual(f.map((x) => x.rule), ['rule-id'])
  assert.match(f[0].message, /R2/)
})

test('rule-id: ids R1, R2, R4 miss R3', () => {
  const f = checkSpecRules(variant(R3_HEAD, '- ~~**R4 One lane only** · stage: run · [call]~~'))
  assert.deepEqual(f.map((x) => x.rule), ['rule-id'])
  assert.equal(f[0].message, 'ids must run R1..R4 without gaps; missing R3 (rules are retired, never deleted)')
})

test('rule-quote: a Says one word off from the prose', () => {
  const f = checkSpecRules(variant(R1_SAYS, '  - Says: "At most one lane at a time touches economy or sabotage scope."'))
  assert.deepEqual(f.map((x) => x.rule), ['rule-quote'])
  assert.match(f[0].message, /R1/)
  assert.match(f[0].message, /line 21/)
})

test('rule-quote: prose that wraps the Says across two lines matches', () => {
  // The fixture's 2.1 prose breaks R1's sentence after "touches" and R2's after "not".
  assert.ok(GOOD.includes('touches\neconomy'))
  assert.deepEqual(ids(GOOD), [])
})

test('rule-quote: a retired rule whose Says is gone from the prose is no finding', () => {
  // R3's Says appears once in the fixture, on its own Says line inside the block.
  assert.equal(GOOD.split('Only one lane runs.').length, 2)
  assert.deepEqual(ids(GOOD), [])
})

test('rule-quote: a Says found only inside a fence, or only inside the block, is a finding', () => {
  assert.deepEqual(ids(variant(R1_SAYS, '  - Says: "Ignored."')), ['rule-quote'])
  assert.deepEqual(ids(variant(R1_SAYS, '  - Says: "two child steps run at once"')), ['rule-quote'])
})
