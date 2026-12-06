import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addRecord, applyPlanLines, dismissRecord } from '../../core/lib/backlog-write-deferred.mjs'
import { parseDeferred } from '../../core/lib/deferred-records.mjs'

const D = '2026-11-27'
const head = (id, extra = '') => `---\nid: ${id}\ntitle: "step ${id}"\nkind: step\nstatus: closed\norder: 1\n${extra}---\n## Evidence\n- 2026-11-01 — built\n`
const rec = (id, what, state = '2026-11-01 — open', extra = []) => [`- ${id} — ${what}`, `  - from: \`a/r.md\``, '  - touches: `a/b.mjs`', `  - state: ${state}`, ...extra].join('\n')
const three = `${head('S5')}\n## Deferred\n${rec('S5-D1', 'one')}\n${rec('S5-D2', 'two')}\n${rec('S5-D3', 'three')}\n`

test('addRecord on an item with no ## Deferred adds the heading at the end and D1', () => {
  const text = head('S7')
  const r = addRecord(text, { item: 'S7', what: 'a finding', from: '.superpowers/sdd/p/branch-review.md', touches: ['a/b.mjs'], date: D })
  assert.equal(r.text, `${text}\n## Deferred\n- S7-D1 — a finding\n  - from: \`.superpowers/sdd/p/branch-review.md\`\n  - touches: \`a/b.mjs\`\n  - state: 2026-11-27 — open\n`)
  const p = parseDeferred(r.text)
  assert.deepEqual(p.problems, [])
  assert.equal(p.records.length, 1)
})

test('addRecord with D1 to D3 writes D4 after D3s last field line', () => {
  const text = `${three}\n## Notes\nx\n`
  const r = addRecord(text, { item: 'S5', what: 'four', from: 'a/r.md', touches: 'a/b.mjs', date: D })
  assert.equal(r.text, text.replace("  - state: 2026-11-01 — open\n\n## Notes", "  - state: 2026-11-01 — open\n- S5-D4 — four\n  - from: \`a/r.md\`\n  - touches: \`a/b.mjs\`\n  - state: 2026-11-27 — open\n\n## Notes"))
  const p = parseDeferred(r.text)
  assert.deepEqual(p.problems, [])
  assert.deepEqual(p.records.map((x) => x.id), ['S5-D1', 'S5-D2', 'S5-D3', 'S5-D4'])
})

test('from with and without :<line>; touches mixing paths and §; rule only when given', () => {
  const text = head('S7', 'spec: docs/spec.md\n')
  const a = addRecord(text, { item: 'S7', what: 'w', from: 'l/progress.md', line: 87, touches: ['a/b.mjs', 'c/d.mjs', '§5.12'], rule: 'deferred-format', date: D })
  const lines = a.text.split('\n')
  assert.ok(lines.includes('  - from: `l/progress.md`:87'))
  assert.ok(lines.includes('  - touches: `a/b.mjs`, `c/d.mjs`, §5.12'))
  assert.ok(lines.includes('  - rule: deferred-format'))
  const b = addRecord(text, { item: 'S7', what: 'w', from: 'l/review.md', touches: ['a/b.mjs'], date: D })
  assert.ok(b.text.split('\n').includes('  - from: `l/review.md`'))
  assert.ok(!b.text.includes('  - rule:'))
  const p = parseDeferred(a.text, { spec: 'docs/spec.md' })
  assert.deepEqual(p.problems, [])
  assert.equal(p.records[0].rule, 'deferred-format')
  assert.deepEqual(p.records[0].from, { path: 'l/progress.md', line: 87, backfill: false })
})

test('the new record has the shape of the skill example', () => {
  const text = head('S7', 'spec: docs/spec.md\n')
  const r = addRecord(text, { item: 'S7', what: 'what the finding says, one line', from: '.superpowers/sdd/p/branch-review.md', touches: ['.claude/tools/lib/deferred-rules.mjs', '§5.12'], date: D })
  const tail = r.text.slice(text.length)
  assert.equal(
    tail,
    '\n## Deferred\n- S7-D1 — what the finding says, one line\n  - from: `.superpowers/sdd/p/branch-review.md`\n  - touches: `.claude/tools/lib/deferred-rules.mjs`, §5.12\n  - state: 2026-11-27 — open\n',
  )
  assert.deepEqual(parseDeferred(r.text, { spec: 'docs/spec.md' }).problems, [])
})

test('dismissRecord writes the dismissed state, and fails on a missing or closed record', () => {
  const r = dismissRecord(three, 'S5-D2', 'fixed elsewhere', D)
  assert.equal(r.text, three.replace(`${rec('S5-D2', 'two')}`, rec('S5-D2', 'two', '2026-11-27 — dismissed (fixed elsewhere)')))
  const p = parseDeferred(r.text)
  assert.deepEqual(p.problems, [])
  assert.equal(p.records[1].state.kind, 'dismissed')
  assert.ok(dismissRecord(three, 'S5-D9', 'x', D).error)
  assert.ok(dismissRecord(r.text, 'S5-D2', 'again', D).error)
})

const plan = (lines) => `# Plan\n\n## Review Focus\n\n## Deferred records\n\n${lines.join('\n')}\n\n### Context\n\n### Task 1: x\n`
const s6 = `${head('S6')}\n## Deferred\n${rec('S6-D1', 'six', '2026-11-01 — open', ['  - left by: 2026-11-02 — S3 — not now'])}\n${rec('S6-D2', 'six two')}\n`

test('applyPlanLines sets taken states and adds left by lines across two items', () => {
  const texts = new Map([['i/S5.md', three], ['i/S6.md', s6]])
  const p = plan(['- S5-D2 — taken — Task 1', '- S5-D3 — left — not this step', '- S6-D1 — left — shares a directory'])
  const r = applyPlanLines(texts, p, 'S9', D)
  assert.equal(r.texts.get('i/S5.md'), three.replace(rec('S5-D2', 'two'), rec('S5-D2', 'two', '2026-11-27 — taken by S9')).replace(rec('S5-D3', 'three'), `${rec('S5-D3', 'three')}\n  - left by: 2026-11-27 — S9 — not this step`))
  assert.equal(
    r.texts.get('i/S6.md'),
    s6.replace('  - left by: 2026-11-02 — S3 — not now\n', '  - left by: 2026-11-02 — S3 — not now\n  - left by: 2026-11-27 — S9 — shares a directory\n'),
  )
  for (const t of r.texts.values()) assert.deepEqual(parseDeferred(t).problems, [])
  assert.equal(texts.get('i/S5.md'), three)
})

test('applyPlanLines fails, changing nothing, for a missing or already taken id; - none changes nothing', () => {
  const texts = new Map([['i/S5.md', three], ['i/S6.md', s6]])
  const missing = applyPlanLines(texts, plan(['- S5-D1 — left — x', '- S5-D9 — taken — Task 1']), 'S9', D)
  assert.match(missing.error, /S5-D9/)
  const taken = applyPlanLines(texts, plan(['- S5-D1 — taken — Task 1']), 'S9', D)
  const again = applyPlanLines(taken.texts, plan(['- S5-D2 — left — x', '- S5-D1 — taken — Task 1']), 'S9', D)
  assert.match(again.error, /S5-D1.*not open/)
  assert.equal(texts.get('i/S5.md'), three)
  const none = applyPlanLines(texts, plan(['- none']), 'S9', D)
  assert.deepEqual([...none.texts], [...texts])
})
