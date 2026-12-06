import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseItem } from '../../core/lib/backlog-parse.mjs'
import { parseDeferred } from '../../core/lib/deferred-records.mjs'
import { buildTree } from '../lib/view-tree.mjs'

const SCHEMA = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-view', 'schema.json'), 'utf8'),
)

const text = ({ id, kind, status, order, extra = '' }) =>
  `---\nid: ${id}\ntitle: "${kind} ${id}"\nkind: ${kind}\nstatus: ${status}\norder: ${order}\n${extra}---\n## Evidence\n\n## Decisions\n`
const entry = (fields) => ({ item: parseItem(text(fields), `.claude/backlog/items/${fields.id}.md`), root: 'main', flight: null })
const items = () => [
  entry({ id: 'K1', kind: 'criterion', status: 'open', order: 100 }),
  entry({ id: 'S1', kind: 'step', status: 'planned', order: 1, extra: 'tests: [K1]\n' }),
  entry({ id: 'S2', kind: 'step', status: 'planned', order: 2 }),
]
const DEFERRED = [
  '## Deferred',
  '- S1-D1 — a finding',
  '  - from: `lib/a.mjs`',
  '  - touches: `lib/a.mjs`',
  '  - state: 2026-11-25 — open',
  '- S1-D2 — a closed one',
  '  - from: `lib/a.mjs`',
  '  - touches: `lib/a.mjs`',
  '  - state: 2026-11-25 — taken by S2',
  '',
].join('\n')
const records = () => parseDeferred(DEFERRED).records.map((r) => ({ ...r, root: 'main', file: '.claude/backlog/items/S1.md' }))
const build = (more = {}) => buildTree({ schema: SCHEMA, items: items(), plans: new Map(), ledgers: new Map(), ...more })

test('buildTree: with open records the Deferred node is the first root and its ids are in nodes', () => {
  const { roots, nodes } = build({ records: records() })
  assert.deepEqual(roots.map((r) => r.id), ['deferred', 'K1', 'unlinked'])
  assert.deepEqual(roots[0].badges, [{ type: 'count', text: '1 open' }])
  assert.deepEqual(nodes.get('deferred'), { id: 'deferred', kind: 'deferred' })
  assert.deepEqual(nodes.get('deferred/path:lib/'), { id: 'deferred/path:lib/', kind: 'deferred-group' })
  assert.deepEqual(nodes.get('deferred/path:lib//S1-D1'), { id: 'deferred/path:lib//S1-D1', kind: 'record', root: 'main', recordId: 'S1-D1', item: 'S1' })
  assert.ok(nodes.has('K1') && nodes.has('S1') && nodes.has('S2') && nodes.has('unlinked'))
})

test('buildTree: records omitted gives the same roots and nodes as before (S17 agreement holds)', () => {
  const plain = build()
  for (const more of [{ records: [] }, { records: records().filter((r) => r.state.kind !== 'open') }]) {
    const got = build(more)
    assert.deepEqual(got.roots, plain.roots)
    assert.deepEqual(got.nodes, plain.nodes)
  }
  assert.deepEqual(plain.roots.map((r) => r.id), ['K1', 'unlinked'])
})

test('buildTree: a schema without deferred ignores records', () => {
  const { deferred, ...schema } = SCHEMA
  assert.ok(deferred)
  const plain = buildTree({ schema, items: items(), plans: new Map(), ledgers: new Map() })
  const got = buildTree({ schema, items: items(), plans: new Map(), ledgers: new Map(), records: records() })
  assert.deepEqual(got.roots, plain.roots)
  assert.deepEqual(got.nodes, plain.nodes)
})
