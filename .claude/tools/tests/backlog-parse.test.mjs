import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseItem } from '../../core/lib/backlog-parse.mjs'

const SAMPLE = `---
id: S6
title: "D1 retry fixes"
kind: step
status: closed
order: 60
spec: docs/superpowers/specs/2026-11-08-v0-e-world-substance-design.md
plan: docs/superpowers/plans/2026-11-09-d1-retry-fixes.md
commit: 7b7e408
tests: [K3]
---
## Evidence
- 2026-11-10 — final re-review approved ([ledger](.superpowers/sdd/2026-11-09-d1-retry-fixes/final-rereview.md))

## Decisions
- 2026-11-09 — owner — persona context cap ceiling set to 3,500.
- 2026-11-10 — ruling — money event-only wake cap parked. Cost if wrong: one agent's money brain misses a storm reaction.

## Open questions
None.
`

test('parses frontmatter, evidence links and decisions', () => {
  const it = parseItem(SAMPLE, 'x.md')
  assert.deepEqual(it.errors, [])
  assert.equal(it.file, 'x.md')
  assert.equal(it.meta.id, 'S6')
  assert.equal(it.meta.title, 'D1 retry fixes')
  assert.equal(it.meta.order, 60)
  assert.equal(it.meta.commit, '7b7e408')
  assert.deepEqual(it.meta.tests, ['K3'])
  assert.equal(it.evidence.length, 1)
  assert.equal(it.evidence[0].date, '2026-11-10')
  assert.deepEqual(it.evidence[0].links, ['.superpowers/sdd/2026-11-09-d1-retry-fixes/final-rereview.md'])
  assert.deepEqual(it.decisions.map(d => d.who), ['owner', 'ruling'])
  assert.equal(it.decisions[0].date, '2026-11-09')
  assert.match(it.decisions[1].text, /Cost if wrong/)
})

test('unterminated frontmatter is an error, not a throw', () => {
  const it = parseItem('---\nid: S1\n', 'x.md')
  assert.match(it.errors[0], /frontmatter/)
})

test('a file with no frontmatter at all is an error', () => {
  assert.match(parseItem('## Evidence\n', 'x.md').errors[0], /frontmatter/)
})

test('a missing required key is named', () => {
  const it = parseItem('---\nid: S1\ntitle: "t"\nkind: step\nstatus: planned\n---\n', 'x.md')
  assert.match(it.errors[0], /order/)
})

test('a non-integer order is an error', () => {
  const it = parseItem('---\nid: S1\ntitle: "t"\nkind: step\nstatus: planned\norder: soon\n---\n', 'x.md')
  assert.match(it.errors[0], /order/)
})

test('a frontmatter line that is not key: value is an error', () => {
  const it = parseItem('---\nid: S1\ntitle: "t"\nkind: step\nstatus: planned\norder: 1\n  - nested\n---\n', 'x.md')
  assert.match(it.errors[0], /line 7/)
})

test('a decision line without owner|ruling is an error', () => {
  const text = '---\nid: S1\ntitle: "t"\nkind: step\nstatus: planned\norder: 1\n---\n## Decisions\n- 2026-11-10 — someone — x\n'
  assert.match(parseItem(text, 'x.md').errors[0], /owner.*ruling/)
})

test('an evidence line without a leading date is an error', () => {
  const text = '---\nid: S1\ntitle: "t"\nkind: step\nstatus: planned\norder: 1\n---\n## Evidence\n- it went fine\n'
  assert.match(parseItem(text, 'x.md').errors[0], /date/)
})

test('an empty inline list parses to an empty array', () => {
  const it = parseItem('---\nid: S1\ntitle: "t"\nkind: step\nstatus: planned\norder: 1\ntests: []\n---\n', 'x.md')
  assert.deepEqual(it.errors, [])
  assert.deepEqual(it.meta.tests, [])
})

const HEAD = '---\nid: S1\ntitle: "t"\nkind: step\nstatus: planned\norder: 1\n'

test('a duplicated key is an error, not last-one-wins', () => {
  assert.match(parseItem(`${HEAD}status: closed\n---\n`, 'x.md').errors[0], /duplicate key: status/)
})

test('tests must be an inline list', () => {
  assert.match(parseItem(`${HEAD}tests: K2\n---\n`, 'x.md').errors[0], /tests must be an inline list/)
})

test('a scalar key may not be a list', () => {
  assert.match(parseItem(`${HEAD}commit: [a, b]\n---\n`, 'x.md').errors[0], /commit must be a single value/)
})

test('depends parses as an inline list', () => {
  const it = parseItem(SAMPLE.replace('tests: [K3]', 'tests: [K3]\ndepends: [F2, agent-world:S90]'), 'x.md')
  assert.deepEqual(it.errors, [])
  assert.deepEqual(it.meta.depends, ['F2', 'agent-world:S90'])
})

test('depends as a scalar is the list error', () => {
  const it = parseItem(SAMPLE.replace('tests: [K3]', 'tests: [K3]\ndepends: F2'), 'x.md')
  assert.ok(it.errors.includes('depends must be an inline list, e.g. [F2, agent-world:S90]'))
})
