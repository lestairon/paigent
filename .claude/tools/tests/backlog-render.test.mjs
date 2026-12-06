import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderIndex, renderSummary } from '../../core/lib/backlog-render.mjs'

const item = (meta) => ({ file: `${meta.id}.md`, meta: { title: `title ${meta.id}`, kind: 'step', ...meta }, evidence: [], decisions: [], errors: [] })
const ITEMS = [
  item({ id: 'S3', status: 'planned', order: 30 }),
  item({ id: 'K2', kind: 'criterion', status: 'open', order: 120 }),
  item({ id: 'S1', status: 'closed', order: 10 }),
  item({ id: 'K1', kind: 'criterion', status: 'met', order: 110 }),
  item({ id: 'S2', status: 'in-progress', order: 20, plan: 'docs/p.md' }),
]

test('summary: counts, current, next and open criteria', () => {
  assert.deepEqual(renderSummary(ITEMS, [], null), [
    'backlog: 3 steps (1 closed) · 2 criteria (1 met, 0 failed)',
    'current: S2 title S2 [in-progress]',
    'next: S3 title S3',
    'open criteria: K2',
  ])
})

test('summary: every step closed and nothing open', () => {
  const done = [item({ id: 'S1', status: 'closed', order: 1 }), item({ id: 'K1', kind: 'criterion', status: 'met', order: 2 })]
  assert.deepEqual(renderSummary(done, [], null), [
    'backlog: 1 steps (1 closed) · 1 criteria (1 met, 0 failed)',
    'current: none, every step is closed',
  ])
})

test('summary: a run in progress gets its own line', () => {
  const lines = renderSummary(ITEMS, [], { name: 'D1 shock', db: 'agent-world-d1-2', max_usd: 2, started: '2026-11-10T09:00Z', pid: 1 })
  assert.equal(lines[4], 'run in progress: D1 shock on agent-world-d1-2, cap $2, since 2026-11-10T09:00Z')
})

test('summary: a run marker with a worktree names it on the same line', () => {
  const lines = renderSummary(ITEMS, [], { name: 'D1 shock', db: 'aw', max_usd: 2, started: 't', pid: 1, worktree: '/r/.worktrees/x\ny' })
  assert.equal(lines.length, 5)
  assert.equal(lines[4], 'run in progress: D1 shock on aw, cap $2, since t, worktree /r/.worktrees/x y')
  const empty = renderSummary(ITEMS, [], { name: 'n', db: 'd', max_usd: 2, started: 't', pid: 1, worktree: '  ' })
  assert.equal(empty[4], 'run in progress: n on d, cap $2, since t')
})

test('summary: findings are counted, two are shown, and the whole stays within 8 lines', () => {
  const findings = Array.from({ length: 12 }, (_, i) => ({ id: `S${i}`, rule: 'missing-path', message: `m${i}` }))
  const lines = renderSummary(ITEMS, findings, { name: 'r', db: 'd', max_usd: 1, started: 't', pid: 1 })
  assert.ok(lines.length <= 8, `${lines.length} lines`)
  assert.equal(lines[5], 'errors: 12 — run node .claude/tools/backlog-check.mjs --check')
  assert.match(lines[6], /S0.*m0/)
  assert.match(lines[7], /S1.*m1/)
})

test('summary: with an unreadable item file the digest does not claim a current step or totals', () => {
  const broken = { file: 'b.md', meta: {}, evidence: [], decisions: [], errors: ['x'] }
  const closed = [item({ id: 'S1', status: 'closed', order: 1 })]
  const lines = renderSummary([...closed, broken], [{ id: 'b.md', rule: 'parse', message: 'b.md: x' }], null)
  assert.equal(lines[0], 'backlog: 1 item file unreadable — the counts and current step are unknown')
  assert.ok(!lines.some((l) => /every step is closed|^current: none/.test(l)), lines.join('\n'))
  assert.match(lines[1], /^errors: 1/)
})

test('summary: marker fields cannot add lines to the digest', () => {
  const lines = renderSummary(ITEMS, [], { name: 'a\nb\nc', db: 'd\r\ne', max_usd: 1, started: 't', pid: 9 })
  assert.equal(lines.length, 5)
  assert.equal(lines[4], 'run in progress: a b c on d e, cap $1, since t')
})

test('index: ordered by order whatever the input order, with the plan column', () => {
  const rows = renderIndex(ITEMS).split('\n').filter((l) => /^\| [SK]\d/.test(l))
  assert.deepEqual(rows.map((r) => r.split('|')[1].trim()), ['S1', 'S2', 'S3', 'K1', 'K2'])
  assert.equal(rows[1], '| S2 | step |  | step | in-progress | title S2 | docs/p.md |')
})
