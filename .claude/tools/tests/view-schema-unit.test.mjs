import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkSchema } from '../lib/view-schema.mjs'

const SCHEMA_PATH = join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-view', 'schema.json')
const shipped = () => JSON.parse(readFileSync(SCHEMA_PATH, 'utf8'))
const one = (errors, needle) => {
  assert.equal(errors.length, 1, JSON.stringify(errors))
  assert.ok(errors[0].includes(needle), `expected "${needle}", got ${JSON.stringify(errors)}`)
}

test('the shipped schema declares unit and deferred and passes', () => {
  const s = shipped()
  assert.deepEqual(s.unit, { source: { type: 'unit-record' }, kinds: ['criterion', 'step', 'part', 'outline', 'task'] })
  assert.deepEqual(s.deferred, { id: 'deferred', title: 'Deferred' })
  assert.deepEqual(checkSchema(s), [])
})

test('a schema without unit and deferred still passes', () => {
  const s = shipped()
  delete s.unit
  delete s.deferred
  assert.deepEqual(checkSchema(s), [])
})

test('a unit source type other than unit-record is reported', () => {
  const s = shipped()
  s.unit.source.type = 'items'
  one(checkSchema(s), 'unit.source.type')
})

test('an empty unit.kinds is reported', () => {
  const s = shipped()
  s.unit.kinds = []
  one(checkSchema(s), 'unit.kinds')
})

test('an undeclared kind in unit.kinds is reported with its index', () => {
  const s = shipped()
  s.unit.kinds = ['step', 'idea']
  one(checkSchema(s), 'unit.kinds[1]')
})

test('a deferred with an empty title is reported', () => {
  const s = shipped()
  s.deferred.title = ''
  one(checkSchema(s), 'deferred.title')
})

test('a deferred id equal to the unlinked id is reported', () => {
  const s = shipped()
  s.deferred.id = s.unlinked.id
  one(checkSchema(s), 'deferred.id')
})

test('non-object unit and deferred values give messages, not throws', () => {
  for (const v of [null, 3, 'x', []]) {
    const s = shipped()
    s.unit = v
    s.deferred = v
    const errors = checkSchema(s)
    assert.ok(errors.some((e) => e.startsWith('unit')), JSON.stringify(errors))
    assert.ok(errors.some((e) => e.startsWith('deferred')), JSON.stringify(errors))
  }
})
