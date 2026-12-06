// Deferred records under ## Deferred: the grammar of plan 2026-11-25-deferred-records (S25).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseDeferred } from '../../core/lib/deferred-records.mjs'
import { loadRecords } from '../../core/lib/backlog-load.mjs'
import { parseItem } from '../../core/lib/backlog-parse.mjs'

const SPEC = 'docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md'

const EXAMPLE = [
  '## Deferred', // 1
  '- S18-D1 — `split:` is not checked to be a file', // 2
  '  - from: `.superpowers/sdd/2026-11-24-split-during-planning/branch-review.md`', // 3
  '  - touches: `.claude/tools/lib/backlog-rules.mjs`, §5.10', // 4
  '  - rule: R4', // 5
  '  - state: 2026-11-25 — open', // 6
  '  - left by: 2026-11-26 — S26 — touches only the rules module\'s split checks', // 7
  '- S18-D2 — usage string omits --split', // 8
  '  - from: back-fill — `.superpowers/sdd/2026-11-24-split-during-planning/progress.md`:53', // 9
  '  - touches: unknown', // 10
  '  - state: 2026-11-25 — dismissed (fixed in S21)', // 11
].join('\n')

test('the grammar example parses to two records, every field', () => {
  const { records, problems } = parseDeferred(EXAMPLE, { spec: SPEC })
  assert.deepEqual(problems, [])
  assert.equal(records.length, 2)
  assert.deepEqual(records[0], {
    id: 'S18-D1',
    item: 'S18',
    n: 1,
    what: '`split:` is not checked to be a file',
    line: 2,
    from: { path: '.superpowers/sdd/2026-11-24-split-during-planning/branch-review.md', line: null, backfill: false },
    touches: { paths: ['.claude/tools/lib/backlog-rules.mjs'], sections: [{ spec: SPEC, section: '§5.10' }], unknown: false },
    rule: 'R4',
    state: { date: '2026-11-25', kind: 'open', by: null, reason: null },
    leftBy: [{ date: '2026-11-26', by: 'S26', reason: "touches only the rules module's split checks" }],
  })
  assert.equal(records[0].leftBy.length, 1)
  assert.deepEqual(records[1], {
    id: 'S18-D2',
    item: 'S18',
    n: 2,
    what: 'usage string omits --split',
    line: 8,
    from: { path: '.superpowers/sdd/2026-11-24-split-during-planning/progress.md', line: 53, backfill: true },
    touches: { paths: [], sections: [], unknown: true },
    rule: null,
    state: { date: '2026-11-25', kind: 'dismissed', by: null, reason: 'fixed in S21' },
    leftBy: [],
  })
})

const rec = (fields, head = '- S5-D1 — a finding') => ['## Deferred', head, ...fields].join('\n')
const GOOD_FROM = '  - from: `.superpowers/sdd/x/progress.md`'
const GOOD_TOUCHES = '  - touches: `.claude/tools/lib/`'
const GOOD_STATE = '  - state: 2026-11-25 — open'
const good = (over = {}) => {
  const f = { from: GOOD_FROM, touches: GOOD_TOUCHES, state: GOOD_STATE, ...over }
  return [f.from, f.touches, f.rule, f.state, f.extra].filter((x) => x !== undefined)
}

test('taken by gives kind taken and by', () => {
  const { records, problems } = parseDeferred(rec(good({ state: '  - state: 2026-11-25 — taken by S26' })))
  assert.deepEqual(problems, [])
  assert.deepEqual(records[0].state, { date: '2026-11-25', kind: 'taken', by: 'S26', reason: null })
})

test('no ## Deferred gives nothing; the section stops at the next ## heading', () => {
  assert.deepEqual(parseDeferred('# Title\n\n## Evidence\n- 2026-11-25 — x\n'), { records: [], problems: [] })
  const text = [rec(good()), '', '## Scope', '- S5-D2 — not read', '- whatever'].join('\n')
  const { records, problems } = parseDeferred(text)
  assert.deepEqual(problems, [])
  assert.deepEqual(records.map((r) => r.id), ['S5-D1'])
})

const CASES = [
  ['a hyphen instead of the em dash', rec(good(), '- S5-D1 - a finding'), 2],
  ['D0', rec(good(), '- S5-D0 — a finding'), 2],
  ['a field before any record', ['## Deferred', GOOD_FROM].join('\n'), 2],
  ['an unknown key', rec(good({ extra: '  - owner: me' })), 6],
  ['a three-space indent', rec(good({ extra: '   - left by: 2026-11-26 — S26 — why' })), 6],
  ['a missing state', rec(good({ state: undefined })), 2],
  ['a repeated touches', rec(good({ extra: GOOD_TOUCHES })), 6],
  ['a from path starting /', rec(good({ from: '  - from: `/etc/passwd`' })), 3],
  ['a from path with ..', rec(good({ from: '  - from: `a/../b.md`' })), 3],
  ['an unbackticked touches path', rec(good({ touches: '  - touches: .claude/tools/lib/x.mjs' })), 4],
  ['a section with no spec given', rec(good({ touches: '  - touches: §5.10' })), 4],
  ['touches: unknown on a non-back-fill record', rec(good({ touches: '  - touches: unknown' })), 4],
  ['touches: unknown, §5', rec(good({ from: '  - from: back-fill — `a/progress.md`:3', touches: '  - touches: unknown, §5' })), 4],
  ['an empty touches', rec(good({ touches: '  - touches: ' })), 4],
  ['a bad rule', rec(good({ rule: '  - rule: R 4' })), 5],
  ['a bad state', rec(good({ state: '  - state: 2026-11-25 — closed' })), 5],
  ['a dismissed with an empty reason', rec(good({ state: '  - state: 2026-11-25 — dismissed ()' })), 5],
  ['a bad left by (missing reason)', rec(good({ extra: '  - left by: 2026-11-26 — S26' })), 6],
  ['a fence line inside the section', rec(good({ extra: '```text' })), 6],
]

for (const [name, text, line] of CASES) {
  test(`fails: ${name}`, () => {
    const { records, problems } = parseDeferred(text, name === 'touches: unknown, §5' ? { spec: SPEC } : {})
    assert.equal(problems.length, 1, JSON.stringify(problems))
    assert.equal(problems[0].line, line)
    assert.equal(typeof problems[0].message, 'string')
    assert.deepEqual(records, [], name)
  })
}

test('the case texts differ from a good record only by the bad line', () => {
  assert.deepEqual(parseDeferred(rec(good())).problems, [])
  assert.deepEqual(parseDeferred(rec(good({ rule: '  - rule: R4.a-1_x' }))).problems, [])
  assert.deepEqual(parseDeferred(rec(good({ touches: '  - touches: §5', from: GOOD_FROM })), { spec: SPEC }).records[0].touches.sections, [{ spec: SPEC, section: '§5' }])
})

test('a fence line before any record is one problem; the record after it stands', () => {
  const { records, problems } = parseDeferred(['## Deferred', '~~~text', ...rec(good()).split('\n').slice(1)].join('\n'))
  assert.deepEqual(problems.map((p) => p.line), [2])
  assert.deepEqual(records.map((r) => r.id), ['S5-D1'])
})

test('a good record after a bad one is still returned', () => {
  const text = [rec(good({ state: '  - state: nope' })), '- S5-D2 — second', ...good()].join('\n')
  const { records, problems } = parseDeferred(text)
  assert.equal(problems.length, 1)
  assert.deepEqual(records.map((r) => r.id), ['S5-D2'])
})

test('CRLF parses like LF; odd input never throws', () => {
  assert.deepEqual(parseDeferred(EXAMPLE.replace(/\n/g, '\r\n'), { spec: SPEC }), parseDeferred(EXAMPLE, { spec: SPEC }))
  assert.deepEqual(parseDeferred(undefined), { records: [], problems: [] })
  assert.deepEqual(parseDeferred(''), { records: [], problems: [] })
  assert.deepEqual(parseDeferred('## Deferred'), { records: [], problems: [] })
  assert.doesNotThrow(() => parseDeferred(null, null))
})

const item = (id, extra = '') => `---\nid: ${id}\ntitle: t\nkind: step\nstatus: planned\norder: 1\nspec: ${SPEC}\n---\n\n## Evidence\n\n## Decisions\n${extra}`

test('loadRecords: one entry per item file, in file order', () => {
  const root = mkdtempSync(join(tmpdir(), 'deferred-records-'))
  const dir = join(root, '.claude', 'backlog', 'items')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'S2-b.md'), item('S2'))
  writeFileSync(join(dir, 'S1-a.md'), item('S1', `\n## Deferred\n- S1-D1 — x\n${GOOD_FROM}\n  - touches: §5.1\n${GOOD_STATE}\n`))
  const out = loadRecords(root)
  assert.deepEqual(out.map((e) => [e.file, e.id, e.spec, e.status]), [
    ['.claude/backlog/items/S1-a.md', 'S1', SPEC, 'planned'],
    ['.claude/backlog/items/S2-b.md', 'S2', SPEC, 'planned'],
  ])
  assert.deepEqual(out[0].records.map((r) => r.id), ['S1-D1'])
  assert.deepEqual(out[0].records[0].touches.sections, [{ spec: SPEC, section: '§5.1' }])
  assert.deepEqual(out[0].problems, [])
  assert.deepEqual(out[1].records, [])
  assert.deepEqual(loadRecords(mkdtempSync(join(tmpdir(), 'deferred-records-empty-'))), [])
})

test('a malformed record never reaches parseItem errors', () => {
  const text = item('S3', '\n## Deferred\n- S3-D1 - bad dash\n  - touches: nonsense\n')
  assert.deepEqual(parseItem(text, 'x.md').errors, [])
  assert.equal(parseDeferred(text).problems.length, 1)
})
