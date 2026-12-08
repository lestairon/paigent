import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { harnessSyntaxHits } from '../lib/harness-fragment.mjs'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const dir = '.claude/adapters/opencode/fragments'
const roles = ['planner', 'implementer', 'reviewer', 'saboteur']
const path = (r) => join(root, dir, r + '.md')
const read = (r) => readFileSync(path(r), 'utf8')
const flat = (t) => t.replace(/\s+/g, ' ')

test('each role has an OpenCode fragment', () => {
  for (const r of roles) assert.ok(existsSync(path(r)), dir + '/' + r + '.md missing')
})

test('each fragment starts with its Working in scripts block', () => {
  for (const r of roles) assert.ok(read(r).trim().startsWith('**Working in scripts.**'), r)
})

test('no fragment carries Claude Code harness syntax', () => {
  for (const r of roles) {
    const lines = read(r).split('\n').map((text, i) => ({ n: i + 1, text }))
    const hits = harnessSyntaxHits(lines)
    assert.deepEqual(hits.map((h) => r + ':' + h.n + ' ' + h.name), [], r)
  }
})

test('no fragment carries a harness marker of its own', () => {
  for (const r of roles) assert.ok(!read(r).includes('<!-- harness:'), r)
})

test('fragments keep the duties of their claude-code fragments', () => {
  for (const r of roles) {
    const t = flat(read(r))
    for (const s of ['**Batch reads.**', '**Fail loudly.**', '**Big output stays out.**']) assert.ok(t.includes(s), r + ': ' + s)
  }
  for (const r of ['implementer', 'reviewer', 'saboteur']) {
    const t = flat(read(r))
    assert.ok(t.includes('**No idle past the cache.**'), r + ': No idle past the cache')
    assert.ok(t.includes('EXIT='), r + ': EXIT=')
    assert.ok(t.includes('only `EXIT=0` passes'), r + ': only EXIT=0 passes')
    assert.ok(t.includes('2>&1; e=$?; echo EXIT=$e >> <file>; exit $e'), r + ': exit-marker form')
    assert.ok(t.includes('never `grep`, `rg` or `find` through the shell'), r + ': search rule')
    assert.ok(t.includes('Do not pipe a command into `tail` or `head`'), r + ': pipe rule')
    assert.ok(t.includes('Never write a shell script file and then run it'), r + ': script-file rule')
  }
  assert.ok(!flat(read('planner')).includes('**No idle past the cache.**'), 'planner has no long commands')
  assert.ok(flat(read('reviewer')).includes('scratchpad directory'), 'reviewer: scratchpad directory')
  assert.ok(flat(read('reviewer')).includes('check-record.mjs verify'), 'reviewer: verify first')
  assert.ok(flat(read('reviewer')).includes('a check you did not see finish is not a check you ran'), 'reviewer: closing sentence')
  assert.ok(flat(read('implementer')).includes('Before you report a status or commit'), 'implementer: closing sentence')
  assert.ok(flat(read('saboteur')).includes('one mutant per tool call'), 'saboteur: one mutant per tool call')
  assert.ok(flat(read('saboteur')).includes('a run you did not see finish neither kills nor keeps a mutant'), 'saboteur: closing sentence')
})

test('the planner has no shell and names graph and fff tools in the OpenCode spelling', () => {
  const t = flat(read('planner'))
  assert.ok(t.includes('You have no shell'), 'no shell')
  for (const n of ['codebase-memory-mcp_search_graph', 'codebase-memory-mcp_index_status', 'fff_grep', 'fff_find_files', 'fff_multi_grep']) assert.ok(t.includes(n), n)
  assert.ok(!/\bmcp__/.test(t), 'no Claude Code MCP spelling')
})

test('the manifest ships .claude/adapters/', () => {
  const m = JSON.parse(readFileSync(join(root, '.claude/framework.json'), 'utf8'))
  assert.ok(m.include.includes('adapters/'), 'include adapters/')
})
