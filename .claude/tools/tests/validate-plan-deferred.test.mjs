import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const CLI = join(dirname(fileURLToPath(import.meta.url)), '..', 'validate-plan.mjs')

const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
  return p
}

// S1 holds one open record touching tools/lib/; the plan is S2's.
const makeRoot = (status) => {
  const root = mkdtempSync(join(tmpdir(), 'validate-plan-deferred-'))
  put(
    root,
    '.claude/backlog/items/S1-first.md',
    [
      '---',
      'id: S1',
      'title: "first"',
      'kind: step',
      'status: closed',
      'order: 1',
      '---',
      '## Evidence',
      '',
      '## Decisions',
      '',
      '## Deferred',
      '- S1-D1 — a check is missing',
      '  - from: `.superpowers/sdd/x/branch-review.md`',
      '  - touches: `tools/lib/other.mjs`',
      '  - state: 2026-11-25 — open',
      '',
    ].join('\n'),
  )
  put(root, '.claude/backlog/items/S2-second.md', `---\nid: S2\ntitle: "second"\nkind: step\nstatus: ${status}\norder: 2\n---\n## Evidence\n\n## Decisions\n`)
  return root
}

const plan = (section = '') =>
  [
    '# Plan',
    '',
    '**Goal:** Do the thing.',
    '',
    '**Spec:** `docs/spec.md`',
    '',
    '**Backlog item:** S2',
    '',
    '## Global Constraints',
    '',
    '- none',
    '',
    '## Review Focus',
    '',
    '- all',
    '',
    section,
    '### Context',
    '',
    'Excerpts.',
    '',
    '### Task 1: Thing',
    '',
    '**Files:**',
    '- Create: `tools/lib/a.mjs`',
    '',
    '- [ ] **Step 1: Write it.**',
    '- [ ] **Step 2: Commit** `feat: thing`.',
    '',
  ].join('\n')

const validate = (text, root) => {
  const file = put(mkdtempSync(join(tmpdir(), 'validate-plan-deferred-file-')), 'plan.md', text)
  const r = spawnSync(process.execPath, [CLI, file, '--root', root], { encoding: 'utf8' })
  return { code: r.status, out: r.stdout }
}

test('a plan meeting an open record without the section exits 1 with deferred-section', () => {
  const r = validate(plan(), makeRoot('planned'))
  assert.equal(r.code, 1, r.out)
  assert.match(r.out, /^- ✗ deferred-section — .*S1-D1/m)
})

test('the same plan with a taken line exits 0', () => {
  const r = validate(plan('## Deferred records\n\n- S1-D1 — taken — Task 1\n'), makeRoot('planned'))
  assert.equal(r.code, 0, r.out)
  assert.equal(r.out.trim(), '')
})

test('the same plan whose item is closed exits 0 without the section', () => {
  const r = validate(plan(), makeRoot('closed'))
  assert.equal(r.code, 0, r.out)
})
