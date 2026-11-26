// Pins the read-ahead text: spec §8.1 to §8.3, the note from implementer N, the amendment and the context pack
// (plan docs/superpowers/plans/2026-11-26-read-ahead.md, S28).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { read, skill, impl, rev, planner, section, contract, fill } from './step-unit-text.test.mjs'

const spec = read('../../../docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md')
const flat = (s) => s.replace(/\s+/g, ' ')

const s8 = flat(section(spec, '### 8.1', '### 8.4'))

test('spec §8.1 to §8.3 describe the note, its fates, the amendment and the context pack', () => {
  assert.ok(s8, '§8.1 to §8.3')
  for (const w of ['task-<N+1>-prep.md', 'implementer N', 'used', 'stale', 'discarded', 'prep', 'amend', 'context pack', '.superpowers/sdd/context-packs/<id>.md', '2026-11-25']) {
    assert.ok(s8.includes(w), w)
  }
})

test('spec §8.1 to §8.3 name the preparer only as replaced', () => {
  assert.ok(!s8.includes('.claude/agents/preparer.md'))
  for (const s of s8.split('. ')) if (s.includes('preparer')) assert.ok(s.includes('replaced'), s)
})

test('the §8.1 read-ahead row names the note and writes nothing ahead', () => {
  const row = section(spec, '### 8.1', '### 8.2').split('\n').find((l) => l.startsWith('| Read ahead'))
  assert.ok(row, 'read-ahead row')
  assert.ok(row.includes("implementer N's note"), row)
  const cells = row.split('|').map((c) => c.trim()).filter(Boolean)
  assert.equal(cells.at(-1), 'no')
})

test('spec §8.4 is untouched (sentinel)', () => {
  assert.ok(flat(section(spec, '### 8.4', '### 8.5')).includes('Two child steps of one umbrella run at once only when the owner names the pair at split approval'))
})

test('the whole spec names the preparer only as replaced', () => {
  for (const s of flat(spec).split('. ')) if (s.includes('preparer')) assert.ok(s.includes('replaced'), s)
})

test('spec §5.5 keeps a deferred gap out of the findings (S32-D16)', () => {
  assert.ok(flat(section(spec, '### 5.5', '### 5.6')).includes('unless the plan defers it by name'))
})
