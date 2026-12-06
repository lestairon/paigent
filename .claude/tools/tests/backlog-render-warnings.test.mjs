import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderSummary, reportLines } from '../../core/lib/backlog-render.mjs'

const item = (meta) => ({ file: `${meta.id}.md`, meta: { title: `title ${meta.id}`, kind: 'step', ...meta }, evidence: [], decisions: [], errors: [] })
const ITEMS = [
  item({ id: 'S3', status: 'planned', order: 30 }),
  item({ id: 'K2', kind: 'criterion', status: 'open', order: 120 }),
  item({ id: 'S1', status: 'closed', order: 10 }),
  item({ id: 'K1', kind: 'criterion', status: 'met', order: 110 }),
  item({ id: 'S2', status: 'in-progress', order: 20 }),
]
const err = (i) => ({ id: `S${i}`, rule: 'missing-path', message: `m${i}` })
const warn = (i) => ({ id: `W${i}`, rule: 'duplicate-order', message: `w${i}`, level: 'warning' })
const RUN = { name: 'r', db: 'd', max_usd: 1, started: 't', pid: 1 }

test('report: errors only print as today and exit 1', () => {
  const f = [err(0), { ...err(1), level: 'error' }]
  assert.deepEqual(reportLines(f, 5), {
    lines: ['- ✗ S0: missing-path — m0', '- ✗ S1: missing-path — m1'],
    exitCode: 1,
  })
})

test('report: no findings prints the no-contradictions line and exits 0', () => {
  assert.deepEqual(reportLines([], 7), { lines: ['backlog: 7 items, no contradictions'], exitCode: 0 })
})

test('report: warnings only print as "- ! " lines, keep the no-contradictions line and exit 0', () => {
  const r = reportLines([warn(0), warn(1)], 4)
  assert.deepEqual(r, {
    lines: ['- ! W0: duplicate-order — w0', '- ! W1: duplicate-order — w1', 'backlog: 4 items, no contradictions'],
    exitCode: 0,
  })
  assert.ok(!r.lines.some((l) => l.startsWith('- ✗ ')))
})

test('report: errors print first, then warnings, and exit 1', () => {
  assert.deepEqual(reportLines([warn(0), err(0), warn(1), err(1)], 4), {
    lines: ['- ✗ S0: missing-path — m0', '- ✗ S1: missing-path — m1', '- ! W0: duplicate-order — w0', '- ! W1: duplicate-order — w1'],
    exitCode: 1,
  })
})

test('summary: warnings do not count as errors and get their own line', () => {
  const lines = renderSummary(ITEMS, [warn(0), err(0), err(1), warn(1), err(2)], null)
  assert.deepEqual(lines.slice(4), [
    'errors: 3 — run node .claude/tools/backlog-check.mjs --check',
    '  ✗ S0: missing-path — m0',
    '  ✗ S1: missing-path — m1',
    'warnings: 2 — run node .claude/tools/backlog-check.mjs --check',
  ])
  assert.ok(lines.length <= 8)
})

test('summary: warnings only show no errors line', () => {
  const lines = renderSummary(ITEMS, [warn(0)], null)
  assert.ok(!lines.some((l) => l.startsWith('errors:') || l.startsWith('  ✗')), lines.join('\n'))
  assert.equal(lines.at(-1), 'warnings: 1 — run node .claude/tools/backlog-check.mjs --check')
})

test('summary: 12 errors, 5 warnings and a run line stay within 8 lines', () => {
  const findings = [...Array.from({ length: 12 }, (_, i) => err(i)), ...Array.from({ length: 5 }, (_, i) => warn(i))]
  const lines = renderSummary(ITEMS, findings, RUN)
  assert.equal(lines.length, 8)
  assert.equal(lines[5], 'errors: 12 — run node .claude/tools/backlog-check.mjs --check')
  assert.match(lines[6], /S0.*m0/)
  assert.match(lines[7], /S1.*m1/)
})
