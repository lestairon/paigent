import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderSummary } from '../../core/lib/backlog-render.mjs'

const item = (meta) => ({ file: `${meta.id}.md`, meta: { title: `title ${meta.id}`, kind: 'step', ...meta }, evidence: [], decisions: [], errors: [] })
const ITEMS = [item({ id: 'S1', status: 'closed', order: 10 }), item({ id: 'S2', status: 'in-progress', order: 20 }), item({ id: 'S3', status: 'planned', order: 30 })]
const err = (i) => ({ id: `S${i}`, rule: 'missing-path', message: `m${i}` })
const warn = (i) => ({ id: `W${i}`, rule: 'duplicate-order', message: `w${i}`, level: 'warning' })
const RUN = { name: 'r', db: 'd', max_usd: 1, started: 't', pid: 1 }
const base = renderSummary(ITEMS, [], null)

test('current only', () => {
  const l = renderSummary(ITEMS, [], null, (id) => (id === 'S2' ? 'did x' : null))
  assert.equal(l[1], base[1] + ' · last: did x')
  assert.equal(l[2], base[2])
})
test('both lines', () => {
  const l = renderSummary(ITEMS, [], null, (id) => 'h' + id)
  assert.equal(l[1], base[1] + ' · last: hS2')
  assert.equal(l[2], base[2] + ' · last: hS3')
})
test('150 chars cut to 100 with ellipsis', () => {
  const l = renderSummary(ITEMS, [], null, () => 'a'.repeat(150))
  assert.equal(l[1], base[1] + ' · last: ' + 'a'.repeat(99) + '…')
  assert.equal(renderSummary(ITEMS, [], null, () => 'b'.repeat(100))[1], base[1] + ' · last: ' + 'b'.repeat(100))
})
test('newlines flattened', () => {
  assert.equal(renderSummary(ITEMS, [], null, () => 'a\n b\n')[1], base[1] + ' · last: a b')
})
test('throwing or non-string historyOf is ignored', () => {
  assert.deepEqual(renderSummary(ITEMS, [], null, () => { throw new Error('x') }), base)
  assert.deepEqual(renderSummary(ITEMS, [], null, () => 5), base)
})
test('cap of 8 lines and error lines unchanged', () => {
  const f = [...Array.from({ length: 12 }, (_, i) => err(i)), ...Array.from({ length: 5 }, (_, i) => warn(i))]
  const a = renderSummary(ITEMS, f, RUN)
  const b = renderSummary(ITEMS, f, RUN, () => 'h')
  assert.equal(b.length, 8)
  assert.deepEqual(b.slice(3), a.slice(3))
})
test('three-argument call equals null historyOf', () => {
  assert.deepEqual(renderSummary(ITEMS, [], RUN), renderSummary(ITEMS, [], RUN, () => null))
})
