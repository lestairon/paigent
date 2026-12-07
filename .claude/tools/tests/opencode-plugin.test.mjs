import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..', '..', '..')
const PLUGIN = pathToFileURL(join(ROOT, '.claude/adapters/opencode/plugins/pipeline.js')).href
const LIB = join(ROOT, '.claude/tools/lib/read-log.mjs')

function fixture(sub = '') {
  const root = mkdtempSync(join(tmpdir(), 'oc-plugin-'))
  const dir = join(root, sub)
  mkdirSync(join(dir, '.claude/tools/lib'), { recursive: true })
  mkdirSync(join(dir, '.claude/hooks'), { recursive: true })
  cpSync(LIB, join(dir, '.claude/tools/lib/read-log.mjs'))
  writeFileSync(join(dir, '.claude/hooks/session-digest.sh'), 'echo DIGEST-LINE\n')
  return { root, dir }
}

const rows = (root) => {
  const p = join(root, '.claude/.cache/reads.jsonl')
  return existsSync(p)
    ? readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l))
    : []
}

async function hooks(ctx) {
  const mod = await import(PLUGIN)
  assert.deepEqual(Object.keys(mod), ['PipelinePlugin'])
  return mod.PipelinePlugin(ctx)
}

async function call(h, tool, args, session = 's1', callID = 'c1', output = 'abc') {
  const input = { tool, sessionID: session, callID }
  await h['tool.execute.before'](input, { args })
  const out = { title: '', output, metadata: {} }
  await h['tool.execute.after'](input, out)
  return out
}

test('a read appends one row through readRow', async () => {
  const { root, dir } = fixture()
  const h = await hooks({ directory: dir })
  await call(h, 'read', { filePath: '/p/a.md' })
  const r = rows(root)
  assert.equal(r.length, 1)
  assert.equal(r[0].tool, 'Read')
  assert.equal(r[0].path, '/p/a.md')
  assert.equal(r[0].session, 's1')
  assert.equal(r[0].chars, 3)
  assert.equal(r[0].partial, false)
  assert.equal(r[0].agent_type, 'main')
  rmSync(root, { recursive: true, force: true })
})

test('an offset makes the read partial', async () => {
  const { root, dir } = fixture()
  const h = await hooks({ directory: dir })
  await call(h, 'read', { filePath: '/p/a.md', offset: 10 })
  assert.equal(rows(root)[0].partial, true)
  rmSync(root, { recursive: true, force: true })
})

test('a code snippet row is named as the Claude Code tool', async () => {
  const { root, dir } = fixture()
  const h = await hooks({ directory: dir })
  await call(h, 'codebase-memory-mcp_get_code_snippet', { qualified_name: 'm.f' })
  const r = rows(root)
  assert.equal(r.length, 1)
  assert.equal(r[0].tool, 'mcp__codebase-memory-mcp__get_code_snippet')
  assert.equal(r[0].symbol, 'm.f')
  assert.equal(r[0].path, null)
  rmSync(root, { recursive: true, force: true })
})

test('bash writes no row', async () => {
  const { root, dir } = fixture()
  const h = await hooks({ directory: dir })
  await call(h, 'bash', { command: 'ls' })
  assert.deepEqual(rows(root), [])
  rmSync(root, { recursive: true, force: true })
})

test('a worktree directory logs to the main checkout', async () => {
  const { root, dir } = fixture()
  const wt = join(root, '.worktrees/x')
  mkdirSync(join(wt, '.claude/tools/lib'), { recursive: true })
  mkdirSync(join(wt, '.claude/hooks'), { recursive: true })
  cpSync(LIB, join(wt, '.claude/tools/lib/read-log.mjs'))
  writeFileSync(join(wt, '.claude/hooks/session-digest.sh'), 'echo DIGEST-LINE\n')
  const h = await hooks({ directory: wt })
  await call(h, 'read', { filePath: '/p/a.md' })
  assert.equal(rows(root).length, 1)
  assert.equal(existsSync(join(wt, '.claude/.cache/reads.jsonl')), false)
  assert.ok(dir)
  rmSync(root, { recursive: true, force: true })
})

test('the digest is appended once per session', async () => {
  const { root, dir } = fixture()
  const h = await hooks({ directory: dir })
  const first = await call(h, 'bash', {}, 's1', 'c1', 'out')
  assert.ok(first.output.endsWith('--- backlog digest ---\nDIGEST-LINE'), first.output)
  assert.ok(first.output.startsWith('out\n'))
  const second = await call(h, 'bash', {}, 's1', 'c2', 'out')
  assert.equal(second.output, 'out')
  const other = await call(h, 'bash', {}, 's2', 'c3', 'out')
  assert.ok(other.output.endsWith('--- backlog digest ---\nDIGEST-LINE'))
  assert.equal(other.output.split('--- backlog digest ---').length, 2)
  rmSync(root, { recursive: true, force: true })
})

test('a failing digest script adds nothing', async () => {
  const { root, dir } = fixture()
  writeFileSync(join(dir, '.claude/hooks/session-digest.sh'), 'echo PARTIAL\nexit 3\n')
  const h = await hooks({ directory: dir })
  const out = await call(h, 'bash', {}, 's1', 'c1', 'out')
  assert.equal(out.output, 'out')
  rmSync(root, { recursive: true, force: true })
})

test('a missing digest script and a throwing lib never throw and leave the output alone', async () => {
  const { root, dir } = fixture()
  rmSync(join(dir, '.claude/hooks/session-digest.sh'))
  writeFileSync(join(dir, '.claude/tools/lib/read-log.mjs'), 'throw new Error("boom")\n')
  const h = await hooks({ directory: dir })
  const out = await call(h, 'read', { filePath: '/p/a.md' }, 's1', 'c1', 'abc')
  assert.equal(out.output, 'abc')
  assert.deepEqual(rows(root), [])
  const b = await call(h, 'bash', {}, 's1', 'c2', 'abc')
  assert.equal(b.output, 'abc')
  rmSync(root, { recursive: true, force: true })
})
