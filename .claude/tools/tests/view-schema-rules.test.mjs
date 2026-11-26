import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkSchema, statusDisplay } from '../lib/view-schema.mjs'

const SCHEMA_PATH = join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-view', 'schema.json')
const shipped = () => JSON.parse(readFileSync(SCHEMA_PATH, 'utf8'))
const one = (errors, needle) => {
  assert.equal(errors.length, 1, JSON.stringify(errors))
  assert.ok(errors[0].includes(needle), `expected "${needle}", got ${JSON.stringify(errors)}`)
}

test('the shipped schema declares the three rules kinds and passes', () => {
  const s = shipped()
  assert.deepEqual(checkSchema(s), [])
  assert.deepEqual(s.kinds.rules.source, { type: 'spec-rules', field: 'spec' })
  assert.deepEqual(s.kinds['rule-group'].source, { type: 'spec-rules', field: 'group' })
  assert.deepEqual(s.kinds.rule.source, { type: 'spec-rules', field: 'rule' })
  assert.deepEqual(Object.keys(s.kinds.rules.statuses), ['rules'])
  assert.deepEqual(Object.keys(s.kinds['rule-group'].statuses), ['group'])
  assert.deepEqual(Object.keys(s.kinds.rule.statuses), ['live', 'retired'])
})

test('rule statuses display as declared', () => {
  const s = shipped()
  assert.deepEqual(statusDisplay(s, 'rule', 'retired'), { label: 'retired', icon: '◇', colour: '#6e7681' })
  assert.deepEqual(statusDisplay(s, 'rule', 'live'), { label: 'live', icon: '◆', colour: '#d2a8ff' })
  assert.deepEqual(statusDisplay(s, 'rules', 'rules'), { label: 'rules', icon: '§', colour: '#58a6ff' })
  assert.deepEqual(statusDisplay(s, 'rule-group', 'group'), { label: 'group', icon: '▤', colour: '#8b949e' })
})

test('edges is unchanged and rules.edges holds the three new ones', () => {
  const s = shipped()
  assert.deepEqual(s.edges, [
    { child: 'step', parent: 'criterion', field: 'tests' },
    { child: 'task', parent: 'step', field: 'plan' },
    { child: 'step', parent: 'step', field: 'parent' },
    { child: 'part', parent: 'step', field: 'split' },
    { child: 'outline', parent: 'part', field: 'outline' },
  ])
  assert.deepEqual(s.rules.edges, [
    { child: 'rules', parent: 'step', field: 'spec' },
    { child: 'rule-group', parent: 'rules', field: 'group' },
    { child: 'rule', parent: 'rule-group', field: 'rule' },
  ])
})

test('a schema without the rules key and the three kinds still passes', () => {
  const s = shipped()
  delete s.rules
  for (const k of ['rules', 'rule-group', 'rule']) delete s.kinds[k]
  assert.deepEqual(checkSchema(s), [])
})

test('a spec-rules kind with no rules edge is reported', () => {
  const s = shipped()
  s.rules.edges = s.rules.edges.filter((e) => e.child !== 'rule-group')
  one(checkSchema(s), "kinds.rule-group is a spec-rules kind but no rules edge's child")
  const t = shipped()
  delete t.rules
  const errors = checkSchema(t)
  assert.equal(errors.length, 3, JSON.stringify(errors))
  assert.ok(errors.every((e) => e.includes('is a spec-rules kind but no rules edge')))
})

test('a rules.edges entry naming an undeclared kind is reported with its path', () => {
  const s = shipped()
  s.rules.edges[1].parent = 'nope'
  one(checkSchema(s), 'rules.edges[1].parent')
  const t = shipped()
  t.rules.edges[0].child = 'nope'
  const errors = checkSchema(t)
  assert.ok(errors.some((e) => e.includes('rules.edges[0].child')), JSON.stringify(errors))
})

test('a rules.edges entry without a field is reported', () => {
  const s = shipped()
  s.rules.edges[2].field = ''
  one(checkSchema(s), 'rules.edges[2].field')
})

test('a non-array rules.edges is reported', () => {
  const s = shipped()
  s.rules.edges = {}
  const errors = checkSchema(s)
  assert.ok(errors.some((e) => e.includes('rules.edges must be an array')), JSON.stringify(errors))
})

test('a non-object rules value gives messages, not throws', () => {
  for (const v of [null, 3, 'x', []]) {
    const s = shipped()
    s.rules = v
    const errors = checkSchema(s)
    assert.ok(errors.some((e) => e.startsWith('rules must be an object')), JSON.stringify(errors))
  }
})

test('a non-object entry in rules.edges is reported', () => {
  const s = shipped()
  s.rules.edges.push(null)
  one(checkSchema(s), 'rules.edges[3]')
})

test('a spec-rules source without field is reported', () => {
  const s = shipped()
  delete s.kinds.rule.source.field
  one(checkSchema(s), 'kinds.rule.source.field')
})
