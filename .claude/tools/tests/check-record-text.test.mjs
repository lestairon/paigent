// Pins S65's check-record wording in the reviewer, implementer and /step skill text (owner ruling 2026-11-30).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const REVIEWER = readFileSync(new URL('../../agents/reviewer.md', import.meta.url), 'utf8')
const IMPLEMENTER = readFileSync(new URL('../../agents/implementer.md', import.meta.url), 'utf8')
const SKILL = readFileSync(new URL('../../skills/step/SKILL.md', import.meta.url), 'utf8')

function between(text, start, end) {
  const a = text.indexOf(start)
  if (a < 0) return ''
  const b = text.indexOf(end, a + start.length)
  return b < 0 ? '' : text.slice(a, b)
}
const flat = (s) => s.replace(/\s+/g, ' ')

test('reviewer.md verifies a check record and says when it may not', () => {
  for (const w of ['check-record.mjs verify', 'branch review or a fix-wave re-review', 'verified check record']) {
    assert.ok(REVIEWER.includes(w), w)
  }
})

test('implementer.md writes a check record from the traced run', () => {
  for (const w of ['check-record.mjs write', 'echo TREE=$(node .claude/tools/check-record.mjs key) && ( PS4="+trace> "; set -x;']) {
    assert.ok(IMPLEMENTER.includes(w), w)
  }
})

test('SKILL.md Hard checks keeps the gate and names check-record.mjs verify', () => {
  const hard = flat(between(SKILL, '**Hard checks.**', '**Model, on every spawn.**'))
  assert.ok(hard, '**Hard checks.** paragraph')
  for (const w of ['always blocks', 'scoped re-review', 'branch review', 'fix-wave re-review', 'check-record.mjs verify']) {
    assert.ok(hard.includes(w), w)
  }
})
