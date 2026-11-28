import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const CLI = join(HERE, '..', 'validate-plan.mjs')
const planner = readFileSync(join(HERE, '..', '..', 'agents', 'planner.md'), 'utf8')
const skill = readFileSync(join(HERE, '..', '..', 'skills', 'step', 'SKILL.md'), 'utf8')

const PATH = 'S43 (S20 › S33 › S43)'

const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
  return p
}

test('planner.md Plan format shows the id followed once by its path', () => {
  const from = planner.indexOf('**Plan format.**')
  const to = planner.indexOf('**What validate-plan checks.**')
  assert.ok(from >= 0 && to > from)
  const slice = planner.slice(from, to)
  assert.ok(slice.includes('**Backlog item:** ' + PATH), slice)
  assert.ok(slice.includes('parent:'), slice)
})

test('SKILL.md has one Unit path paragraph between Spawn labels and Measures', () => {
  const marker = '**Unit path.**'
  assert.equal(skill.split(marker).length - 1, 1)
  const at = skill.indexOf(marker)
  assert.ok(at > skill.indexOf('**Spawn labels.**'))
  assert.ok(at < skill.indexOf('**Measures.**'))
})

test('the Unit path paragraph names the path form, parent:, description and id alone', () => {
  const at = skill.indexOf('**Unit path.**')
  assert.ok(at >= 0)
  const rest = skill.slice(at)
  const end = rest.indexOf('\n\n')
  const para = end < 0 ? rest : rest.slice(0, end)
  for (const needle of [PATH, 'parent:', 'description', 'id alone']) {
    assert.ok(para.includes(needle), needle + ' missing from: ' + para)
  }
})

test('section 1.2 matches a plan by the id its Backlog item line names first', () => {
  assert.ok(skill.includes('names this id first'))
})

test('validate-plan accepts a Backlog item line with a path after the id', () => {
  const root = mkdtempSync(join(tmpdir(), 'layer-labels-'))
  put(root, '.claude/backlog/items/S43-thing.md', '---\nid: S43\ntitle: "thing"\nkind: step\nstatus: planned\norder: 43\nparent: S33\n---\n## Evidence\n\n## Decisions\n')
  const text = [
    '# Plan',
    '',
    '**Goal:** Do the thing.',
    '',
    '**Spec:** `docs/spec.md`',
    '',
    '**Backlog item:** ' + PATH,
    '',
    '## Global Constraints',
    '',
    '- none',
    '',
    '## Review Focus',
    '',
    '- all',
    '',
    '### Context',
    '',
    'Excerpts.',
    '',
    '### Task 1: Thing 1',
    '',
    '**Files:**',
    '- Create: `a1.mjs`',
    '',
    '- [ ] **Step 1: Write it.**',
    '- [ ] **Step 2: Commit** `feat: thing 1`.',
    '',
  ].join('\n')
  const file = put(mkdtempSync(join(tmpdir(), 'layer-labels-plan-')), 'plan.md', text)
  const r = spawnSync(process.execPath, [CLI, '--root', root, file], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.ok(!r.stdout.includes('header-backlog-item'), r.stdout)
  assert.ok(!r.stdout.includes('backlog-item-unknown'), r.stdout)
})
