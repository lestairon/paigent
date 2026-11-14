import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isPaidRun } from '../lib/paid-run.mjs'

const HOOK = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'hooks', 'paid-run-gate.sh')

const rows = [
  ['scripts/run-real.sh run', true],
  // run-worlds.sh: run and certify are paid, check is free
  ['AW_DB_SUFFIX=run KEY_LEFT=3.10 scripts/run-worlds.sh run 2026-11-vs-pilot', true],
  ['scripts/run-worlds.sh certify 2026-11-vs-s1 2026-11-vs-s2', true],
  ['bash -c "scripts/run-worlds.sh run d"', true],
  ['cd /r && setsid nohup scripts/run-worlds.sh run d > l 2>&1 &', true],
  ['timeout 7200 scripts/run-worlds.sh run>log d', true],
  ['AW_DB_SUFFIX=run KEY_LEFT=3.10 scripts/run-worlds.sh check 2026-11-vs-pilot', false],
  ['cat scripts/run-worlds.sh', false],
  ['git commit -m "run-worlds.sh run documented"', false],
  // flag=value spellings of the lab program
  ['cargo run --bin=lab -- --openrouter', true],
  ['cargo run -p=lab -- --openrouter --max-usd 1', true],
  ['cargo run --package=lab -- --openrouter --dry-run', false],
  ['AW_RUN_DIR=2026-11-d1-shock AW_DB=agent-world-d1-2 bash ./scripts/run-real.sh resume', true],
  ['cd /repo && setsid nohup scripts/run-real.sh certify > log 2>&1 &', true],
  ['target/release/lab --openrouter --roster r.json --max-usd 2.00', true],
  ['scripts/run-real.sh dry-run 2.00', false],
  ['scripts/run-real.sh resume-check', false],
  ['scripts/run-real.sh fill-delta 2.7 1.6', false],
  ['target/release/lab --openrouter --dry-run', false],
  ['git commit -m "fix: run-real.sh run refuses agent-world"', false],
  ['cat scripts/run-real.sh', false],
  ['echo run > x; scripts/run-real.sh run', true],
  // a single & separates segments; the & in 2>&1, &> and >& does not
  ['sleep 1 & scripts/run-real.sh run', true],
  ['scripts/run-real.sh dry-run 2.00 2>&1', false],
  ['echo hi &> log; scripts/run-real.sh certify', true],
  ['echo hi >& log', false],
  // shell -c strings are scanned as commands
  ['bash -c "scripts/run-real.sh run"', true],
  ["sh -c 'cd /repo && scripts/run-real.sh certify'", true],
  ['sudo zsh -c "target/release/lab --openrouter"', true],
  ['eval "scripts/run-real.sh resume"', true],
  ['bash -c "scripts/run-real.sh dry-run 2.00"', false],
  // quoted text of a non-shell program is not a segment
  ['git commit -m "bash -c \'scripts/run-real.sh run\'"', false],
  ['echo "scripts/run-real.sh run"', false],
  // wrappers
  ['sudo env AW_DB=x scripts/run-real.sh run', true],
  ['nohup target/release/lab --openrouter --max-usd 1 &', true],
  ['lab --openrouter', true],
  ['./lab --openrouter --dry-run', false],
  ['lab --roster r.json', false],
  ['scripts/run-real.sh', false],
  // fix round 1: wrappers, glued redirects, keywords, cargo run
  ['timeout 7200 scripts/run-real.sh run', true],
  ['time scripts/run-real.sh run', true],
  ['exec scripts/run-real.sh run', true],
  ['nice -n 10 scripts/run-real.sh run', true],
  ['stdbuf -oL scripts/run-real.sh run | tee log', true],
  ['command scripts/run-real.sh run', true],
  ['bash -x scripts/run-real.sh run', true],
  ['bash -e ./scripts/run-real.sh certify', true],
  ['env -u FOO scripts/run-real.sh run', true],
  ['scripts/run-real.sh run>log 2>&1', true],
  ['{ scripts/run-real.sh run; }', true],
  ['if true; then scripts/run-real.sh run; fi', true],
  ['! scripts/run-real.sh run', true],
  ['cargo run --release --bin lab -- --openrouter --max-usd 1', true],
  ['cargo run -p lab -- --openrouter --dry-run', false],
  ['timeout 5 bash -c "scripts/run-real.sh run"', true],
  ['bash -x -c "scripts/run-real.sh resume"', true],
  ['git commit -m "run-real.sh run fixed"', false],
  ['scripts/run-real.sh dry-run 2.00>log', false],
]

for (const [command, paid] of rows) {
  test(`isPaidRun(${JSON.stringify(command)}) is ${paid}`, () => {
    const r = isPaidRun(command)
    assert.equal(r.paid, paid, r.why)
    assert.equal(typeof r.why, 'string')
  })
}

const hook = (stdin) => {
  const r = spawnSync('bash', [HOOK], { input: stdin, encoding: 'utf8' })
  return { code: r.status, out: r.stdout }
}
const input = (command) => JSON.stringify({ tool_name: 'Bash', tool_input: { command } })

test('hook asks for a paid command', () => {
  const r = hook(input('scripts/run-real.sh run'))
  assert.equal(r.code, 0)
  const j = JSON.parse(r.out)
  assert.equal(j.hookSpecificOutput.hookEventName, 'PreToolUse')
  assert.equal(j.hookSpecificOutput.permissionDecision, 'ask')
  assert.match(j.hookSpecificOutput.permissionDecisionReason, /^Paid run: .*\. Owner approval is required for every paid run\.$/)
})

test('hook called by a relative path from the worktree root asks for a paid command and not for a commit message', () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
  const rel = (stdin) => {
    const r = spawnSync('bash', ['.claude/hooks/paid-run-gate.sh'], { input: stdin, encoding: 'utf8', cwd: root })
    return { code: r.status, out: r.stdout }
  }
  const paid = rel(input('scripts/run-real.sh run'))
  assert.equal(paid.code, 0)
  const j = JSON.parse(paid.out)
  assert.equal(j.hookSpecificOutput.permissionDecision, 'ask')
  assert.match(j.hookSpecificOutput.permissionDecisionReason, /starts a paid run/)
  const free = rel(input('git commit -m "run-real.sh run fixed"'))
  assert.equal(free.code, 0)
  assert.equal(free.out, '')
})

test('hook prints nothing for a free command', () => {
  const r = hook(input('git status'))
  assert.equal(r.code, 0)
  assert.equal(r.out, '')
})

test('hook fails closed on malformed stdin that mentions run-real.sh', () => {
  const r = hook('{not json scripts/run-real.sh run')
  assert.equal(r.code, 0)
  assert.equal(JSON.parse(r.out).hookSpecificOutput.permissionDecision, 'ask')
})

test('hook fails closed on malformed stdin that mentions run-worlds.sh', () => {
  const r = hook('{not json scripts/run-worlds.sh run 2026-11-vs-s1')
  assert.equal(r.code, 0)
  assert.equal(JSON.parse(r.out).hookSpecificOutput.permissionDecision, 'ask')
})

test('hook fails closed on malformed stdin that mentions --openrouter', () => {
  const r = hook('{not json lab --openrouter')
  assert.equal(r.code, 0)
  assert.equal(JSON.parse(r.out).hookSpecificOutput.permissionDecision, 'ask')
})

test('hook prints nothing on malformed stdin without a paid marker', () => {
  const r = hook('{not json at all')
  assert.equal(r.code, 0)
  assert.equal(r.out, '')
})

test('hook fails closed when node is not on PATH and stdin mentions run-real.sh', () => {
  const r = spawnSync('/bin/bash', [HOOK], {
    input: input('scripts/run-real.sh run'),
    encoding: 'utf8',
    env: { PATH: '/nonexistent' },
  })
  assert.equal(r.status, 0)
  assert.equal(JSON.parse(r.stdout).hookSpecificOutput.permissionDecision, 'ask')
})
