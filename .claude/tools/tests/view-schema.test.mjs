import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkSchema, statusDisplay } from '../lib/view-schema.mjs'

const SCHEMA_PATH = join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-view', 'schema.json')
const shipped = () => JSON.parse(readFileSync(SCHEMA_PATH, 'utf8'))
const mutated = (fn) => {
  const s = shipped()
  fn(s)
  return checkSchema(s)
}
const hasMessage = (errors, needle) =>
  assert.ok(errors.some((e) => e.includes(needle)), `expected a message containing "${needle}", got ${JSON.stringify(errors)}`)

test('the shipped schema is valid', () => {
  assert.deepEqual(checkSchema(shipped()), [])
})

test('the shipped statuses are the ones backlog-rules accepts', () => {
  const s = shipped()
  assert.deepEqual(Object.keys(s.kinds.step.statuses), ['planned', 'in-progress', 'built', 'closed'])
  assert.deepEqual(Object.keys(s.kinds.criterion.statuses), ['open', 'met', 'failed'])
})

test('checkSchema never throws on any JSON value', () => {
  for (const v of [null, [], 0, 'x', true, {}, { kinds: null }, { version: 1, kinds: [] }]) {
    const errors = checkSchema(v)
    assert.ok(Array.isArray(errors) && errors.length > 0, JSON.stringify(v))
  }
})

test('version other than 1', () => {
  hasMessage(mutated((s) => { s.version = 2 }), 'version must be 1')
})

test('no kinds', () => {
  hasMessage(mutated((s) => { delete s.kinds }), 'kinds must be')
})

test('unknown source type', () => {
  hasMessage(mutated((s) => { s.kinds.step.source.type = 'files' }), 'kinds.step.source.type')
})

test('items source without kind', () => {
  hasMessage(mutated((s) => { delete s.kinds.step.source.kind }), 'kinds.step.source.kind')
})

test('missing fields.id', () => {
  hasMessage(mutated((s) => { delete s.kinds.criterion.fields.id }), 'kinds.criterion.fields.id')
})

test('empty statuses', () => {
  hasMessage(mutated((s) => { s.kinds.task.statuses = {} }), 'kinds.task.statuses')
})

test('a status without icon', () => {
  hasMessage(mutated((s) => { delete s.kinds.step.statuses.built.icon }), 'kinds.step.statuses.built.icon')
})

test('a colour that is not #rrggbb', () => {
  hasMessage(mutated((s) => { s.kinds.step.statuses.closed.colour = 'red' }), 'kinds.step.statuses.closed.colour must be #rrggbb')
})

test('an edge naming an undeclared kind', () => {
  hasMessage(mutated((s) => { s.edges[0].parent = 'epic' }), 'edges[0].parent')
})

test('roots naming a plan-tasks kind', () => {
  hasMessage(mutated((s) => { s.roots = 'task' }), 'roots')
})

test('a links value outside the known link types', () => {
  hasMessage(mutated((s) => { s.links.step.push('wiki') }), 'links.step[5]')
})

test('a plan-tasks kind that is no edge\'s child', () => {
  hasMessage(mutated((s) => { s.edges = s.edges.filter((e) => e.child !== 'task') }), 'kinds.task')
})

test('statusDisplay for a declared status', () => {
  assert.deepEqual(statusDisplay(shipped(), 'step', 'in-progress'), { label: 'in progress', icon: '◐', colour: '#58a6ff' })
})

test('statusDisplay for an undeclared status, kind or missing status', () => {
  const s = shipped()
  assert.deepEqual(statusDisplay(s, 'step', 'weird'), { label: 'weird', icon: '?', colour: '#8b949e' })
  assert.deepEqual(statusDisplay(s, 'epic', 'open'), { label: 'open', icon: '?', colour: '#8b949e' })
  assert.deepEqual(statusDisplay(s, 'step', undefined), { label: '?', icon: '?', colour: '#8b949e' })
  assert.deepEqual(statusDisplay(s, 'step', 'constructor'), { label: 'constructor', icon: '?', colour: '#8b949e' })
})
