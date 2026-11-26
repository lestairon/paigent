// Pins the authoring guidance for a spec's rules (.claude/rules/spec-rules.md, S29 §6.7).
// Tasks 8 and 9 extend this file with the planner and reviewer text.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { checkSpecRules, parseSpecRules } from '../lib/spec-rules.mjs'

const GUIDE = readFileSync(new URL('../../rules/spec-rules.md', import.meta.url), 'utf8')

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
