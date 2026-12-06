import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// The proposed global search gate (S27 Task 5), kept here as a fixture of that
// proposal so its cases run in the full check. It is a proposal for
// ~/.claude/hooks/fff-bash-gate. Fixture source: agent-world at tag
// framework-extraction-point, path
// .superpowers/sdd/2026-11-26-settings-and-hooks/proposals/fff-bash-gate (bytes unchanged).
const GATE = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'fff-bash-gate', 'fff-bash-gate')

function gate(input, path = GATE) {
  const r = spawnSync('bash', [path], { input, encoding: 'utf8' })
  return { status: r.status, stderr: r.stderr }
}
const cmd = (command, path) => gate(JSON.stringify({ tool_input: { command } }), path)

function blocked(r, label) {
  assert.equal(r.status, 2, label)
  assert.notEqual(r.stderr, '', label)
  assert.ok(r.stderr.trimEnd().split('\n').length <= 3, label + ': refusal over 3 lines')
  for (const t of ['mcp__fff__grep', 'mcp__fff__find_files', 'mcp__fff__multi_grep']) {
    assert.ok(r.stderr.includes(t), label + ': refusal lacks ' + t)
  }
}
function passed(r, label) {
  assert.equal(r.status, 0, label + ' ' + r.stderr)
  assert.equal(r.stderr, '', label)
}

const BLOCKED = [
  'grep -rn x .', 'rg x', 'find . -name y', 'ag x', '/usr/bin/grep x f',
  'cd x && grep y z', 'cd x; rg y', 'true || find .', 'echo a & grep b f',
  'ls\ngrep x f', '(cd x && rg y)', 'echo `grep x f`', 'git status && grep x f',
  // leading reserved words and assignments are skipped before the program
  'if grep -q x f; then echo y; fi', '! grep x f', '{ grep x f; }', 'FOO=1 grep x f',
  'while rg x; do :; done', 'echo $(grep x f)', 'grep x f | head',
]
const PASSED = [
  'git grep x', 'git log --grep=x', 'gh search code x', 'cd x && git grep y',
  "echo 'grep x'", 'git commit -m "use grep"', 'ls', '', 'echo "a `grep x`"',
  'ls # ; grep x', 'echo a\\;grep', 'cmd 2>&1 >/dev/null', 'ls &> out',
]
// The pipe-filter ruling: a grep or rg after a pipe filters stdin. Default "allowed".
const PIPE_FILTER = ['git log | grep x', 'cargo test 2>&1 | grep FAIL', 'ls |& rg x']

for (const c of BLOCKED) test('blocked: ' + JSON.stringify(c), () => blocked(cmd(c), c))
for (const c of PASSED) test('passed: ' + JSON.stringify(c), () => passed(cmd(c), c))

test('passed: stdin that is not JSON', () => passed(gate('not json'), 'not json'))
test('passed: JSON without tool_input', () => passed(gate('{}'), '{}'))
test('passed: a non-string command', () => passed(gate(JSON.stringify({ tool_input: { command: 7 } })), '7'))

test('pipe filter, default PIPE_FILTER_ALLOWED=1 ("allowed"): stdin filters pass', () => {
  for (const c of PIPE_FILTER) passed(cmd(c), c)
  blocked(cmd('grep x f | head'), 'grep x f | head')
})

test('pipe filter, PIPE_FILTER_ALLOWED=0 ("blocked"): stdin filters block', () => {
  const src = readFileSync(GATE, 'utf8')
  const lines = src.split('\n').filter((l) => l === 'PIPE_FILTER_ALLOWED=1')
  assert.equal(lines.length, 1, 'the proposal sets PIPE_FILTER_ALLOWED=1 on exactly one line')
  const dir = mkdtempSync(join(tmpdir(), 'fff-gate-'))
  try {
    const copy = join(dir, 'fff-bash-gate')
    writeFileSync(copy, src.replace('\nPIPE_FILTER_ALLOWED=1\n', '\nPIPE_FILTER_ALLOWED=0\n'))
    assert.ok(readFileSync(copy, 'utf8').includes('\nPIPE_FILTER_ALLOWED=0\n'))
    for (const c of PIPE_FILTER) blocked(cmd(c, copy), c)
    passed(cmd('git log | git grep x', copy), 'git after a pipe')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the proposal is self-contained: no agent-world path or import', () => {
  const src = readFileSync(GATE, 'utf8')
  for (const s of ['agent-world', '.claude/tools', 'node ']) assert.ok(!src.includes(s), s)
})
