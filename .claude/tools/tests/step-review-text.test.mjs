// Review text of plan 2026-11-25-orchestrator-cost-and-review-gaps (S32): found gaps are
// findings, and the branch review judges every task's reviewed summary and returns the full contract.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8')
const skill = read('../../skills/step/SKILL.md')
const rev = read('../../agents/reviewer.md')
const spec = read('../../../docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md')

function section(text, start, end) {
  const a = text.indexOf(start)
  if (a < 0) return ''
  const b = text.indexOf(end, a + start.length)
  return b < 0 ? '' : text.slice(a, b)
}
const flat = (s) => s.replace(/\s+/g, ' ')

test('the Summary check makes a gap in the own deliverable a finding', () => {
  const p = flat(section(rev, '**Summary check.**', '~~~text'))
  assert.ok(p, '**Summary check.** paragraph')
  for (const w of ['found:', 'own deliverable', 'also a finding']) assert.ok(p.includes(w), w)
  assert.ok(p.indexOf('also a finding') < p.indexOf('You never edit'), 'before You never edit')
})

test('reviewer.md has a Branch review paragraph before Marker', () => {
  const p = flat(section(rev, '**Branch review.**', '**Marker.**'))
  assert.ok(p, '**Branch review.** before **Marker.**')
  for (const w of ['task-<N>-review.md', 'found:', 'open:', 'resolved', 'deferred', 'branch-review.md', '## Summary']) {
    assert.ok(p.includes(w), w)
  }
})

test('section 4 item 2 passes the implementer summary', () => {
  const sec4 = flat(section(skill, '## 4. Tasks', '## 5.'))
  const itemTwo = section(sec4, '2. Spawn', '3. `changes_requested`')
  assert.ok(itemTwo, 'item 2')
  assert.ok(itemTwo.includes('## Summary'))
})

test('section 5 item 1 asks the branch review for the full contract', () => {
  const sec5 = flat(section(skill, '## 5. Whole-branch review', '## 6.'))
  const itemOne = section(sec5, '1. `review-package', '2. If the range')
  assert.ok(itemOne, 'item 1')
  for (const w of ['verdict', 'full_check', 'critical', 'important', 'minor', 'pinned_values_unplanned', 'fault', 'summary',
    'ledger directory', '**Branch review.**', '<ledger>/.markers/rev-branch-0.done', '**Spawn and wait.**']) {
    assert.ok(itemOne.includes(w), w)
  }
})

test('spec 5.5 and 5.3 carry the rules', () => {
  const s55 = flat(section(spec, '### 5.5', '### 5.6'))
  assert.ok(s55.includes('own deliverable'))
  const where = flat(section(spec, '### 5.3', '### 5.4'))
  const w = where.slice(where.indexOf('Where:'))
  assert.ok(w.includes('branch review') && w.includes('full_check'), w)
  assert.ok(w.includes('fault') && w.includes('summary'), w)
})

test('the reviewer contract carries amend', () => {
  const lines = rev.split('\n').filter((l) => l.startsWith('output-contract:'))
  assert.deepEqual(lines, ['output-contract: verdict (approved | changes_requested), full_check (EXIT=<n> | not run), critical, important, minor, pinned_values_unplanned, fault (input | context | unit | —), amend (none | T<K>: <what>), summary'])
})
