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

test('the chain is fmt, clippy, wasm32, module check, then the workspace tests', () => {
  assert.ok(
    para.includes(
      'cargo fmt --all --check && cargo clippy --workspace --all-targets -- -D warnings && cargo build -p <every pure crate> --target wasm32-unknown-unknown && <module check> && cargo test --workspace',
    ),
    'chain missing',
  )
  const at = [
    'cargo fmt --all --check',
    'cargo clippy --workspace --all-targets -- -D warnings',
    '--target wasm32-unknown-unknown',
    '<module check>',
    'cargo test --workspace',
  ].map((s) => para.indexOf(s))
  for (const i of at) assert.ok(i >= 0, 'part missing')
  for (let i = 1; i < at.length; i++) assert.ok(at[i - 1] < at[i], 'order broken at ' + i)
})

test('the chain is joined by && and says why a semicolon is wrong', () => {
  assert.ok(para.includes('a `;` hides an earlier failure'))
})

test('the -p list has one source, pure-crates.md, and no copied crate list', () => {
  assert.ok(para.includes('.claude/rules/pure-crates.md'))
  assert.ok(para.includes('paths:'))
  for (const s of ['-p world-core', '-p cognition', '-p store-rows']) {
    assert.ok(!para.includes(s), 'copied crate list: ' + s)
  }
})

test('the module check is conditional and ordered fast parts first', () => {
  assert.ok(
    para.includes(
      'cargo clippy --manifest-path module/Cargo.toml --all-targets -- -D warnings && cargo build --manifest-path module/Cargo.toml --target wasm32-unknown-unknown && cargo test --manifest-path module/Cargo.toml',
    ),
    'module chain missing',
  )
  assert.ok(para.includes('only when the plan has one'))
})

test('a step that builds no Rust runs no cargo, and only the order changes', () => {
  assert.ok(para.includes('builds no Rust'))
  assert.ok(para.includes('no cargo'))
  assert.ok(para.includes('Reorder only; run the same commands.'))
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
