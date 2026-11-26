// Pins the /step text for lanes (spec §8.4 to §8.9; plan
// docs/superpowers/plans/2026-11-26-lanes.md, S26). Presence and placement of
// wording only; behaviour is checked by the first runs (spec §10.1).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8')
const skill = read('../../skills/step/SKILL.md')

function section(text, start, end) {
  const a = text.indexOf(start)
  if (a < 0) return ''
  const b = text.indexOf(end, a + start.length)
  return b < 0 ? '' : text.slice(a, b)
}
const flat = (s) => s.replace(/\s+/g, ' ')

const approval = flat(section(skill, '10. **Approval**', '## 3. Owner decisions'))

test('approval writes parallel: on both children of an owner-named pair', () => {
  assert.ok(approval, 'section 2.10')
  assert.ok(approval.includes('names the pair') || approval.includes('owner names'), 'the owner names the pair')
  for (const w of ['parallel:', 'files they share', 'merge order', 'both children', 'approval commit']) {
    assert.ok(approval.includes(w), w)
  }
})

test('the one-off adds parallel: to an older umbrella before the second lane starts', () => {
  for (const w of ['one-off', 'before the second lane starts', "owner's yes"]) {
    assert.ok(approval.includes(w), w)
  }
})

test('section 2 ends with the Lanes paragraph', () => {
  assert.ok(approval.includes('**Lanes.**'))
})

const lanes = flat(section(skill, '**Lanes.**', '## 3. Owner decisions'))
const worktreeItem = flat(section(skill, '1. Create the worktree', '2. In the worktree'))

test('a lane has its own worktree, cut from a main that holds its dependencies, and its own target directory', () => {
  assert.ok(lanes, 'the Lanes paragraph')
  assert.ok(lanes.includes('holds all its dependencies') || lanes.includes('every part it depends on'), 'dependencies on main')
  for (const w of ['one worktree per', 'target directory', 'CARGO_TARGET_DIR']) {
    assert.ok(lanes.includes(w), w)
  }
})

test('two concurrent full checks are measured once and a lock serializes builds that do not fit', () => {
  for (const w of ['/usr/bin/time -v', 'peak', 'lanes-build-measure.md', '80%', 'flock', 'builds: serialized', 'once']) {
    assert.ok(lanes.includes(w), w)
  }
})

test('section 2.1 cuts a lane worktree only when what its part depends on is on main', () => {
  assert.ok(worktreeItem, 'section 2.1')
  for (const w of ['lane', 'depends on']) {
    assert.ok(worktreeItem.includes(w), w)
  }
})

test('the builds: line goes on main in its own commit and each lane reads the repo root copy', () => {
  for (const w of [
    'on `main` in its own commit',
    'the umbrella item and `.claude/backlog.md`',
    '--root <repo root>` (write mode, exit 0)',
    'before the second lane starts its first task',
    "reads the `builds:` line from the repo root's copy of the umbrella item before it spawns an agent that runs a full check",
    'not as a link',
    'its spawn prompt says so',
  ]) {
    assert.ok(lanes.includes(w), w)
  }
})

test('the measurement uses a detached throwaway worktree of the sibling lane branch, never its checkout', () => {
  for (const w of [
    "never runs in the sibling lane's checkout",
    'git worktree add .worktrees/lanes-measure <sibling lane branch> --detach',
    'git worktree remove .worktrees/lanes-measure',
    "that worktree's own default target directory",
  ]) {
    assert.ok(lanes.includes(w), w)
  }
  assert.ok(!lanes.includes('in both worktrees at once'), 'no run in the two lane worktrees')
})

test('a missing /usr/bin/time stops the step for the owner with no substitute', () => {
  for (const w of ['`/usr/bin/time` is missing', 'owner to install GNU `time`', 'no substitute']) {
    assert.ok(lanes.includes(w), w)
  }
})
