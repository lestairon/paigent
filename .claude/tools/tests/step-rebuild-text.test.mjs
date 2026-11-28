// S40 Task 7: the step skill writes the Task lines and Attempts rows through `ledger … rebuild`.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const skill = readFileSync(new URL('../../skills/step/SKILL.md', import.meta.url), 'utf8')
const flat = (s) => s.replace(/\s+/g, ' ')

// The paragraph that opens with head (at the start of a paragraph, not an inline mention), up to the next blank line
// or, when end is given, up to the paragraph that opens with end.
function para(head, end = null) {
  const a = skill.indexOf('\n\n' + head)
  if (a < 0) return ''
  const from = a + 2
  const b = skill.indexOf(end === null ? '\n\n' : '\n\n' + end, from + head.length)
  return b < 0 ? '' : skill.slice(from, b)
}

test('Backlog writes names rebuild in the op list and in the running-script sentence', () => {
  const p = para('**Backlog writes.**')
  assert.ok(p, 'paragraph present')
  const line = p.split('\n').find((l) => l.startsWith('- `ledger <dir> init'))
  assert.ok(line, 'ledger op line')
  assert.ok(line.includes('rebuild'), 'rebuild on the ledger line')
  assert.ok(flat(line).includes('only for a ledger from before the reviewer\'s pass lines'))
  const at = flat(p).indexOf('Make each write inside the script')
  assert.ok(at >= 0)
  const sentence = flat(p).slice(at, flat(p).indexOf('a write is never in a turn of its own'))
  assert.ok(sentence.includes('runs `ledger … rebuild`'), sentence)
})

test('Ledger blocks says the Task lines and Attempts are rebuilt', () => {
  const p = flat(para('**Ledger blocks.**'))
  assert.ok(p.includes('rebuilt'))
  assert.ok(p.includes('never edit them by hand'))
})

test('Attempts derives every value', () => {
  const p = flat(para('**Attempts.**', '**At the cap.**'))
  assert.ok(p, 'paragraph present')
  for (const w of ['ledger … rebuild', 'range:', 'verdict:', 'fault:', 'why:', 'full check: EXIT=0', 'higher model tier',
    'T<n> re-specify', '**Superseded by:**', 'more than one pass', '- note', '- summary', 'report lost', 'refuses',
    'cost row on its own']) assert.ok(p.includes(w), w)
  assert.ok(!p.includes('ledger … attempt'))
  assert.ok(!p.includes('ledger … task'))
})

test('At the cap and Fix waves use rebuild', () => {
  const cap = flat(para('**At the cap.**'))
  assert.ok(cap.includes('ledger … rebuild'))
  assert.ok(cap.includes('T<n> re-specify: <reason>'))
  assert.ok(!cap.includes('ledger … superseded'))
  assert.ok(!cap.includes('ledger … attempt'))
  const fix = flat(para('**Fix waves.**'))
  assert.ok(fix.includes('## Fix wave <w> re-review'))
  assert.ok(fix.includes('ledger … rebuild'))
  assert.ok(!fix.includes('ledger … attempt'))
})

test('Hard checks says the rebuild writes the overturned row', () => {
  assert.ok(flat(para('**Hard checks.**')).includes('the rebuild writes it'))
})
