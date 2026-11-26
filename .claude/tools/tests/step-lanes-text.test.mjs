// Pins the /step text for lanes (spec §8.4 to §8.9; plan
// docs/superpowers/plans/2026-11-26-lanes.md, S26). Presence and placement of
// wording only; behaviour is checked by the first runs (spec §10.1).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8')
const skill = read('../../skills/step/SKILL.md')

function section(text, start, end) {
  const a = text.indexOf(start)
  if (a < 0) return ''
  const b = text.indexOf(end, a + start.length)
  return b < 0 ? '' : text.slice(a, b)
}
const flat = (s) => s.replace(/\s+/g, ' ')

const approval = flat(section(skill, '10. **Approval**', '## 3. Owner decisions'))

test('approval writes parallel: on both children of an owner-named pair', () => {
  assert.ok(approval, 'section 2.10')
  assert.ok(approval.includes('names the pair') || approval.includes('owner names'), 'the owner names the pair')
  for (const w of ['parallel:', 'files they share', 'merge order', 'both children', 'approval commit']) {
    assert.ok(approval.includes(w), w)
  }
})

test('the one-off adds parallel: to an older umbrella before the second lane starts', () => {
  for (const w of ['one-off', 'before the second lane starts', "owner's yes"]) {
    assert.ok(approval.includes(w), w)
  }
})

test('section 2 ends with the Lanes paragraph', () => {
  assert.ok(approval.includes('**Lanes.**'))
})
