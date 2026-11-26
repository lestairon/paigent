// Pins the authoring guidance for a spec's rules (.claude/rules/spec-rules.md, S29 §6.7).
// Tasks 8 and 9 extend this file with the planner and reviewer text.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { checkSpecRules, parseSpecRules } from '../lib/spec-rules.mjs'

const GUIDE = readFileSync(new URL('../../rules/spec-rules.md', import.meta.url), 'utf8')
const PLANNER = readFileSync(new URL('../../agents/planner.md', import.meta.url), 'utf8')
const SKILL = readFileSync(new URL('../../skills/step/SKILL.md', import.meta.url), 'utf8')

function between(text, start, end) {
  const a = text.indexOf(start)
  if (a < 0) return ''
  const b = text.indexOf(end, a + start.length)
  return b < 0 ? '' : text.slice(a, b)
}
const flat = (s) => s.replace(/\s+/g, ' ')

test('spec-rules.md is scoped to the specs directory', () => {
  const fm = /^---\n([\s\S]*?)\n---\n/.exec(GUIDE)
  assert.ok(fm, 'frontmatter present')
  assert.match(fm[1], /^paths:\s*\n\s+- "docs\/superpowers\/specs\/\*\*"\s*$/m)
})

test('spec-rules.md names every form and the command', () => {
  const NAMES = [
    '#### Rules', '**Stages:**', 'Group:', 'When', 'Must', 'Never', 'Unless', 'Says',
    '[owner]', '[call]', '[builder]', 'always', 'retired', 'validate-plan.mjs --rules',
  ]
  for (const n of NAMES) assert.ok(GUIDE.includes(n), `missing: ${n}`)
})

test('spec-rules.md has one example, and it is a spec that checks clean', () => {
  const fences = GUIDE.split('\n').filter((l) => l.startsWith('~~~markdown'))
  assert.equal(fences.length, 1)
  const m = /^~~~markdown\n([\s\S]*?)\n~~~$/m.exec(GUIDE)
  assert.ok(m, 'the example fence closes')
  const body = m[1]
  assert.deepEqual(checkSpecRules(body), [])
  const { rules } = parseSpecRules(body)
  assert.ok(rules.filter((r) => r.retired === null).length >= 2, 'at least two live rules')
  assert.ok(rules.filter((r) => r.retired !== null).length >= 1, 'at least one retired rule')
  assert.ok(rules.some((r) => r.provenance === 'owner'), 'one rule is [owner]')
})

test('planner.md has a Rules paragraph between Deferred records and Split proposal format', () => {
  const para = between(PLANNER, '**Rules.**', '**Split proposal format.**')
  assert.ok(para, '**Rules.** before **Split proposal format.**')
  assert.ok(PLANNER.indexOf('**Deferred records.**') < PLANNER.indexOf('**Rules.**'), '**Rules.** after **Deferred records.**')
  const NAMES = [
    'when the spec has rules', '### Rule trace', '| Task | Rules |', '### Readings', 'reading:', 'ruling:',
    'no task:', '- none', '[owner]', 'OPEN', 'no ranges',
  ]
  for (const n of NAMES) assert.ok(para.includes(n), `missing: ${n}`)
})

test('the Plan format bullet puts Rule trace and Readings before Context', () => {
  const fmt = between(PLANNER, '**Plan format.**', '**What validate-plan checks.**')
  const context = fmt.indexOf('`### Context`')
  const trace = fmt.indexOf('`### Rule trace`')
  const readings = fmt.indexOf('`### Readings`')
  assert.ok(trace >= 0 && readings >= 0 && trace < context && readings < context, `${trace} ${readings} ${context}`)
})

test('the validate-plan paragraph names --rules and when the trace checks run', () => {
  const para = between(PLANNER, '**What validate-plan checks.**', '**Deferred records.**')
  assert.ok(para.includes('validate-plan.mjs --rules'), '--rules')
  assert.match(para, /when the item's spec has at least one `#### Rules` block and the item is not closed/)
})

test('SKILL.md section 3 stops on a ruling against an [owner] rule', () => {
  const s3 = flat(between(SKILL, '## 3. Owner decisions', '## 4. Tasks'))
  assert.ok(s3, 'section 3')
  assert.ok(s3.includes('`[owner]` rule'), '[owner] rule')
  assert.ok(s3.includes('`### Readings`'), '### Readings')
})
