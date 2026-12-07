import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const rel = '.claude/adapters/opencode/commands/step.md'
const text = () => readFileSync(join(root, rel), 'utf8')

function split(t) {
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(t)
  assert.ok(m, 'command needs frontmatter')
  return { front: m[1], body: m[2] }
}

test('the command exists and has a description', () => {
  assert.ok(existsSync(join(root, rel)), rel + ' missing')
  const { front } = split(text())
  assert.match(front, /^description: \S/m)
})

test('the body takes the arguments and names the step skill', () => {
  const { body } = split(text())
  assert.ok(body.includes('$ARGUMENTS'))
  assert.match(body, /`step` skill/)
})

test('the body runs the three shell blocks', () => {
  const { body } = split(text())
  const bang = body.split('\n').filter((l) => l.startsWith('!'))
  for (const c of ['git rev-parse --show-toplevel', 'node .claude/tools/preflight.mjs --quiet --exit-zero', 'node .claude/tools/backlog-check.mjs --summary']) {
    assert.equal(bang.filter((l) => l.includes(c)).length, 1, c)
  }
  assert.equal(bang.length, 3, 'exactly three shell-block lines')
})

test('the translation table names every Claude Code idiom', () => {
  const { body } = split(text())
  const rows = body.split('\n').filter((l) => l.startsWith('|'))
  const table = rows.join('\n')
  for (const idiom of ['Agent', 'model', '${CLAUDE_PROJECT_DIR}', '.nothrow()', '.timeout(', 'Poll', 'async_launched', 'mcp__', 'allowed-tools', 'spawn-wait.mjs', 'close-measures.mjs', 'step-measures.mjs', 'not recorded']) {
    assert.ok(table.includes(idiom), 'table lacks ' + idiom)
  }
})

test('the table names all eight agents', () => {
  const { body } = split(text())
  for (const role of ['planner', 'implementer', 'reviewer', 'saboteur'])
    for (const tier of ['opus', 'sonnet']) assert.ok(body.includes(role + '-' + tier), role + '-' + tier)
})

test('the command carries no harness marker', () => {
  assert.ok(!text().includes('<!-- harness:'))
})

test('every tool path the command names exists', () => {
  const paths = text().match(/\.claude\/(?:tools|skills)\/[\w./-]+\.(?:mjs|md)/g) || []
  assert.ok(paths.length >= 3)
  for (const p of new Set(paths)) assert.ok(existsSync(join(root, p)), p + ' does not exist')
})
