// Orchestrator text of plan 2026-11-25-orchestrator-cost-and-review-gaps (S32).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { readHistory } from '../lib/ledger-blocks.mjs'
import { ledgerMeasures } from '../lib/ledger-measures.mjs'

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8')
const skill = read('../../skills/step/SKILL.md')
const impl = read('../../agents/implementer.md')
const rev = read('../../agents/reviewer.md')
const spec = read('../../../docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md')

function section(text, start, end) {
  const a = text.indexOf(start)
  if (a < 0) return ''
  const b = end === null ? text.length : text.indexOf(end, a + start.length)
  return b < 0 ? '' : text.slice(a, b)
}
// Fills placeholders as step-unit-text.test.mjs does.
const fill = (s) =>
  s
    .replaceAll('<YYYY-MM-DD>', '2026-11-25')
    .replaceAll('<HH:MM>', '09:30')
    .replaceAll('<N>', '3')
    .replaceAll('<n>', '3')
    .replaceAll('<M>', '4')
    .replaceAll('<K>', '5')
    .replaceAll('<try>', '2')
    .replaceAll('<w>', '2')
    .replace(/<[^<>\n]+>/g, 'word')

const sec4 = section(skill, '## 4. Tasks', '## 5.')
const spawnPara = section(sec4, '**Spawn and wait.**', null).replace(/\s+/g, ' ')
const historyPara = section(skill, '**History.**', '## 1. Premise').replace(/\s+/g, ' ')

test('line 5 allows spawn-wait beside step-measures', () => {
  const line = skill.split('\n')[4]
  assert.ok(line.startsWith('allowed-tools:'))
  assert.ok(line.includes('Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/spawn-wait.mjs *)'))
  assert.ok(line.includes('Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/step-measures.mjs *)'))
})

test('the History paragraph lists report lost', () => {
  assert.ok(historyPara.includes('report lost'))
})

test('section 4 ends with the Spawn and wait paragraph, after the model table', () => {
  assert.ok(spawnPara, 'paragraph **Spawn and wait.** in section 4')
  assert.ok(sec4.indexOf('**Spawn and wait.**') > sec4.indexOf('Never `fable` unless the owner asks.'), 'after the model table')
  assert.ok(sec4.indexOf('**Spawn and wait.**') > sec4.indexOf('**Model, on every spawn.**'))
  for (const t of ['spawn-wait.mjs', '.timeout(600000)', '--since', 'async_launched', '<ledger>/.markers/',
    'impl-T<n>-<try>.done', 'rev-T<n>-<try>.done', 'impl-branch-<w>.done', 'rev-branch-<w>.done',
    'LOST', 'report lost', 'exit 3', 'Poll', 'saboteur', 'unique']) {
    assert.ok(spawnPara.includes(t), t)
  }
})

test('its report lost example reads as one History line and counts as a report lost', () => {
  const m = /`(- <YYYY-MM-DD>[^`]*report lost[^`]*)`/.exec(spawnPara)
  assert.ok(m, 'backticked report lost example')
  const line = fill(m[1])
  const h = readHistory('## History\n' + line + '\n')
  assert.equal(h.lines.length, 1)
  assert.equal(h.unreadable ?? 0, 0)
  const lm = ledgerMeasures({ progress: '## History\n' + line + '\n' })
  assert.equal(lm.history.reportsLost, 1)
})

test('every flag the paragraph names is in the spawn-wait usage', () => {
  const cli = fileURLToPath(new URL('../spawn-wait.mjs', import.meta.url))
  const r = spawnSync(process.execPath, [cli], { encoding: 'utf8' })
  const usage = r.stdout + r.stderr
  const flags = [...new Set(spawnPara.match(/--[a-z][a-z-]*/g) ?? [])]
  assert.ok(flags.length >= 3, 'flags named')
  for (const f of flags) assert.ok(usage.includes(f), f)
})

for (const [name, text, word] of [['implementer.md', impl, 'status'], ['reviewer.md', rev, 'verdict']]) {
  test(name + ' has a Marker paragraph before Run safety', () => {
    const para = section(text, '**Marker.**', '**Run safety.**').replace(/\s+/g, ' ')
    assert.ok(para, '**Marker.** before **Run safety.**')
    assert.ok(para.includes('very last'))
    assert.ok(para.includes(word), word)
    assert.equal(text.split('\n').filter((l) => l.startsWith('output-contract:')).length, 1)
  })
}

test('spec section 5.8 events list report lost', () => {
  const ev = section(spec, 'Events: plan revision', '.').replace(/\s+/g, ' ')
  assert.ok(ev.includes('report lost'), ev)
})
