// deferredFindings: the backlog-check rules on ## Deferred records (S25).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseDeferred } from '../../core/lib/deferred-records.mjs'
import { parseItem } from '../../core/lib/backlog-parse.mjs'
import { deferredFindings } from '../../core/lib/deferred-rules.mjs'

const head = (id, kind, status) =>
  `---\nid: ${id}\ntitle: "${id}"\nkind: ${kind}\nstatus: ${status}\norder: 1\n---\n## Evidence\n\n## Decisions\n`
const record = (id, { from = '`.superpowers/sdd/x/progress.md`', state = '2026-11-25 — open', left = [] } = {}) => [
  `- ${id} — a finding`,
  `  - from: ${from}`,
  '  - touches: `.claude/tools/lib/`',
  `  - state: ${state}`,
  ...left.map((by) => `  - left by: 2026-11-26 — ${by} — not its area`),
]
// One item file: frontmatter, then ## Deferred with the given record lines.
const itemText = (id, kind, status, lines = []) => head(id, kind, status) + (lines.length ? `\n## Deferred\n${lines.join('\n')}\n` : '')

// files: [{ id, kind?, status?, lines?, text? }] → { loaded, items } as loadRecords and loadItems give them.
function build(files) {
  const items = []
  const loaded = []
  for (const f of files) {
    const file = `.claude/backlog/items/${f.id}.md`
    const text = f.text ?? itemText(f.id, f.kind ?? 'step', f.status ?? 'built', f.lines ?? [])
    const it = parseItem(text, file)
    items.push(it)
    const { records, problems } = parseDeferred(text, { spec: it.meta.spec })
    loaded.push({ file, id: it.meta.id, spec: it.meta.spec, status: it.meta.status, records, problems })
  }
  return { loaded, items }
}
const yes = { exists: () => true }
const run = (files, facts = yes) => {
  const { loaded, items } = build(files)
  return deferredFindings(loaded, items, facts)
}
const rules = (fs) => fs.map((f) => f.rule)

test('a well-formed set of records gives no finding', () => {
  const fs = run([
    { id: 'S18', lines: [...record('S18-D1', { left: ['S20'] }), ...record('S18-D2', { state: '2026-11-25 — taken by S20' })] },
    { id: 'S20', status: 'planned' },
  ])
  assert.deepEqual(fs, [])
})

test('deferred-id: a record whose prefix is not its item', () => {
  const fs = run([{ id: 'S18', lines: record('S19-D1') }, { id: 'S19' }])
  assert.deepEqual(rules(fs), ['deferred-id'])
  assert.equal(fs[0].id, 'S18')
  assert.match(fs[0].message, /S19-D1/)
})

test('deferred-id: an id on two items is reported once, naming both files', () => {
  const fs = run([{ id: 'S18', lines: record('S18-D1') }, { id: 'S19', lines: [...record('S19-D1'), ...record('S18-D1')] }])
  const dup = fs.filter((f) => f.rule === 'deferred-id' && /more than once/.test(f.message))
  assert.equal(dup.length, 1)
  assert.match(dup[0].message, /\.claude\/backlog\/items\/S18\.md/)
  assert.match(dup[0].message, /\.claude\/backlog\/items\/S19\.md/)
})

test('deferred-id: a gap in D1..Dn names the missing number', () => {
  const fs = run([{ id: 'S18', lines: [...record('S18-D1'), ...record('S18-D3')] }])
  assert.deepEqual(rules(fs), ['deferred-id'])
  assert.match(fs[0].message, /D2/)
  assert.match(fs[0].message, /records are dismissed, never deleted/)
})

test('no gap finding when the middle record is present but malformed', () => {
  const bad = ['- S18-D2 — a finding', '  - from: `.superpowers/sdd/x/progress.md`', '  - state: 2026-11-25 — open']
  const fs = run([{ id: 'S18', lines: [...record('S18-D1'), ...bad, ...record('S18-D3')] }])
  assert.deepEqual(rules(fs), ['deferred-format'])
})

test('deferred-format: one finding per problem, file:line: message', () => {
  const bad = ['- S18-D1 — a finding', '  - from: `.superpowers/sdd/x/progress.md`', '  - touches: unknown', '  - state: someday']
  const fs = run([{ id: 'S18', lines: bad }])
  assert.ok(fs.length >= 1)
  for (const f of fs) {
    assert.equal(f.rule, 'deferred-format')
    assert.equal(f.id, 'S18')
    assert.match(f.message, /^\.claude\/backlog\/items\/S18\.md:\d+: /)
  }
  assert.match(fs[0].message, /^\.claude\/backlog\/items\/S18\.md:\d+: S18-D1: state:/)
})

test('deferred-taken-by: no such item', () => {
  const fs = run([{ id: 'S18', lines: record('S18-D1', { state: '2026-11-25 — taken by S99' }) }])
  assert.deepEqual(rules(fs), ['deferred-taken-by'])
  assert.match(fs[0].message, /S99/)
})

test('deferred-taken-by: the taker is not a step', () => {
  const fs = run([
    { id: 'S18', lines: record('S18-D1', { state: '2026-11-25 — taken by K1' }) },
    { id: 'K1', kind: 'criterion', status: 'met' },
  ])
  assert.deepEqual(rules(fs), ['deferred-taken-by'])
  assert.match(fs[0].message, /K1/)
})

test('deferred-left-by: no such item', () => {
  const fs = run([{ id: 'S18', lines: record('S18-D1', { left: ['S99'] }) }])
  assert.deepEqual(rules(fs), ['deferred-left-by'])
  assert.match(fs[0].message, /S99/)
})

test('deferred-left-by: the leaver is not a step', () => {
  const fs = run([{ id: 'S18', lines: record('S18-D1', { left: ['K1'] }) }, { id: 'K1', kind: 'criterion', status: 'met' }])
  assert.deepEqual(rules(fs), ['deferred-left-by'])
})

test('deferred-from: the from path does not exist', () => {
  const fs = run([{ id: 'S18', lines: record('S18-D1') }], { exists: (p) => p !== '.superpowers/sdd/x/progress.md' })
  assert.deepEqual(rules(fs), ['deferred-from'])
  assert.match(fs[0].message, /\.superpowers\/sdd\/x\/progress\.md/)
})

const leavers = (statuses) => statuses.map((status, i) => ({ id: `S${30 + i}`, status }))

test('deferred-stale: three closed leavers warn', () => {
  const fs = run([{ id: 'S18', lines: record('S18-D1', { left: ['S30', 'S31', 'S32'] }) }, ...leavers(['closed', 'closed', 'closed'])])
  assert.deepEqual(rules(fs), ['deferred-stale'])
  assert.equal(fs[0].level, 'warning')
  assert.equal(fs[0].id, 'S18')
  assert.equal(fs[0].message, 'S18-D1 is open and was left by S30, S31, S32; take it or dismiss it')
})

test('deferred-stale: two closed and one built leaver do not warn', () => {
  const fs = run([{ id: 'S18', lines: record('S18-D1', { left: ['S30', 'S31', 'S32'] }) }, ...leavers(['closed', 'closed', 'built'])])
  assert.deepEqual(fs, [])
})

test('deferred-stale: one closed leaver three times does not warn', () => {
  const fs = run([{ id: 'S18', lines: record('S18-D1', { left: ['S30', 'S30', 'S30'] }) }, ...leavers(['closed'])])
  assert.deepEqual(fs, [])
})

test('deferred-stale: a dismissed record does not warn', () => {
  const fs = run([
    { id: 'S18', lines: record('S18-D1', { state: '2026-11-25 — dismissed (fixed)', left: ['S30', 'S31', 'S32'] }) },
    ...leavers(['closed', 'closed', 'closed']),
  ])
  assert.deepEqual(fs, [])
})

test('only deferred-stale carries a level', () => {
  const bad = ['- S18-D4 — x', '  - from: `a/b`']
  const fs = run(
    [
      { id: 'S18', lines: [...record('S19-D1'), ...record('S18-D1', { state: '2026-11-25 — taken by S99', left: ['S98'] }), ...record('S18-D3'), ...bad] },
      { id: 'S20', lines: [...record('S20-D1', { left: ['S30', 'S31', 'S32'] })] },
      ...leavers(['closed', 'closed', 'closed']),
    ],
    { exists: () => false },
  )
  const seen = new Set(rules(fs))
  for (const r of ['deferred-format', 'deferred-id', 'deferred-taken-by', 'deferred-left-by', 'deferred-from', 'deferred-stale']) assert.ok(seen.has(r), r)
  for (const f of fs) {
    if (f.rule === 'deferred-stale') assert.equal(f.level, 'warning')
    else assert.equal('level' in f, false, f.rule)
  }
})

test('an item with a frontmatter error yields no deferred finding', () => {
  const text = `---\nid: S18\ntitle: "S18"\nkind: step\nstatus: built\n---\n## Deferred\n${['- S18-D2 — x', '  - from: nope'].join('\n')}\n`
  const fs = run([{ id: 'S18', text }])
  assert.deepEqual(fs, [])
})
