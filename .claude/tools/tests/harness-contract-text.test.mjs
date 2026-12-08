import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { fragmentMarkers } from '../lib/harness-fragment.mjs'

// F42: docs/harness-contract.md states C1-C8 and the README "Harnesses"
// section points to it and names the measures that read Claude Code transcripts.
const ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const DOC = ROOT + 'docs/harness-contract.md'
const read = (p) => readFileSync(ROOT + p, 'utf8')
const C = ['C1. Spawn', 'C2. Write scope', 'C3. Tool scope', 'C4. Session digest', 'C5. Read log', 'C6. Code search', 'C7. Shell', 'C8. Prompt dialect']

// The lines under the heading line equal to head, up to the next heading
// matching stop, outside code fences (``` or ~~~).
function section(lines, head, stop) {
  const start = lines.indexOf(head)
  if (start < 0) return null
  const out = []
  let fenced = false
  for (const l of lines.slice(start + 1)) {
    if (/^(```|~~~)/.test(l)) fenced = !fenced
    if (!fenced && stop.test(l)) break
    out.push(l)
  }
  return out
}

test('docs/harness-contract.md exists', () => {
  assert.ok(existsSync(DOC), 'docs/harness-contract.md is missing')
})

test('the contract has C1-C8 in order, each with Needs, Required and Claude Code', () => {
  const lines = read('docs/harness-contract.md').split('\n')
  const h3 = lines.filter((l) => l.startsWith('### '))
  const at = C.map((c) => h3.indexOf('### ' + c))
  for (let i = 0; i < C.length; i++) assert.ok(at[i] >= 0, 'missing heading: ### ' + C[i])
  for (let i = 1; i < C.length; i++) assert.ok(at[i] > at[i - 1], 'out of order: ' + C[i])
  for (const c of C) {
    const s = section(lines, '### ' + c, /^#{2,3} /)
    assert.ok(s.some((l) => l.startsWith('- **Needs:**')), c + ': Needs')
    assert.ok(s.some((l) => /^- \*\*Required:\*\* (yes|optional)/.test(l)), c + ': Required yes or optional')
    assert.ok(s.some((l) => l.startsWith('- **Claude Code:**')), c + ': Claude Code')
  }
})

test('the contract has its sections and a checklist of at least eight items', () => {
  const lines = read('docs/harness-contract.md').split('\n')
  for (const h of ['What a harness must provide', 'Prompt fragments', 'Adapter-owned parts', 'Measures', 'Conformance checklist']) {
    assert.ok(lines.includes('## ' + h), 'missing heading: ## ' + h)
  }
  const list = section(lines, '## Conformance checklist', /^## /)
  assert.ok(list.filter((l) => l.startsWith('- [ ] ')).length >= 8, 'fewer than eight checklist items')
})

test('the contract names the markers, the neutrality test and the code it describes', () => {
  const t = read('docs/harness-contract.md')
  const m = fragmentMarkers('claude-code')
  for (const w of [m.begin, m.end, 'harness-neutral-text.test.mjs', '**Working in scripts.**', '**No idle past the cache.**', 'spawn-wait.mjs', 'guard-write-scope.sh', 'session-digest.sh', 'read-log.sh', 'CLAUDE_PROJECT_DIR', 'git rev-parse --show-toplevel', 'F15', 'close-measures.mjs', 'step-measures.mjs', 'not recorded']) {
    assert.ok(t.includes(w), 'contract lacks: ' + w)
  }
})

test('README has a Harnesses section that links the contract and names the transcript measures', () => {
  const lines = read('README.md').split('\n')
  assert.ok(lines.includes('## Harnesses'), 'missing ## Harnesses')
  assert.ok(!lines.includes('## What is specific to Claude Code'), 'old heading still present')
  const s = section(lines, '## Harnesses', /^## /)
  const t = s.join('\n')
  for (const w of ['](docs/harness-contract.md)', 'close-measures.mjs', 'step-measures.mjs', '~/.claude/projects', 'read-log.sh', 'REPL', 'OpenCode', 'not recorded']) {
    assert.ok(t.includes(w), 'Harnesses lacks: ' + w)
  }
  assert.ok(s.some((l) => l.startsWith('- **Prerequisites for')), 'Prerequisites bullet missing')
})

// F43: the contract, README, quickstart and trial log name the OpenCode adapter.
test('the docs name the OpenCode adapter and the trial log', () => {
  const lines = read('docs/harness-contract.md').split('\n')
  for (const c of C) {
    const s = section(lines, '### ' + c, /^#{2,3} /)
    assert.ok(s.some((l) => l.startsWith('- **OpenCode:**')), c + ': OpenCode')
  }
  const t = lines.join('\n')
  for (const w of ['install.mjs', '--harness opencode', '.opencode/agents/', 'docs/opencode-trial.md']) {
    assert.ok(t.includes(w), 'contract lacks: ' + w)
  }
  assert.ok(!t.includes('and exit 1: not recorded'), 'contract still says the measures exit 1 on another harness')
  const readme = read('README.md').split('\n')
  const tryIt = section(readme, '## Try it', /^## /).join('\n')
  assert.ok(tryIt.includes('OpenCode'), 'Try it lacks OpenCode')
  assert.ok(tryIt.includes('--harness opencode') || /\]\(docs\/quickstart\.md#[^)]*opencode[^)]*\)/.test(tryIt), 'Try it lacks --harness opencode or a link to the quickstart OpenCode section')
  const harnesses = section(readme, '## Harnesses', /^## /).join('\n')
  assert.ok(harnesses.includes('Supported harnesses: Claude Code, OpenCode'), 'Harnesses lacks the support line')
  assert.ok(read('docs/quickstart.md').split('\n').some((l) => /^#{1,6} .*OpenCode/.test(l)), 'quickstart has no OpenCode heading')
  assert.ok(existsSync(ROOT + 'docs/opencode-trial.md'), 'docs/opencode-trial.md is missing')
  const trial = read('docs/opencode-trial.md').split('\n')
  for (let i = 1; i <= 8; i++) {
    assert.ok(trial.some((l) => l.startsWith('| C' + i + ' ')), 'trial log lacks the C' + i + ' row')
  }
  assert.ok(trial.includes('## Friction'), 'trial log lacks ## Friction')
})
