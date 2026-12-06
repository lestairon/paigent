import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderSummary } from '../../core/lib/backlog-render.mjs'

const item = (meta, extra = {}) => ({
  file: `${meta.id ?? 'x'}.md`,
  meta: { title: 't', kind: 'step', status: 'planned', order: 1, ...meta },
  evidence: [],
  decisions: [],
  errors: [],
  ...extra,
})
const lines = (items) => renderSummary(items, [], null)

test('a busy umbrella is skipped: its children are current and next', () => {
  const out = lines([
    item({ id: 'S9', order: 75, status: 'in-progress' }),
    item({ id: 'S19', order: 76, status: 'in-progress', parent: 'S9' }),
    item({ id: 'S20', order: 77, status: 'planned', parent: 'S9' }),
  ])
  assert.equal(out[1], 'current: S9 › S19 t [in-progress]')
  assert.equal(out[2], 'next: S9 › S20 t')
})

test('an umbrella whose children are all closed is current again', () => {
  const out = lines([
    item({ id: 'S9', order: 75, status: 'in-progress' }),
    item({ id: 'S19', order: 76, status: 'closed', commit: 'abc1234', parent: 'S9' }),
    item({ id: 'S20', order: 77, status: 'closed', commit: 'def5678', parent: 'S9' }),
  ])
  assert.equal(out[1], 'current: S9 t [in-progress]')
})

test('without parents the lowest unclosed step is current', () => {
  const out = lines([
    item({ id: 'S1', order: 1, status: 'closed', commit: 'abc1234' }),
    item({ id: 'S2', order: 2, status: 'in-progress' }),
    item({ id: 'S3', order: 3, status: 'planned' }),
  ])
  assert.equal(out[1], 'current: S2 t [in-progress]')
  assert.equal(out[2], 'next: S3 t')
})
