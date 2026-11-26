// Context pack builder for a child step's planner (S28, D7; plan 2026-11-26-read-ahead, Task 6).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { specSectionText, decisionsOf, buildContextPack } from '../lib/context-pack.mjs'

const FENCE = '~~~'
const spec = [
  '# Spec',
  '',
  '## 1. Intent',
  '',
  'intent body',
  '',
  '## 3. Constraints',
  '',
  'constraint body',
  '',
  '## 8. Two',
  '',
  'eight body',
  '',
  '### 8.1 A',
  '',
  'a body',
  '',
  '### 8.2 B',
  '',
  'b body',
  FENCE + 'text',
  '## 9. Fake',
  FENCE,
  'b tail',
  '',
  '### 8.3 C',
  '',
  'c body',
  '',
  '## 9. Real',
  '',
  'nine body',
  '',
].join('\n')

const proposal = (becomes2, covers2 = '§8.2, §9') => [
  '# Two Split Proposal',
  '',
  '**Backlog item:** S90',
  '**Spec:** docs/spec.md',
  '**Version:** 1',
  '',
  '## Why split',
  '',
  'because',
  '',
  '## Parts',
  '',
  '### P1: First',
  '',
  '**Covers:** §1',
  '**Depends on:** none',
  '**Tasks (estimate):** 1',
  '**Responsibility:** first thing',
  '**Rule check:** fine',
  '**Becomes:** S98',
  '**Task outline:**',
  '- one',
  '',
  '### P2: Second part',
  '',
  '**Covers:** ' + covers2,
  '**Depends on:** P1',
  '**Tasks (estimate):** 2',
  '**Responsibility:** second thing done',
  '**Rule check:** no economy code',
  '**Becomes:** ' + becomes2,
  '**Task outline:**',
  '- outline entry alpha',
  '- outline entry beta',
  '',
  '## Coverage',
  '',
  '- §1 — P1',
  '',
  '### Context',
  '',
  'context line one',
  '#### sub heading kept',
  'context line two',
  '',
].join('\n')

const item = (id, decisions) => ['---', 'id: ' + id, '---', '## Evidence', '- e', '', '## Decisions', '', ...decisions, '', '## Scope', 'x'].join('\n')
const itemText = item('S99', ['- 2026-11-26 — owner — item decision one'])
const parentText = item('S90', ['- 2026-11-25 — owner — parent decision one', '- 2026-11-25 — owner — parent decision two'])

const siblingPlan = [
  '# Sib plan',
  '',
  '### Task 1: one',
  '',
  '**Files:**',
  '- Create: `a/one.mjs`',
  '- Modify: `b/two.md`',
  '',
  '- [ ] Commit.',
  '',
  '### Task 2: two',
  '',
  '**Files:**',
  '- Modify: `b/two.md`',
  '- Create: `c/three.mjs`',
  '',
  '- [ ] Commit.',
].join('\n')
const progress = ['## Cost', '', 'x', '', '## Summary', 'did: built the thing', 'found: a gap', 'differs: none', 'open: none', 'safe: none', '', '## History', '- 2026-11-26 x'].join('\n')

const base = {
  itemId: 'S99',
  itemText,
  parentId: 'S90',
  parentText,
  proposalPath: 'docs/split.md',
  proposalText: proposal('S99'),
  specPath: 'docs/spec.md',
  specText: spec,
  siblings: [],
}
const lines = (t) => t.split('\n')

test('specSectionText cuts at the next heading of the same or a higher level, outside fences', () => {
  const s82 = specSectionText(spec, '8.2')
  assert.ok(s82.startsWith('### 8.2 B'))
  assert.ok(s82.includes('## 9. Fake'), 'the fenced heading is kept')
  assert.ok(s82.includes('b tail'))
  assert.ok(!s82.includes('### 8.3'))
  assert.ok(!s82.includes('c body'))
  const s9 = specSectionText(spec, '9')
  assert.ok(s9.startsWith('## 9. Real'))
  assert.ok(s9.includes('nine body'))
  const s8 = specSectionText(spec, '8')
  assert.ok(s8.startsWith('## 8. Two') && s8.includes('### 8.3 C') && !s8.includes('## 9. Real'))
  assert.equal(specSectionText(spec, '7'), null)
  assert.equal(specSectionText(spec, ''), null)
  assert.equal(specSectionText(undefined, '8'), null)
})

test('decisionsOf reads the ## Decisions lines, trimmed of blank edges', () => {
  assert.deepEqual(decisionsOf(parentText), ['- 2026-11-25 — owner — parent decision one', '- 2026-11-25 — owner — parent decision two'])
  assert.deepEqual(decisionsOf('## Evidence\n- x'), [])
  assert.deepEqual(decisionsOf(null), [])
})

test('the pack opens with its title and the pasted ids, then the part and the decisions', () => {
  const r = buildContextPack(base)
  assert.equal(r.ok, true)
  const l = lines(r.text)
  assert.equal(l[0], '# Context pack: S99 (S90 P2)')
  assert.equal(l[1], 'Pasted spec sections: §3, §8.2, §9')
  for (const s of ['Second part', '**Covers:** §8.2, §9', '**Depends on:** P1', '**Responsibility:** second thing done', '**Rule check:** no economy code', '- outline entry alpha', '- outline entry beta']) {
    assert.ok(r.text.includes(s), s)
  }
  const d99 = l.indexOf('## Decisions (S99)')
  const d90 = l.indexOf('## Decisions (S90)')
  assert.ok(d99 > 0 && d90 > d99)
  assert.ok(l.indexOf('- 2026-11-26 — owner — item decision one') > d99)
  assert.ok(l.indexOf('- 2026-11-25 — owner — parent decision two') > d90)
})

test('the pack pastes the covered and Constraints sections whole and lists the other headings', () => {
  const r = buildContextPack(base)
  for (const id of ['8.2', '9', '3']) assert.ok(r.text.includes(specSectionText(spec, id).trimEnd()), id)
  const l = lines(r.text)
  const other = l.indexOf('## Other spec sections')
  const ctx = l.indexOf('## Proposal context')
  assert.ok(other > 0 && ctx > other)
  assert.deepEqual(l.slice(other + 1, ctx).filter((x) => x !== ''), ['- §1 Intent', '- §8 Two', '- §8.1 A', '- §8.3 C'])
  assert.ok(!r.text.includes('intent body'))
  assert.ok(!r.text.includes('a body'))
  assert.ok(!r.text.includes('c body'))
  const order = ['## Part', '## Decisions (S99)', '## Decisions (S90)', '## Spec sections', '## Other spec sections', '## Proposal context', '## Closed siblings'].map((h) => l.indexOf(h))
  assert.ok(order.every((x, i) => x > 0 && (i === 0 || x > order[i - 1])), String(order))
  const spec3 = l.indexOf('## 3. Constraints')
  const spec82 = l.indexOf('### 8.2 B')
  const spec9 = l.indexOf('## 9. Real')
  assert.ok(spec3 < spec82 && spec82 < spec9, 'spec order')
  assert.equal(l[l.length - 2], 'Read this pack first; open the spec (docs/spec.md) or a sibling plan only for what it does not carry.')
})

test('the proposal context is pasted under ## Proposal context', () => {
  const l = lines(buildContextPack(base).text)
  const at = l.indexOf('## Proposal context')
  const sib = l.indexOf('## Closed siblings')
  assert.deepEqual(l.slice(at + 1, sib).filter((x) => x !== ''), ['context line one', '#### sub heading kept', 'context line two'])
})

test('a covered top-level id pastes its sub-sections once and lists none of them under Other', () => {
  const r = buildContextPack({ ...base, proposalText: proposal('S99', '§8, §8.2') })
  assert.equal(r.ok, true)
  const l = lines(r.text)
  assert.ok(l.includes('Pasted spec sections: §3, §8'), r.text)
  assert.equal(l.filter((x) => x === '## 8. Two').length, 1)
  assert.equal(l.filter((x) => x === '### 8.2 B').length, 1)
  assert.ok(l.includes('### 8.1 A') && l.includes('### 8.3 C'))
  const other = l.indexOf('## Other spec sections')
  const ctx = l.indexOf('## Proposal context')
  assert.deepEqual(l.slice(other + 1, ctx).filter((x) => x !== ''), ['- §1 Intent', '- §9 Real'])
})

test('a heading repeated in the spec is pasted and listed once', () => {
  const dup = spec + '\n## 9. Real\n\nsecond nine\n\n## 1. Intent\n'
  const l = lines(buildContextPack({ ...base, specText: dup }).text)
  assert.equal(l[1], 'Pasted spec sections: §3, §8.2, §9')
  assert.equal(l.filter((x) => x === '## 9. Real').length, 1)
  assert.equal(l.filter((x) => x === '- §1 Intent').length, 1)
})

test('siblings give their reviewed summary and plan files, or summary: not recorded', () => {
  const r = buildContextPack({
    ...base,
    siblings: [
      { id: 'S97', title: 'Earlier', plan: 'docs/p97.md', progressText: progress, planText: siblingPlan },
      { id: 'S98', title: 'First', plan: 'docs/p98.md', progressText: null, planText: null },
    ],
  })
  const l = lines(r.text)
  const at = l.indexOf('## Closed siblings')
  const s97 = l.indexOf('### S97: Earlier')
  const s98 = l.indexOf('### S98: First')
  assert.ok(at < s97 && s97 < s98)
  const block97 = l.slice(s97, s98)
  for (const x of ['plan: docs/p97.md', 'did: built the thing', 'found: a gap', 'differs: none', 'open: none', 'safe: none']) assert.ok(block97.includes(x), x)
  assert.ok(block97.includes('files: `a/one.mjs`, `b/two.md`, `c/three.mjs`'), block97.join('\n'))
  const block98 = l.slice(s98, s98 + 5)
  assert.ok(block98.includes('summary: not recorded'))
  assert.ok(block98.includes('plan: docs/p98.md'))
})

test('no sibling gives - none', () => {
  const l = lines(buildContextPack(base).text)
  const at = l.indexOf('## Closed siblings')
  assert.deepEqual(l.slice(at + 1).filter((x) => x !== '')[0], '- none')
})

test('no part becomes the item: not ok, with the reason', () => {
  assert.deepEqual(buildContextPack({ ...base, proposalText: proposal('—') }), { ok: false, reason: 'no part becomes S99' })
})

test('any input reads as empty and never throws', () => {
  for (const v of [undefined, null, 7]) {
    const input = {}
    for (const k of Object.keys(base)) input[k] = v
    const r = buildContextPack(input)
    assert.equal(typeof r, 'object')
    assert.equal(r.ok, false)
  }
  for (const v of [undefined, null, 7, 'x']) assert.equal(typeof buildContextPack(v), 'object')
  const r = buildContextPack({ ...base, siblings: [null, 3, { id: 5, progressText: 9, planText: {} }] })
  assert.equal(r.ok, true)
  assert.equal(typeof specSectionText(7, 8), 'object')
  assert.deepEqual(decisionsOf(42), [])
})
