import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseItem } from '../../core/lib/backlog-parse.mjs'
import { buildTree } from '../lib/view-tree.mjs'

const SCHEMA = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-view', 'schema.json'), 'utf8'),
)
const item = (id, kind, status, order, extra = '') =>
  ({
    item: parseItem(
      `---\nid: ${id}\ntitle: "${id}"\nkind: ${kind}\nstatus: ${status}\norder: ${order}\n${extra}---\n## Evidence\n\n## Decisions\n`,
      `.claude/backlog/items/${id}.md`,
    ),
    root: 'main',
    flight: null,
  })
const find = (roots, id) => {
  for (const n of roots) {
    if (n.id === id) return n
    const hit = find(n.children, id)
    if (hit) return hit
  }
  return null
}

test('outline tasks of a dropped part are dropped; others stay proposed', () => {
  const parts = [
    { n: 1, title: 'A', dependsOn: [], estimate: null, becomes: { kind: 'pending' }, outline: ['a'] },
    { n: 2, title: 'B', dependsOn: [], estimate: null, becomes: { kind: 'dropped', reason: 'x' }, outline: ['b'] },
  ]
  const proposals = new Map([['S9', { path: 'docs/p.md', version: 1, parts, changed: new Set() }]])
  const { roots } = buildTree({
    schema: SCHEMA,
    items: [item('K1', 'criterion', 'open', 100), item('S9', 'step', 'in-progress', 9, 'tests: [K1]\nsplit: docs/p.md\n')],
    plans: new Map(),
    ledgers: new Map(),
    proposals,
  })
  assert.equal(find(roots, 'S9/P2/1').status, 'dropped')
  assert.equal(find(roots, 'S9/P2/1').display.icon, '✕')
  assert.equal(find(roots, 'S9/P1/1').status, 'proposed')
})
