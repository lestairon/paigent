import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const CORE = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const FIXTURES = join(CORE, 'tests', 'fixtures')

function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) { if (p !== FIXTURES) walk(p, out) } else if (e.name.endsWith('.mjs')) out.push(p)
  }
  return out
}

const SPEC = [
  /\bfrom\s*['"`]([^'"`]+)['"`]/g,
  /\bimport\s*\(?\s*['"`]([^'"`]+)['"`]/g,
  /new URL\(\s*['"`]([^'"`]+)['"`]\s*,\s*import\.meta\.url/g,
]

test('every relative import and URL in .claude/core resolves inside it', () => {
  const bad = []
  for (const f of walk(CORE)) {
    const src = readFileSync(f, 'utf8')
    for (const re of SPEC) for (const m of src.matchAll(re)) {
      const s = m[1]
      if (!s.startsWith('.')) continue
      const to = resolve(dirname(f), s)
      if (to !== CORE && !to.startsWith(CORE + sep)) bad.push(relative(CORE, f) + ': ' + s)
    }
  }
  assert.deepEqual(bad, [])
})
