import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

// S49 Task 5 (R2, S44-D6, S44-D7, S47-D1): the look of the pane stays inside one palette and two font stacks.
const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-view')
const css = readFileSync(join(root, 'static', 'style.css'), 'utf8')
const schema = readFileSync(join(root, 'schema.json'), 'utf8')

// The body of the first rule whose selector list is exactly sel ('' when there is none).
const rule = (sel) => {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const m = new RegExp('(?:^|\\n)' + esc + '\\s*\\{([^}]*)\\}').exec(css)
  return m ? m[1] : ''
}

const PALETTE = [
  '#262a31', '#2f343c', '#a9aeb7', '#14161a', '#d6d9de', '#0e1013', '#1d2127', '#26324a', '#9fb4d4', '#e5534b',
  '#e0a82e', '#4c9be8', '#c9d1a8', '#6cb0ff', '#3a414b', '#232830', '#a371f7', '#8b949e', '#6e7681',
]
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

test('R2: every colour is a palette colour or a status colour', () => {
  const allowed = new Set([...PALETTE, ...(schema.match(/#[0-9a-fA-F]{6}\b/g) || []).map((c) => c.toLowerCase())])
  assert.equal(PALETTE.length, 19)
  const found = (css.match(/#[0-9a-fA-F]{3,8}\b/g) || []).map((c) => c.toLowerCase())
  assert.ok(found.length > 0, 'the guard is live: style.css has hex colours')
  for (const c of found) assert.ok(allowed.has(c), c + ' is not an allowed colour')
  assert.doesNotMatch(css, /\b(?:rgb|rgba|hsl|hsla)\(/)
})

test('R2: only the two font stacks', () => {
  const found = [...css.matchAll(/font-family:\s*([^;}]*)/g)].map((m) => m[1].trim())
  assert.ok(found.length > 0, 'the guard is live: style.css names font families')
  for (const f of found) assert.ok(f === MONO || f === SANS, f + ' is not an allowed font stack')
})

test('S47-D1: no em or rem font size below 1', () => {
  const found = [...css.matchAll(/font-size:\s*([\d.]+)(em|rem)/g)].map((m) => Number(m[1]))
  assert.ok(found.length > 0, 'the guard is live: the .body headings use em sizes')
  for (const n of found) assert.ok(n >= 1, n + ' is below 1')
})

test('S44-D6: table.pairs carries no dead padding-bottom', () => {
  const r = rule('table.pairs')
  assert.notEqual(r, '', 'table.pairs rule exists')
  assert.doesNotMatch(r, /padding-bottom/)
  assert.match(r, /margin:\s*0 0 var\(--s3\)/)
})

test('S44-D7: one divider under the header pairs, and .body spaced by --s3', () => {
  const p = rule('table.pairs')
  assert.match(p, /border-bottom:\s*1px solid var\(--rule\)/)
  assert.match(p, /width:\s*100%/)
  const b = rule('.body')
  assert.notEqual(b, '', '.body rule exists')
  assert.match(b, /margin:\s*var\(--s3\) 0 0/)
  assert.match(b, /max-width:\s*80ch/)
})
