import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HOOK = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'hooks', 'guard-write-scope.sh')
const PROJECT = '/work/project'

// → { status, decision, reason } for one PreToolUse payload.
function run(toolName, filePath, allowed, project = PROJECT) {
  const input = JSON.stringify({ tool_name: toolName, tool_input: { file_path: filePath } })
  const r = spawnSync('bash', [HOOK, ...allowed], {
    input,
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: project },
  })
  const out = r.stdout.trim()
  const parsed = out === '' ? null : JSON.parse(out)
  return {
    status: r.status,
    decision: parsed?.hookSpecificOutput?.permissionDecision ?? null,
    reason: parsed?.hookSpecificOutput?.permissionDecisionReason ?? '',
  }
}

const PLANNER = ['docs/superpowers/plans', '.superpowers/sdd']

const rows = [
  // [tool, path, allowed dirs, expected decision (null = allowed)]
  ['Edit', 'docs/superpowers/plans/x.md', PLANNER, null],
  ['Write', 'docs/superpowers/plans/x.md', PLANNER, null],
  ['Edit', '.superpowers/sdd/p/task-1-brief.md', PLANNER, null],
  ['Edit', 'crates/world-core/src/lib.rs', PLANNER, 'deny'],
  ['Write', 'crates/world-core/src/lib.rs', PLANNER, 'deny'],
  ['Edit', `${PROJECT}/docs/superpowers/plans/x.md`, PLANNER, null],
  ['Edit', `${PROJECT}/crates/world-core/src/lib.rs`, PLANNER, 'deny'],
  ['Edit', `${PROJECT}/docs/superpowers/plans`, PLANNER, null],
  // a path that merely starts with an allowed name is not inside it
  ['Edit', 'docs/superpowers/plans-old/x.md', PLANNER, 'deny'],
  ['Edit', '.superpowers/sdd-old/x.md', PLANNER, 'deny'],
  // `..` cannot climb out of an allowed directory
  ['Edit', 'docs/superpowers/plans/../../../CLAUDE.md', PLANNER, 'deny'],
  ['Write', `${PROJECT}/.superpowers/sdd/../../crates/x.rs`, PLANNER, 'deny'],
  // `..` that stays inside is fine
  ['Edit', 'docs/superpowers/plans/a/../b.md', PLANNER, null],
  // absolute paths outside the project
  ['Edit', '/etc/passwd', PLANNER, 'deny'],
  ['Edit', '/work/project-other/docs/superpowers/plans/x.md', PLANNER, 'deny'],
  // a task worktree one level under .worktrees/ counts, only for the allowed dirs
  ['Edit', '.worktrees/foo/docs/superpowers/plans/x.md', PLANNER, null],
  ['Write', `${PROJECT}/.worktrees/foo/.superpowers/sdd/p/task-1-brief.md`, PLANNER, null],
  ['Edit', '.worktrees/foo/crates/x.rs', PLANNER, 'deny'],
  ['Edit', '.worktrees-old/foo/docs/superpowers/plans/x.md', PLANNER, 'deny'],
  ['Edit', '.worktrees/a/b/docs/superpowers/plans/x.md', PLANNER, 'deny'],
  ['Edit', '.worktrees/docs/superpowers/plans/x.md', PLANNER, 'deny'],
  ['Edit', '.worktrees/foo/docs/superpowers/plans/../../../crates/x.rs', PLANNER, 'deny'],
  ['Edit', '.worktrees/foo/.superpowers/sdd/p/x.md', ['.superpowers/sdd'], null],
  ['Edit', '.worktrees/foo/docs/superpowers/plans/x.md', ['.superpowers/sdd'], 'deny'],
  // the reviewer's narrower scope
  ['Edit', '.superpowers/sdd/p/task-1-review.md', ['.superpowers/sdd'], null],
  ['Edit', 'docs/superpowers/plans/x.md', ['.superpowers/sdd'], 'deny'],
]

for (const [tool, path, allowed, expected] of rows) {
  test(`${tool} ${path} with [${allowed.join(', ')}] is ${expected ?? 'allowed'}`, () => {
    const r = run(tool, path, allowed)
    assert.equal(r.decision, expected)
    assert.equal(r.status, 0)
  })
}

test('a denial names the allowed directories and the attempted path', () => {
  const r = run('Edit', 'crates/world-core/src/lib.rs', PLANNER)
  assert.equal(r.decision, 'deny')
  assert.match(r.reason, /docs\/superpowers\/plans/)
  assert.match(r.reason, /\.superpowers\/sdd/)
  assert.match(r.reason, /crates\/world-core\/src\/lib\.rs/)
})

test('no allowed directories means no restriction', () => {
  assert.equal(run('Edit', 'crates/x.rs', []).decision, null)
})

test('a payload without a file path is allowed', () => {
  const r = spawnSync('bash', [HOOK, '.superpowers/sdd'], {
    input: JSON.stringify({ tool_name: 'Edit', tool_input: {} }),
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: PROJECT },
  })
  assert.equal(r.status, 0)
  assert.equal(r.stdout.trim(), '')
})

test('unparseable input is allowed rather than failing the session', () => {
  const r = spawnSync('bash', [HOOK, '.superpowers/sdd'], {
    input: 'not json',
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: PROJECT },
  })
  assert.equal(r.status, 0)
  assert.equal(r.stdout.trim(), '')
})

// Tokens: a temp project carrying the core reader, with an optional .claude/paths.json.
const LIB = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'core', 'lib', 'artifact-paths.mjs')
function project(config) {
  const root = mkdtempSync(join(tmpdir(), 'guard-tok-'))
  mkdirSync(join(root, '.claude', 'core', 'lib'), { recursive: true })
  copyFileSync(LIB, join(root, '.claude', 'core', 'lib', 'artifact-paths.mjs'))
  if (config !== undefined) writeFileSync(join(root, '.claude', 'paths.json'), config)
  return root
}
const tokenRows = [
  // [config text (undefined = none), path, args, expected]
  [undefined, '.superpowers/sdd/x.md', ['@ledger'], null],
  [undefined, 'src/a', ['@ledger'], 'deny'],
  [undefined, 'docs/superpowers/plans/x.md', ['@plans'], null],
  [undefined, 'docs/superpowers/specs/x.md', ['@specs'], null],
  [undefined, 'docs/superpowers/plans/x.md', ['@ledger'], 'deny'],
  ['{ "ledger": "led" }', 'led/x.md', ['@ledger'], null],
  ['{ "ledger": "led" }', '.worktrees/F1-x/led/x.md', ['@ledger'], null],
  ['{ "ledger": "led" }', '.superpowers/sdd/x.md', ['@ledger'], 'deny'],
  ['{ "ledger": "led" }', 'docs/superpowers/plans/x.md', ['@plans', '@ledger'], null],
  ['not json', '.superpowers/sdd/x.md', ['@ledger'], null],
  ['not json', 'led/x.md', ['@ledger'], 'deny'],
  ['{ "ledger": "../out" }', '.superpowers/sdd/x.md', ['@ledger'], null],
  ['{ "ledger": "../out" }', '../out/x.md', ['@ledger'], 'deny'],
  ['{ "ledger": "/abs" }', '/abs/x.md', ['@ledger'], 'deny'],
  ['{ "ledger": "/abs" }', '.superpowers/sdd/x.md', ['@ledger'], null],
  ['{ "ledger": "led" }', '.superpowers/sdd/x.md', ['.superpowers/sdd'], null],
  [undefined, 'x/y.md', ['@nope'], 'deny'],
]
for (const [config, path, args, expected] of tokenRows) {
  test(`tokens: config ${config ?? '(none)'}, ${path} with [${args.join(', ')}] is ${expected ?? 'allowed'}`, () => {
    const r = run('Edit', path, args, project(config))
    assert.equal(r.decision, expected)
    assert.equal(r.status, 0)
  })
}

test('tokens without the reader under the project fall back to defaults', () => {
  assert.equal(run('Edit', '.superpowers/sdd/x.md', ['@ledger']).decision, null)
  assert.equal(run('Edit', 'src/a', ['@ledger']).decision, 'deny')
})
