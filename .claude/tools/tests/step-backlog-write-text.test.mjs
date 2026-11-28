// S36 Task 3: the step skill writes backlog and ledger lines through backlog-write.mjs.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const skill = readFileSync(new URL('../../skills/step/SKILL.md', import.meta.url), 'utf8')
const cli = new URL('../backlog-write.mjs', import.meta.url).pathname

function section(start, end) {
  const a = skill.indexOf(start)
  if (a < 0) return ''
  const b = end === null ? skill.length : skill.indexOf(end, a + start.length)
  return b < 0 ? '' : skill.slice(a, b)
}

const ENTRY = 'Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/backlog-write.mjs *)'
const HEAD = '**Backlog writes.**'

test('allowed-tools names backlog-write beside git add and git commit', () => {
  const line = skill.split('\n')[4]
  assert.ok(line.startsWith('allowed-tools:'))
  assert.ok(line.includes(ENTRY))
  assert.ok(line.includes('Bash(git add *)'))
  assert.ok(line.includes('Bash(git commit *)'))
})

const para = section(HEAD, '\n\n')

test('the Backlog writes paragraph sits once between Tools run as and Spawn labels', () => {
  const at = skill.indexOf(HEAD)
  assert.ok(at >= 0, 'paragraph present')
  assert.equal(skill.indexOf(HEAD, at + 1), -1, 'only once')
  assert.ok(at > skill.indexOf('Tools run as'))
  assert.ok(at < skill.indexOf('**Spawn labels.**'))
})

test('every flag the paragraph names is in backlog-write usage', () => {
  const r = spawnSync('node', [cli], { encoding: 'utf8' })
  assert.equal(r.status, 2)
  const out = r.stdout + r.stderr
  const flags = new Set(para.match(/--[a-z][a-z-]*/g) || [])
  assert.ok(flags.size > 0)
  for (const f of flags) assert.ok(out.includes(f), f)
})

test('the paragraph names every op and the running-script rule', () => {
  for (const op of ['item', 'evidence', 'decision', 'close', 'deferred', 'ledger', 'batch',
    'cost', 'task', 'superseded', 'attempt', 'history', 'measures', 'owner']) assert.ok(para.includes(op), op)
  const flat = para.replace(/\s+/g, ' ')
  for (const w of ['already running', 'never in a turn of its own', 'batch']) assert.ok(flat.includes(w), w)
})

const FLAG_SLICES = [
  ['Measures.', section('**Measures.**', '**History.**')],
  ['Measures file.', section('**Measures file.**', '\n\n')],
  ['Spawn and wait.', section('**Spawn and wait.**', '## 5.')],
  ['Resume and printing.', section('**Resume and printing.**', '## 1. Premise')],
]

test('no backlog-write code span in the flag-checked slices holds a flag', () => {
  for (const [name, text] of FLAG_SLICES) {
    assert.ok(text, name)
    for (const m of text.matchAll(/`([^`]*)`/g)) {
      if (m[1].includes('backlog-write')) assert.ok(!m[1].includes('--'), name + ': ' + m[1])
    }
  }
})

const PLACES = [
  ['2.6', section('\n6. Set the item', '\n7. **Split proposal.**')],
  ['2.7', section('\n7. **Split proposal.**', '\n8. **Revision.**')],
  ['2.9', section('\n9. **Plan it whole.**', '\n10. **Approval**')],
  ['2.10', section('\n10. **Approval**', '**Lanes.**')],
  ['3', section('## 3. Owner decisions', '## 4. Tasks')],
  ['4.4', section('\n4. One commit per task', '\n\n')],
  ['Attempts.', section('**Attempts.**', '**At the cap.**')],
  ['At the cap.', section('**At the cap.**', '**Amendment.**')],
  ['Amendment.', section('**Amendment.**', '**Fix waves.**')],
  ['Fix waves.', section('**Fix waves.**', '**Model, on every spawn.**')],
  ['History.', section('**History.**', '**Resume and printing.**')],
  ['Measures.', section('**Measures.**', '**History.**')],
  ['6', section('## 6. Close-out', '## 7. Merge')],
  ['7', section('## 7. Merge', '## 8. Report')],
  ['8', section('## 8. Report', null)],
]

test('each hand-edit place names backlog-write', () => {
  for (const [name, text] of PLACES) {
    assert.ok(text, name + ' found')
    assert.ok(text.includes('backlog-write'), name)
  }
})
