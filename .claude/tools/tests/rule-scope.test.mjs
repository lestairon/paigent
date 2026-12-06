import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { partCovers, rulesInScope } from '../../core/lib/rule-scope.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
// Fixture (F2): agent-world framework-extraction-point:docs/superpowers/plans/2026-11-24-pipeline-from-studies-split.md, bytes unchanged.
const SPLIT = join(HERE, 'fixtures', 'rules-compat', 'plans', '2026-11-24-pipeline-from-studies-split.md')

const rule = (id, section, retired = null) => ({ id, section, retired })

test('partCovers on the real pipeline split: S29 covers §6, S99 is no part', () => {
  const text = readFileSync(SPLIT, 'utf8')
  assert.deepEqual(partCovers(text, 'S29'), ['6'])
  assert.equal(partCovers(text, 'S99'), null)
})

test('partCovers on null or non-string text gives null', () => {
  assert.equal(partCovers(null, 'S29'), null)
  assert.equal(partCovers(undefined, 'S29'), null)
  assert.equal(partCovers(42, 'S29'), null)
})

test('partCovers takes the first part that becomes the id', () => {
  const text = [
    '# X Split Proposal',
    '',
    '## Parts',
    '',
    '### P1: One',
    '**Covers:** §2, §4.1',
    '**Becomes:** C1',
    '',
    '### P2: Two',
    '**Covers:** §3',
    '**Becomes:** C1',
    '',
    '### P3: Three',
    '**Covers:** §5',
    '**Becomes:** —',
    '',
  ].join('\n')
  assert.deepEqual(partCovers(text, 'C1'), ['2', '4.1'])
  assert.equal(partCovers(text, 'C3'), null)
})

test('rulesInScope with covers [6] keeps a rule in 6.4', () => {
  assert.deepEqual(rulesInScope([rule('R1', '6.4')], ['6']).map((r) => r.id), ['R1'])
})

test('rulesInScope with covers [5.1] drops a rule in 5.12 and keeps one in 5.1', () => {
  const rules = [rule('R1', '5.12'), rule('R2', '5.1')]
  assert.deepEqual(rulesInScope(rules, ['5.1']).map((r) => r.id), ['R2'])
})

test('rulesInScope drops retired rules and rules with no section', () => {
  const rules = [rule('R1', '6.1'), rule('R2', '6.2', { date: '2026-12-01', reason: 'gone' }), rule('R3', null)]
  assert.deepEqual(rulesInScope(rules, ['6']).map((r) => r.id), ['R1'])
})

test('rulesInScope with null covers keeps every live rule', () => {
  const rules = [rule('R1', '2.1'), rule('R2', '3.1'), rule('R3', '3.2', { date: '2026-12-01', reason: 'gone' }), rule('R4', null)]
  assert.deepEqual(rulesInScope(rules, null).map((r) => r.id), ['R1', 'R2', 'R4'])
})

test('rulesInScope on a non-array rules gives []', () => {
  assert.deepEqual(rulesInScope(null, ['6']), [])
  assert.deepEqual(rulesInScope(undefined, null), [])
})
