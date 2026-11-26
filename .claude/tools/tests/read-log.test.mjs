import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { logPath, mainCheckout, readRow } from '../lib/read-log.mjs'

const HOOK = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'hooks', 'read-log.sh')
const CANARY = 'CANARY-7f3a'
const NOW = new Date('2026-11-26T10:00:00.000Z')

const readPayload = (extra = {}, input = {}) => ({
  session_id: 's1',
  agent_id: 'a1',
  agent_type: 'implementer',
  cwd: '/w',
  tool_name: 'Read',
  tool_input: { file_path: '/w/x.mjs', ...input },
  tool_response: CANARY + 'x'.repeat(1000 - CANARY.length),
  ...extra,
})

test('Read row: numbers and paths only, canary absent', () => {
  const row = readRow(readPayload(), NOW)
  assert.deepEqual(row, {
    ts: '2026-11-26T10:00:00.000Z',
    session: 's1',
    agent_id: 'a1',
    agent_type: 'implementer',
    tool: 'Read',
    path: '/w/x.mjs',
    symbol: null,
    chars: 1000,
    partial: false,
    cwd: '/w',
  })
  assert.ok(!JSON.stringify(row).includes(CANARY))
})

test('Read with offset or limit is partial', () => {
  assert.equal(readRow(readPayload({}, { offset: 10 }), NOW).partial, true)
  assert.equal(readRow(readPayload({}, { limit: 5 }), NOW).partial, true)
})

test('no agent_type is main; no session is null', () => {
  const row = readRow(readPayload({ agent_type: undefined, session_id: undefined }), NOW)
  assert.equal(row.agent_type, 'main')
  assert.equal(row.session, null)
})

test('object tool_response counts its JSON length', () => {
  const resp = { a: 'b' }
  assert.equal(readRow(readPayload({ tool_response: resp }), NOW).chars, JSON.stringify(resp).length)
  assert.equal(readRow(readPayload({ tool_response: undefined }), NOW).chars, 0)
})

test('get_code_snippet row has the symbol and no path', () => {
  const row = readRow({
    tool_name: 'mcp__codebase-memory-mcp__get_code_snippet',
    tool_input: { qualified_name: 'proj.mod.fn' },
    tool_response: { source: CANARY },
  }, NOW)
  assert.equal(row.symbol, 'proj.mod.fn')
  assert.equal(row.path, null)
  assert.equal(row.partial, false)
  assert.ok(!JSON.stringify(row).includes(CANARY))
})

test('other tools and junk give null without throwing', () => {
  assert.equal(readRow({ tool_name: 'Bash', tool_input: { command: 'ls' } }, NOW), null)
  for (const v of [undefined, null, {}, 'x', 5, []]) assert.equal(readRow(v, NOW), null)
})

test('mainCheckout strips the worktree suffix', () => {
  assert.equal(mainCheckout('/a/b/.worktrees/S27-x'), '/a/b')
  assert.equal(mainCheckout('/a/b/.worktrees/S27-x/sub'), '/a/b')
  assert.equal(mainCheckout('/a/b'), '/a/b')
  assert.equal(logPath('/a/b/.worktrees/S27-x'), '/a/b/.claude/.cache/reads.jsonl')
})

function run(tmp, input, project) {
  const r = spawnSync('bash', [HOOK], { input, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: project } })
  assert.equal(r.status, 0, r.stderr)
  assert.equal(r.stdout, '')
  assert.equal(r.stderr, '')
}

test('hook appends one line per read to the main checkout log, silently', () => {
  const tmp = realpathSync(mkdtempSync(join(tmpdir(), 'read-log-')))
  try {
    const project = join(tmp, '.worktrees', 'S1-x')
    mkdirSync(project, { recursive: true })
    const log = join(tmp, '.claude', '.cache', 'reads.jsonl')
    run(tmp, JSON.stringify(readPayload()), project)
    let lines = readFileSync(log, 'utf8').trim().split('\n')
    assert.equal(lines.length, 1)
    assert.equal(JSON.parse(lines[0]).chars, 1000)
    assert.ok(!lines[0].includes(CANARY))
    run(tmp, JSON.stringify(readPayload()), project)
    lines = readFileSync(log, 'utf8').trim().split('\n')
    assert.equal(lines.length, 2)
    assert.ok(!existsSync(join(project, '.claude')))
  } finally { rmSync(tmp, { recursive: true, force: true }) }
})

test('hook: unparseable input and other tools write nothing', () => {
  const tmp = realpathSync(mkdtempSync(join(tmpdir(), 'read-log-')))
  try {
    run(tmp, 'not json', tmp)
    run(tmp, JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'ls' }, tool_response: 'x' }), tmp)
    assert.ok(!existsSync(join(tmp, '.claude', '.cache', 'reads.jsonl')))
  } finally { rmSync(tmp, { recursive: true, force: true }) }
})
