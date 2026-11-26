import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cargoDecision, hasCargo, cargoProgram, insideWorktree, parseMarker } from '../lib/cargo-gate.mjs'

const RW = '/w/run'
const HOME = '/h'
const LIVE = { kind: 'live', worktree: RW, pid: 4242 }
const NONE = { kind: 'none' }
const BAD = { kind: 'bad', why: 'x' }
const DEAD = { kind: 'dead', worktree: RW, pid: 4242 }

// [command, cwd, marker, expected, home?]
const ROWS = [
  ['cd /w/run && cargo test', '/elsewhere', LIVE, 'deny'],
  ['cargo build', '/w/run/crates/x', LIVE, 'deny'],
  ['cd crates && cargo t', '/w/run', LIVE, 'deny'],
  ['cd .. && cargo t', '/w/run', LIVE, 'allow'],
  ['(cd /w/run && cargo t)', '/elsewhere', LIVE, 'deny'],
  ['cd /w/run; cargo t', '/elsewhere', LIVE, 'deny'],
  ['cd /w/run || exit; cargo t', '/elsewhere', LIVE, 'deny'],
  ['CARGO_TARGET_DIR=/tmp/t cargo build', '/w/run', LIVE, 'deny'],
  ["bash -c 'cd /w/run && cargo t'", '/elsewhere', LIVE, 'deny'],
  ["timeout 60 /bin/bash -lc 'cd /w/run && cargo t'", '/elsewhere', LIVE, 'deny'],
  ["eval 'cd /w/run && cargo t'", '/elsewhere', LIVE, 'deny'],
  ['cargo test --manifest-path /w/run/Cargo.toml', '/elsewhere', LIVE, 'deny'],
  ['cargo test --manifest-path=/w/run/Cargo.toml', '/elsewhere', LIVE, 'deny'],
  ['cargo test', '/w/other', LIVE, 'allow'],
  ['cargo test', '/w/run-old', LIVE, 'allow'],
  ['cargo test', '/w/run/.worktrees/S9-x', LIVE, 'allow'],
  ['cd /w/run/.worktrees/S9-x && cargo t', '/elsewhere', LIVE, 'allow'],
  ['cargo test', '/w/run', NONE, 'allow'],
  ['cargo test', '/w/run', BAD, 'ask'],
  ['cargo test', '/w/run', DEAD, 'ask'],
  ['cd - && cargo t', '/elsewhere', LIVE, 'ask'],
  ['cd "$X" && cargo t', '/elsewhere', LIVE, 'ask'],
  ['cargo t', 'relative/dir', LIVE, 'ask'],
  ['cargo t', undefined, LIVE, 'ask'],
  ['cd && cargo t', '/elsewhere', LIVE, 'deny', '/w/run'],
  ['cd ~ && cargo t', '/elsewhere', LIVE, 'deny', '/w/run'],
  ['cd ~/crates && cargo t', '/elsewhere', LIVE, 'deny', '/w/run'],
  ['cd -P /w/run && cargo t', '/elsewhere', LIVE, 'deny'],
  ['pushd /w/run && cargo t', '/elsewhere', LIVE, 'deny'],
  ["git commit -m 'cargo test in /w/run'", '/w/run', LIVE, 'allow'],
  ['grep -rn cargo .', '/w/run', LIVE, 'allow'],
  ['grep cargo Cargo.toml', '/w/run', LIVE, 'allow'],
  ['echo cargo', '/w/run', LIVE, 'allow'],
  ['which cargo', '/w/run', LIVE, 'allow'],
  ['man cargo', '/w/run', LIVE, 'allow'],
  ['command -v cargo', '/w/run', LIVE, 'allow'],
  ['git log --grep cargo', '/w/run', LIVE, 'allow'],
  ['timeout 60 cargo test', '/w/run', LIVE, 'deny'],
  ['timeout -s KILL 60 cargo test', '/w/run', LIVE, 'deny'],
  ['env RUSTFLAGS=x cargo t', '/w/run', LIVE, 'deny'],
  ['env -i -u HOME cargo t', '/w/run', LIVE, 'deny'],
  ['RUST_LOG=1 cargo t', '/w/run', LIVE, 'deny'],
  ['nice -n 5 cargo build', '/w/run', LIVE, 'deny'],
  ['~/.cargo/bin/cargo t', '/w/run', LIVE, 'deny'],
  ['/usr/bin/time cargo t', '/w/run', LIVE, 'deny'],
  ['rustup run stable cargo t', '/w/run', LIVE, 'deny'],
  ['nohup command exec cargo t', '/w/run', LIVE, 'deny'],
  ['if cargo t; then echo; fi', '/w/run', LIVE, 'deny'],
  ['if x; then cargo t; fi', '/w/run', LIVE, 'deny'],
  ['if x; then :; elif cargo t; then :; fi', '/w/run', LIVE, 'deny'],
  ['if x; then :; else cargo t; fi', '/w/run', LIVE, 'deny'],
  ['while cargo t; do :; done', '/w/run', LIVE, 'deny'],
  ['until cargo t; do :; done', '/w/run', LIVE, 'deny'],
  ['for x in a; do cargo t; done', '/w/run', LIVE, 'deny'],
  ['{ cargo t; }', '/w/run', LIVE, 'deny'],
  ['( cargo t )', '/w/run', LIVE, 'deny'],
  ['! cargo t', '/w/run', LIVE, 'deny'],
  ['! { cargo t; }', '/w/run', LIVE, 'deny'],
  ['if cd /w/run; then cargo t; fi', '/elsewhere', LIVE, 'deny'],
  ['{ cd /w/run; cargo t; }', '/elsewhere', LIVE, 'deny'],
  ['for x in a; do cd /w/run && cargo t; done', '/elsewhere', LIVE, 'deny'],
  ['! cd /w/run || cargo t', '/elsewhere', LIVE, 'deny'],
  ['builtin cd /w/run && cargo t', '/elsewhere', LIVE, 'deny'],
  ['if builtin cd /w/run; then cargo t; fi', '/elsewhere', LIVE, 'deny'],
  ['builtin pushd /w/run && cargo t', '/elsewhere', LIVE, 'deny'],
  ["bash -c 'if cargo t; then :; fi'", '/w/run', LIVE, 'deny'],
  ["bash -c '{ cd /w/run; cargo t; }'", '/elsewhere', LIVE, 'deny'],
  ["bash -c 'builtin cd /w/run && cargo t'", '/elsewhere', LIVE, 'deny'],
  ["if true; then bash -c 'cd /w/run && cargo t'; fi", '/elsewhere', LIVE, 'deny'],
  ['if cd /w/other; then cargo t; fi', '/elsewhere', LIVE, 'allow'],
  ['if grep cargo x; then echo cargo; fi', '/w/run', LIVE, 'allow'],
  ['{ echo cargo; }', '/w/run', LIVE, 'allow'],
]

for (const [command, cwd, marker, expected, home] of ROWS) {
  test(`${command} in ${cwd} (${marker.kind}) -> ${expected}`, () => {
    const r = cargoDecision({ command, cwd, home: home ?? HOME, marker })
    assert.equal(r.decision, expected, r.why)
    if (expected !== 'allow') {
      assert.equal(typeof r.why, 'string')
      assert.ok(r.why.length > 0)
    }
    if (marker.kind === 'live' && expected !== 'allow') assert.ok(r.why.includes(RW), r.why)
    if (marker.kind === 'bad' && expected === 'ask') assert.ok(r.why.includes('x'), r.why)
    if (marker.kind === 'dead') assert.ok(r.why.includes(RW) && r.why.includes('4242'), r.why)
  })
}

test('ls is allowed under any marker', () => {
  for (const marker of [NONE, BAD, DEAD, LIVE, null, undefined, { kind: 'weird' }]) {
    assert.equal(cargoDecision({ command: 'ls', cwd: '/w/run', home: HOME, marker }).decision, 'allow')
  }
})

test('a bad marker matters only with cargo', () => {
  assert.equal(cargoDecision({ command: 'git status && echo cargo', cwd: '/w/run', home: HOME, marker: BAD }).decision, 'allow')
})

test('the strongest decision wins over all cargo segments', () => {
  assert.equal(cargoDecision({ command: 'cd /x && cargo t; cd - && cargo t; cd /w/run && cargo b', cwd: '/elsewhere', home: HOME, marker: LIVE }).decision, 'deny')
  assert.equal(cargoDecision({ command: 'cargo t; cd - && cargo t', cwd: '/elsewhere', home: HOME, marker: LIVE }).decision, 'ask')
})

test('never throws, always a decision object', () => {
  const inputs = [undefined, null, {}, { command: 42 }, { command: 'cargo t', marker: null }, { command: 'cargo t', cwd: '/w/run', marker: { kind: 'live' } }, { command: 'cargo t', cwd: '/w/run', marker: { kind: 'live', worktree: 'rel', pid: 5 } }]
  for (const input of inputs) {
    const r = cargoDecision(input)
    assert.ok(['allow', 'deny', 'ask'].includes(r.decision))
    assert.equal(typeof r.why, 'string')
  }
  const nullMarker = cargoDecision({ command: 'cargo t', cwd: '/w/run', home: HOME, marker: null })
  assert.equal(nullMarker.decision, 'ask')
  assert.ok(nullMarker.why.length > 0)
  const malformed = cargoDecision({ command: 'cargo t', cwd: '/w/run', home: HOME, marker: { kind: 'live', worktree: 'rel', pid: 5 } })
  assert.equal(malformed.decision, 'ask')
})

test('insideWorktree', () => {
  const rows = [
    ['/w/run', '/w/run', true],
    ['/w/run/', '/w/run', true],
    ['/w/run/a/../b', '/w/run', true],
    ['/w/run//a', '/w/run/', true],
    ['/w/run/.worktrees', '/w/run', true],
    ['/w/run/.worktrees/S9-x', '/w/run', false],
    ['/w/run/.worktrees/S9-x/crates', '/w/run', false],
    ['/w/run/../other', '/w/run', false],
    ['/w/runx', '/w/run', false],
    ['rel', '/w/run', false],
    [undefined, '/w/run', false],
  ]
  for (const [dir, wt, expected] of rows) assert.equal(insideWorktree(dir, wt), expected, `${dir} in ${wt}`)
})

test('parseMarker', () => {
  assert.deepEqual(parseMarker(null), { kind: 'none' })
  for (const text of ['{', '{"pid":1,"worktree":"/w/run"}', '{"pid":"12","worktree":"/w/run"}', '{"pid":12,"worktree":"rel/path"}', '{"pid":12}', 'null', '12', '[]', '{"pid":12.5,"worktree":"/w/run"}']) {
    const m = parseMarker(text)
    assert.equal(m.kind, 'bad', text)
    assert.ok(typeof m.why === 'string' && m.why.length > 0, text)
  }
  assert.deepEqual(parseMarker('{"pid":12,"worktree":"/w/run"}'), { kind: 'live', worktree: '/w/run', pid: 12 })
})

test('hasCargo and cargoProgram', () => {
  assert.equal(hasCargo('cargo t'), true)
  assert.equal(hasCargo("sh -c \"bash -c 'cargo t'\""), true)
  assert.equal(hasCargo('echo cargo'), false)
  assert.equal(hasCargo(42), false)
  assert.equal(cargoProgram(['A=1', 'env', 'B=2', 'cargo', 't']), true)
  assert.equal(cargoProgram(['/x/cargo']), true)
  assert.equal(cargoProgram(['grep', 'cargo']), false)
  assert.equal(cargoProgram([]), false)
})
