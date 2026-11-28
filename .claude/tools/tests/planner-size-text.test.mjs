import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const collapse = (s) => s.replace(/\s+/g, ' ')
const planner = collapse(readFileSync(join(ROOT, '.claude/agents/planner.md'), 'utf8'))
const spec = collapse(
  readFileSync(join(ROOT, 'docs/superpowers/specs/2026-11-24-split-during-planning-design.md'), 'utf8'),
)

// Same shape as the helper in step-unit-text.test.mjs, copied so this file
// does not re-run that file's tests (S28-D2).
function section(text, start, end) {
  const a = text.indexOf(start)
  if (a < 0) return ''
  const b = text.indexOf(end, a + start.length)
  return b < 0 ? '' : text.slice(a, b)
}

const split = section(planner, '**Plan or split.**', '**Task size.**')
const size = section(planner, '**Task size.**', '**Plan format.**')
const revision = section(planner, '**Plan revision.**', '**Run safety.**')

test('planner.md holds no numeric task or step target', () => {
  for (const s of [
    'median 8',
    '5–10',
    '5-10',
    'about 10 tasks',
    'about 4 tasks',
    'one review could not hold',
    'more than one review can hold',
  ]) {
    assert.ok(!planner.includes(s), 'planner.md still contains: ' + s)
  }
})

test('Plan or split gives scope-only clauses', () => {
  assert.ok(split.length > 0, 'section found')
  for (const s of [
    'work outside this step needs one part on `main` before the rest is ready',
    'could not merge or be judged on its own',
    'size alone never splits a step',
  ]) {
    assert.ok(split.includes(s), 'missing: ' + s)
  }
  for (const s of ['must merge before another can start', 'too big']) {
    assert.ok(!split.includes(s), 'still contains: ' + s)
  }
})

test('Task size holds the merge rule, batching, the Apart form and no count', () => {
  assert.ok(size.length > 0, 'section found')
  for (const s of [
    'reject one side and approve the other',
    'same test file',
    'same kind',
    'no Rust',
    'one kind of change',
    'one implementer and one review',
    'a reason to look, not a reason to merge',
    '**Apart:** <reason>',
    'apart-reason',
    'Never size a plan to a count',
  ]) {
    assert.ok(size.includes(s), 'missing: ' + s)
  }
})

test('Plan revision asks an appended task for an Apart line', () => {
  assert.ok(revision.length > 0, 'section found')
  assert.ok(revision.includes('**Apart:**'))
})

test('the S18 spec retires the 5–10 task titles anchor and keeps the struck mark', () => {
  assert.ok(!spec.includes('the 5–10 task titles'))
  assert.ok(spec.includes("~~each child step's plan has 5–10 tasks;~~"))
})
