// Characterization tests for a lane pair (spec §8.9; plan
// docs/superpowers/plans/2026-11-26-lanes.md; step S26). They pin what
// backlog-rules already does with two in-progress children of one umbrella.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkItems } from '../../core/lib/backlog-rules.mjs'

const item = (meta, extra = {}) => ({
  file: `${meta.id ?? 'x'}.md`,
  meta: { title: 't', kind: 'step', status: 'planned', order: 1, ...meta },
  evidence: [],
  decisions: [],
  errors: [],
  ...extra,
})
const facts = ({ missing = [], onMain = [], git = true } = {}) => ({
  exists: (p) => !missing.includes(p),
  onMain: (c) => (git ? onMain.includes(c) : null),
})
const rules = (findings) => findings.map((f) => f.rule)

const PARALLEL = 'C1 ∥ C2; share .claude/backlog.md; C1 merges first'

const umbrella = (id = 'U') => item({ id, status: 'in-progress', order: 1 })
const child = (id, order, extra = {}) => item({ id, parent: 'U', status: 'in-progress', order, ...extra })

test('lanes: two in-progress children that both give parallel are admitted, the umbrella exempt', () => {
  const items = [umbrella(), child('C1', 1, { parallel: PARALLEL }), child('C2', 2, { parallel: PARALLEL })]
  assert.deepEqual(checkItems(items, facts()), [])
})

test('lanes: parallel on only one child is refused, naming both children', () => {
  const f = checkItems([umbrella(), child('C1', 1, { parallel: PARALLEL }), child('C2', 2)], facts())
  assert.deepEqual(rules(f), ['two-in-progress'])
  assert.match(f[0].message, /\bC1\b/)
  assert.match(f[0].message, /\bC2\b/)
  assert.doesNotMatch(f[0].message, /\bU\b/)
})

test('lanes: two in-progress children with no parallel are refused', () => {
  const f = checkItems([umbrella(), child('C1', 1), child('C2', 2)], facts())
  assert.deepEqual(rules(f), ['two-in-progress'])
})

test('lanes: one child in progress without parallel needs no reason while its sibling is planned', () => {
  const items = [umbrella(), child('C1', 1), child('C2', 2, { status: 'planned' })]
  assert.deepEqual(checkItems(items, facts()), [])
})

// backlog-rules does not tie parallel to siblings: whether the pair shares an
// umbrella is /step's check.
test('lanes: children of different umbrellas that both give parallel are admitted', () => {
  const items = [
    umbrella('U1'),
    umbrella('U2'),
    child('C1', 1, { parent: 'U1', parallel: PARALLEL }),
    child('C2', 2, { parent: 'U2', parallel: PARALLEL }),
  ]
  assert.deepEqual(checkItems(items, facts()), [])
})
