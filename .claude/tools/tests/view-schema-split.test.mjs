import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkSchema, statusDisplay } from '../lib/view-schema.mjs'

const SCHEMA_PATH = join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-view', 'schema.json')
const shipped = () => JSON.parse(readFileSync(SCHEMA_PATH, 'utf8'))
const hasMessage = (errors, needle) =>
  assert.ok(errors.some((e) => e.includes(needle)), `expected "${needle}", got ${JSON.stringify(errors)}`)

test('the shipped schema with split kinds is valid', () => {
  assert.deepEqual(checkSchema(shipped()), [])
})

test('part and outline kinds and the three edges are declared', () => {
  const s = shipped()
  assert.deepEqual(s.kinds.part.source, { type: 'split-parts', field: 'split' })
  assert.deepEqual(s.kinds.outline.source, { type: 'split-parts', field: 'outline' })
  assert.deepEqual(s.edges.slice(2), [
    { child: 'step', parent: 'step', field: 'parent' },
    { child: 'part', parent: 'step', field: 'split' },
    { child: 'outline', parent: 'part', field: 'outline' },
  ])
})

test('statusDisplay returns the declared display for a dropped part', () => {
  assert.deepEqual(statusDisplay(shipped(), 'part', 'dropped'), { label: 'dropped', icon: '✕', colour: '#6e7681' })
})

test('a split-parts kind that is no edge child is reported', () => {
  const s = shipped()
  s.edges = s.edges.filter((e) => e.child !== 'outline')
  hasMessage(checkSchema(s), "kinds.outline is a split-parts kind but no edge's child")
})

test('a split-parts source without a field is reported', () => {
  const s = shipped()
  delete s.kinds.part.source.field
  hasMessage(checkSchema(s), 'kinds.part.source.field')
})

test('the first edge and the step links are unchanged', () => {
  const s = shipped()
  assert.deepEqual(s.edges[0], { child: 'step', parent: 'criterion', field: 'tests' })
  assert.equal(s.links.step.length, 5)
})
