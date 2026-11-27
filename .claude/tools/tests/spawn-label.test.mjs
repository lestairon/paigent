import { test } from 'node:test'
import assert from 'node:assert/strict'
import { KINDS, STEP_KINDS, parseLabel, classifySpawn } from '../lib/spawn-label.mjs'

test('constants list the kinds', () => {
  assert.deepEqual(KINDS, ['implement', 'review', 'fix', 're-review', 'saboteur', 'plan', 'branch-review', 'branch-fix', 'branch-re-review', 'other'])
  assert.deepEqual(STEP_KINDS, ['plan', 'branch-review', 'branch-fix', 'branch-re-review'])
})

test('parseLabel reads the fixed task forms', () => {
  assert.deepEqual(parseLabel('S35 T3 implement'), { step: 'S35', task: 3, kind: 'implement', round: null })
  assert.deepEqual(parseLabel('S35 T3 review'), { step: 'S35', task: 3, kind: 'review', round: null })
  assert.deepEqual(parseLabel('S35 T3 fix 2'), { step: 'S35', task: 3, kind: 'fix', round: 2 })
  assert.deepEqual(parseLabel('S35 T3 re-review 2'), { step: 'S35', task: 3, kind: 're-review', round: 2 })
  assert.deepEqual(parseLabel('S35 T3 saboteur'), { step: 'S35', task: 3, kind: 'saboteur', round: null })
  assert.deepEqual(parseLabel('  S35 T3 implement  '), { step: 'S35', task: 3, kind: 'implement', round: null })
})

test('parseLabel reads the fixed step forms', () => {
  assert.deepEqual(parseLabel('S35 plan'), { step: 'S35', task: null, kind: 'plan', round: null })
  assert.deepEqual(parseLabel('S35 branch review'), { step: 'S35', task: null, kind: 'branch-review', round: null })
  assert.deepEqual(parseLabel('S35 branch fix 1'), { step: 'S35', task: null, kind: 'branch-fix', round: 1 })
  assert.deepEqual(parseLabel('S35 branch re-review 1'), { step: 'S35', task: null, kind: 'branch-re-review', round: 1 })
})

test('parseLabel reads the lane forms as other', () => {
  assert.deepEqual(parseLabel('S35 lanes measure'), { step: 'S35', task: null, kind: 'other', round: null })
  assert.deepEqual(parseLabel('S35 catch-up 2'), { step: 'S35', task: null, kind: 'other', round: null })
  assert.deepEqual(parseLabel('S35 catch-up 2 review'), { step: 'S35', task: null, kind: 'other', round: null })
})

test('parseLabel refuses anything else', () => {
  for (const s of ['S35 T3 Implement', 'S35 T3 implement extra', 'T3 implement', 'S35  T3 implement', 's35 T3 implement', 'S35 T3 fix x', 'S35 plan 1 2', '', 'S35 lanes', 'S35 T3 plan'])
    assert.equal(parseLabel(s), null, s)
  for (const v of [null, undefined, 5, {}, []]) assert.equal(parseLabel(v), null)
})

test('classifySpawn takes a fixed label first', () => {
  assert.deepEqual(classifySpawn({ description: 'S35 T3 fix 2', agentType: 'implementer' }), { step: 'S35', task: 3, kind: 'fix', labelled: true })
  assert.deepEqual(classifySpawn({ description: 'S35 branch re-review 1', agentType: 'reviewer' }), { step: 'S35', task: null, kind: 'branch-re-review', labelled: true })
  for (const d of ['S35 lanes measure', 'S35 catch-up 2', 'S35 catch-up 2 review'])
    assert.deepEqual(classifySpawn({ description: d, agentType: 'reviewer' }), { step: 'S35', task: null, kind: 'other', labelled: true })
})

test('classifySpawn falls back to the study classifier on older labels', () => {
  assert.deepEqual(classifySpawn({ description: 'S35 T3 Implement', agentType: 'implementer' }), { step: 'S35', task: 3, kind: 'implement', labelled: false })
  assert.deepEqual(classifySpawn({ description: 'S35 T3 implement extra', agentType: 'implementer' }), { step: 'S35', task: 3, kind: 'implement', labelled: false })
  assert.deepEqual(classifySpawn({ description: 'T3 implement', agentType: 'implementer' }), { step: '', task: 3, kind: 'implement', labelled: false })
  assert.deepEqual(classifySpawn({ description: 'S48 Task 2 implementer', agentType: 'implementer' }), { step: 'S48', task: 2, kind: 'implement', labelled: false })
  // 'S48 T2 re-review' is itself in the fixed form, so it is labelled; an older word order is not.
  assert.deepEqual(classifySpawn({ description: 'S48 T2 re-review', agentType: 'reviewer' }), { step: 'S48', task: 2, kind: 're-review', labelled: true })
  assert.deepEqual(classifySpawn({ description: 'S48 re-review of T2', agentType: 'reviewer' }), { step: 'S48', task: 2, kind: 're-review', labelled: false })
  assert.deepEqual(classifySpawn({ description: 'plan S48', agentType: 'planner' }), { step: 'S48', task: null, kind: 'plan', labelled: false })
  assert.deepEqual(classifySpawn({ description: 'S32 branch review', agentType: 'reviewer' }), { step: 'S32', task: null, kind: 'branch-review', labelled: true })
  assert.deepEqual(classifySpawn({ description: 'branch review of S32', agentType: 'reviewer' }), { step: 'S32', task: null, kind: 'branch-review', labelled: false })
  assert.deepEqual(classifySpawn({ description: 'S48 T5 answerer', agentType: 'general-purpose' }), { step: 'S48', task: 5, kind: 'other', labelled: false })
})

test('classifySpawn maps the study kinds', () => {
  const k = (description, agentType) => classifySpawn({ description, agentType }).kind
  assert.equal(k('S20 branch fix wave 1', 'implementer'), 'branch-fix')
  assert.equal(k('S20 branch fix wave review', 'reviewer'), 'branch-re-review')
  assert.equal(k('S20 T1 saboteur check', 'saboteur'), 'saboteur')
  assert.equal(k('S20 T1 review try 2', 'reviewer'), 're-review')
  assert.equal(k('S20 T1 repair', 'implementer'), 'other')
  assert.equal(k('S20 T1 fix round 2', 'implementer'), 'fix')
  assert.equal(k('S20 T1 review', 'reviewer'), 'review')
  assert.equal(k('S20 T1 judge', 'reviewer'), 'other')
})

test('classifySpawn never throws', () => {
  const none = { step: '', task: null, kind: 'other', labelled: false }
  for (const v of [null, undefined, 5, 'x', [], {}, { description: 5, agentType: {} }, { description: null }])
    assert.deepEqual(classifySpawn(v), none)
})
