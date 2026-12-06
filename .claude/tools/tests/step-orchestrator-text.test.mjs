// Orchestrator text of plan 2026-11-25-orchestrator-cost-and-review-gaps (S32).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { readHistory } from '../../core/lib/ledger-blocks.mjs'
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

const resumePara = section(skill, '**Resume and printing.**', '## 1. Premise').replace(/\s+/g, ' ')

test('line 5 allows step-resume', () => {
  assert.ok(skill.split('\n')[4].includes('Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/step-resume.mjs *)'))
})

test('the Resume and printing paragraph lies after the History example and before Premise', () => {
  assert.ok(resumePara, 'paragraph **Resume and printing.** before ## 1. Premise')
  const at = skill.indexOf('**Resume and printing.**')
  const example = skill.indexOf('`- <YYYY-MM-DD>')
  assert.ok(example > 0 && at > example, 'after the History example')
  assert.ok(!resumePara.includes('`- <YYYY-MM-DD>'), 'no second History example')
  for (const t of ['step-resume.mjs', '--ledger', 'memory file', 'directory listing', 'diff', 'template', 'path', 'ruling']) {
    assert.ok(resumePara.includes(t), t)
  }
})

test('it sends a resume at branch review or close-out to the markers directory, names only', () => {
  for (const t of ['next: branch review', 'next: close-out', '<ledger>/.markers/', 'names only', 'rev-branch', 'impl-branch']) {
    assert.ok(resumePara.includes(t), t)
  }
  assert.ok(resumePara.indexOf('next: branch review') < resumePara.indexOf('<ledger>/.markers/'))
})

test('every flag the Resume and printing paragraph names is in the step-resume or spawn-wait usage', () => {
  const run = (f) => spawnSync(process.execPath, [fileURLToPath(new URL(f, import.meta.url))], { encoding: 'utf8' })
  const r = run('../step-resume.mjs')
  const w = run('../spawn-wait.mjs')
  assert.ok((r.stdout + r.stderr).includes('--ledger'), 'step-resume usage names --ledger')
  const usage = r.stdout + r.stderr + w.stdout + w.stderr
  const flags = [...new Set(resumePara.match(/--[a-z][a-z-]*/g) ?? [])]
  assert.ok(flags.length >= 1, 'flags named')
  for (const f of flags) assert.ok(usage.includes(f), f)
})

// Branch fix wave 1 (branch-review.md): --since on a re-run and a resume, .nothrow(), exit 2,
// a branch fix wave's --report, and the harness assumptions A4 and A1.
const fixWavesPara = section(sec4, '**Fix waves.**', '**Model, on every spawn.**').replace(/\s+/g, ' ')

test('spawn-wait is awaited with .nothrow() and the Agent result is kept in a variable', () => {
  assert.ok(spawnPara.includes('.nothrow()'), '.nothrow()')
  assert.ok(spawnPara.indexOf('.nothrow()') < spawnPara.indexOf('On exit 3'), 'before the exit actions')
  assert.ok(spawnPara.includes('in a variable'), 'Agent result in a variable')
})

test("a re-run after exit 3 keeps the first call's --since", () => {
  assert.ok(spawnPara.includes('same `--since`'), 'same --since')
  assert.ok(spawnPara.includes("first script's code"), "already in the first script's code")
})

test('exit 2 is a usage error: fix the call, never a report lost line', () => {
  const at = spawnPara.indexOf('exit 2')
  assert.ok(at >= 0, 'exit 2')
  const clause = spawnPara.slice(at, spawnPara.indexOf('.', spawnPara.indexOf('run it again', at)) + 1)
  for (const t of ['usage error', 'fix the call', 'run it again', 'never', 'report lost']) assert.ok(clause.includes(t), t)
})

test('a branch fix wave passes as --report the report its implementer appends to', () => {
  for (const t of ['impl-branch-<w>', 'lowest-numbered', 'last task', '**Fix waves.**']) assert.ok(spawnPara.includes(t), t)
  for (const t of ['lowest-numbered task whose files the fix names', "last task's report", 'spawn prompt', '`--report`']) {
    assert.ok(fixWavesPara.includes(t), t)
  }
})

test('the Spawn and wait paragraph states the A4 and A1 assumptions in one sentence', () => {
  const s = spawnPara.split(/(?<=\.) (?=[A-Z*])/).find((x) => x.includes('(A4)'))
  assert.ok(s, 'sentence naming A4')
  assert.ok(s.includes('(A1') && s.includes('cache') && s.includes('notification') && s.includes('cost'), s)
})

test('the Spawn and wait paragraph does not point at the Resume paragraph', () => {
  assert.ok(!spawnPara.includes('Resume'))
  assert.ok(!spawnPara.includes('--ledger'))
})

test('a resume that finds a marker takes --since from the newest earlier marker, or 0', () => {
  for (const t of ['--since', 'mtime', 'newest earlier marker', '-T<n>-', '-branch-', 'lower', '0 when there is none', 'epoch ms', '**Spawn and wait.**']) {
    assert.ok(resumePara.includes(t), t)
  }
  assert.ok(resumePara.indexOf('next: branch review') < resumePara.indexOf('--since'))
})

// Branch fix wave 1, second implementer: the re-review's --report and the marker mtime command.
test("a branch fix wave's re-review passes the review file of the same task as --report", () => {
  const at = spawnPara.indexOf('rev-branch-<w>', spawnPara.indexOf('For an'))
  assert.ok(at >= 0, 'a sentence on the rev-branch re-review')
  const sentence = spawnPara.slice(at, spawnPara.indexOf('. ', at) + 1)
  for (const t of ['w >= 1', 'task-<N>-review.md', 'same task', 'appends to', '--report']) assert.ok(sentence.includes(t), t)
})

test('a marker name this step has named is never reused, whether or not its file exists', () => {
  assert.ok(spawnPara.includes('whether or not its file exists'), 'a marker whose file was never written still counts')
  assert.ok(spawnPara.includes('above every one this step has named'), 'the next try is above every named one')
})

test('the --since time is kept in a variable and read from it on a re-run', () => {
  assert.ok(spawnPara.includes('into a variable'), 'Date.now() into a variable')
  assert.ok(spawnPara.includes('read from that variable'), 're-run reads that variable')
})

test('a resume sets --since 1 s past the whole-second mtime, and reading counts as printing', () => {
  assert.ok(resumePara.includes('multiply by 1000 and add 1000'), 'mtime times 1000 plus 1000')
  assert.ok(resumePara.includes('Reading counts as printing when the text comes back into your context'), 'reading is printing')
})

test('line 5 allows stat -c %Y, and the Resume paragraph reads a marker with it in whole seconds times 1000', () => {
  const line = skill.split('\n')[4]
  assert.ok(line.startsWith('allowed-tools:'))
  assert.equal(line.split('Bash(stat -c %Y *)').length - 1, 1, 'one stat entry')
  for (const t of ['stat -c %Y <marker>', 'whole seconds', '1000', 'epoch ms']) assert.ok(resumePara.includes(t), t)
  assert.ok(resumePara.indexOf('stat -c %Y') > resumePara.indexOf('newest earlier marker'))
})
