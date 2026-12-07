// F40: shipped agent and skill text names the artifact directories by role
// (plan docs/superpowers/plans/2026-12-07-configurable-artifact-paths.md, Task 6).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('../../../', import.meta.url).pathname
const read = (p) => readFileSync(join(root, p), 'utf8')
const guard = (t) => t.split('\n').filter((l) => l.includes('guard-write-scope.sh'))

test('planner and reviewer guards use tokens, no literal default root', () => {
  const pl = guard(read('.claude/agents/planner.md'))
  const rv = guard(read('.claude/agents/reviewer.md'))
  assert.equal(pl.length, 1); assert.equal(rv.length, 1)
  assert.ok(pl[0].trimEnd().endsWith('guard-write-scope.sh" @plans @ledger'), pl[0])
  assert.ok(rv[0].trimEnd().endsWith('guard-write-scope.sh" @ledger'), rv[0])
  for (const l of [...pl, ...rv]) assert.ok(!l.includes('superpowers'), l)
})

test('no backticked default artifact path in shipped agents and skills', () => {
  const files = readdirSync(join(root, '.claude/agents')).map((f) => '.claude/agents/' + f)
  for (const d of readdirSync(join(root, '.claude/skills'))) files.push('.claude/skills/' + d + '/SKILL.md')
  for (const f of files) {
    const ticks = read(f).match(/`[^`\n]*`/g) ?? []
    for (const t of ticks) for (const bad of ['docs/superpowers/plans', 'docs/superpowers/specs', '.superpowers/sdd'])
      assert.ok(!t.includes(bad), f + ': ' + t)
  }
})

test('the text names .claude/paths.json', () => {
  for (const f of ['.claude/agents/planner.md', '.claude/agents/reviewer.md', '.claude/agents/implementer.md', '.claude/skills/step/SKILL.md', 'README.md', 'CLAUDE.md'])
    assert.ok(read(f).includes('.claude/paths.json'), f)
})
