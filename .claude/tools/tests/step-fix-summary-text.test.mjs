import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const skill = readFileSync(join(here, '..', '..', 'skills', 'step', 'SKILL.md'), 'utf8')

function fixWaves() {
  const start = skill.indexOf('**Fix waves.**')
  assert.ok(start >= 0, 'SKILL.md has a **Fix waves.** paragraph')
  const end = skill.indexOf('\n\n', start)
  return skill.slice(start, end < 0 ? skill.length : end)
}

test('Fix waves: a fix summary stands alone and never points at the block it replaces', () => {
  const p = fixWaves()
  assert.ok(p.includes('That summary stands alone'), 'stands-alone sentence present')
  assert.ok(p.includes('never points at the block it replaces'), 'no-pointer clause present')
})

test('Fix waves: the stand-alone sentence follows the replaces-in-every-reader clause', () => {
  const p = fixWaves()
  const a = p.indexOf("(that summary replaces the task's in every reader)")
  const b = p.indexOf('That summary stands alone')
  assert.ok(a >= 0 && b > a, 'sentence comes after the clause')
})
