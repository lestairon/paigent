import { test } from 'node:test'
import assert from 'node:assert/strict'
import { backtickPaths, parseItem } from '../../core/lib/backlog-parse.mjs'

// A single-backtick code span around x.
const BT = '`'
const span = (x) => BT + x + BT
const paths = (x) => backtickPaths('see ' + span(x) + ' here')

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

test('the S15 evidence line names its review file', () => {
  const line = '- 2026-11-22 — scoped from the review (' + span('.superpowers/sdd/project-review-2026-11-22.md') + ' §6): free'
  assert.deepEqual(backtickPaths(line), ['.superpowers/sdd/project-review-2026-11-22.md'])
})

test('a :line suffix is dropped', () => {
  assert.deepEqual(paths('crates/world-core/src/events.rs:29-35'), ['crates/world-core/src/events.rs'])
  assert.deepEqual(paths('crates/lab/src/metrics.rs:23'), ['crates/lab/src/metrics.rs'])
  assert.deepEqual(paths('a/b.rs:1,4-6'), ['a/b.rs'])
})

test('an anchor and a leading ./ are dropped', () => {
  assert.deepEqual(paths('docs/a.md#part'), ['docs/a.md'])
  assert.deepEqual(paths('./docs/a.md'), ['docs/a.md'])
})

test('branch names and directories are kept for the caller to filter', () => {
  assert.deepEqual(paths('step/S16-k3-shock-rerun'), ['step/S16-k3-shock-rerun'])
  assert.deepEqual(paths('bench/results/'), ['bench/results/'])
})

test('spans that are not repo-relative paths yield nothing', () => {
  for (const x of [
    'constants.rs:231',
    'node .claude/tools/backlog-check.mjs --check',
    '/home/x/y.md',
    '~/projects/agent-world-data/x',
    'https://a.b/c',
    'file:///etc/passwd',
    '../x/y.md',
    'docs/../../x',
    'a//b',
    '<worktree>/x',
  ]) {
    assert.deepEqual(paths(x), [], x)
  }
})

test('several spans on a line: unique, in first-seen order', () => {
  const line = span('b/two.md') + ' and ' + span('a/one.md') + ' then ' + span('b/two.md')
  assert.deepEqual(backtickPaths(line), ['b/two.md', 'a/one.md'])
})

test('an unclosed backtick yields nothing', () => {
  assert.deepEqual(backtickPaths('see ' + BT + 'docs/a.md and more'), [])
})

test('a fence line yields nothing', () => {
  assert.deepEqual(backtickPaths(BT + BT + BT + 'js'), [])
})

test('parseItem keeps its shape', () => {
  const it = parseItem(SAMPLE, 'x.md')
  assert.deepEqual(Object.keys(it), ['file', 'meta', 'evidence', 'decisions', 'errors'])
  assert.ok(it.evidence.length > 0)
  for (const e of it.evidence) assert.deepEqual(Object.keys(e), ['date', 'text', 'links'])
})
