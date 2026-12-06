import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const collapse = (s) => s.replace(/\s+/g, ' ')
const raw = readFileSync(join(ROOT, '.claude/agents/planner.md'), 'utf8')
const planner = collapse(raw)

// Same shape as the helper in step-unit-text.test.mjs, copied so this file
// does not re-run that file's tests (S28-D2).
function section(text, start, end) {
  const a = text.indexOf(start)
  if (a < 0) return ''
  const b = text.indexOf(end, a + start.length)
  return b < 0 ? '' : text.slice(a, b)
}

const para = section(planner, '**Full check.**', '**What validate-plan checks.**')

test('the Full check marker appears once, between Plan format and What validate-plan checks', () => {
  assert.equal(raw.split('**Full check.**').length - 1, 1)
  const plan = planner.indexOf('**Plan format.**')
  const full = planner.indexOf('**Full check.**')
  const validate = planner.indexOf('**What validate-plan checks.**')
  assert.ok(plan >= 0 && plan < full && full < validate, 'marker out of place')
  assert.ok(para.length > 0, 'section found')
})

test('the chain is one && chain, fast parts first, tests last, and says why a semicolon is wrong', () => {
  assert.ok(para.includes('one `&&` chain'))
  assert.ok(para.includes('a `;` hides an earlier failure'))
  assert.ok(para.includes('fast parts first and tests last'))
  assert.ok(para.includes('`backlog-check`'))
  assert.ok(para.includes('`validate-plan`'))
})

test('the commands run as written, with no project-specific chain', () => {
  assert.ok(para.includes('Run these commands as written; add no flag.'))
  assert.ok(!para.includes('Reorder only'))
  for (const w of ['cargo', 'pure-crates.md', '-p world-core', 'module check', 'nextest']) {
    assert.ok(!para.includes(w), 'not ' + w)
  }
})

test('the Plan format list points to the paragraph after it', () => {
  assert.ok(
    planner.includes(
      '(including the full check to run before each commit, in the order the paragraph after this list gives)',
    ),
  )
})

test('no chain in planner.md starts with the tests', () => {
  assert.ok(!planner.includes('cargo test --workspace &&'))
})
