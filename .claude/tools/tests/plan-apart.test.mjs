// apart-reason: neighbouring tasks that share a test file give a reason (S51).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkPlan, isTestPath } from '../../core/lib/plan-rules.mjs'

const CLI = join(dirname(fileURLToPath(import.meta.url)), '..', 'validate-plan.mjs')
const SHARED = '.claude/tools/tests/x.test.mjs'

// A task whose Files block names the given paths; extra lines go after the steps.
const TASK = (n, files = [], extra = '') => `### Task ${n}: Thing ${n}

**Files:**
- Create: \`a${n}.mjs\`
${files.map((f) => '- Test: \`' + f + '\`').join('\n')}

**Interfaces:**
- Produces: thing ${n}

- [ ] **Step 1: Write it.**
- [ ] **Step 2: Commit** \`feat: thing ${n}\`.
${extra}`

const plan = (tasks, extra = '') => [
  '# Plan\n',
  '**Goal:** Do the thing.\n',
  '**Spec:** `docs/spec.md`\n',
  '**Backlog item:** S1\n',
  '## Global Constraints\n\n- none\n',
  '## Review Focus\n\n- all\n',
  '### Context\n\nExcerpts.\n',
  tasks.join('\n'),
].join('\n') + extra

const apart = (text) => checkPlan(text).filter((f) => f.rule === 'apart-reason')
const msg = (a, b, path) => `Task ${b} names the same test file as Task ${a} (${path}) and gives no **Apart:** reason`

test('two neighbours sharing a test file with no Apart line give one finding', () => {
  const f = apart(plan([TASK(1, [SHARED]), TASK(2, [SHARED])]))
  assert.deepEqual(f, [{ rule: 'apart-reason', message: msg(1, 2, SHARED) }])
})

test('an Apart line with a reason in the second task clears it', () => {
  const t = plan([TASK(1, [SHARED]), TASK(2, [SHARED], '\n**Apart:** different kinds: tool code against agent text\n')])
  assert.deepEqual(apart(t), [])
})

test('an empty Apart line does not clear it', () => {
  for (const line of ['**Apart:**', '**Apart:**   ']) {
    const t = plan([TASK(1, [SHARED]), TASK(2, [SHARED], '\n' + line + '\n')])
    assert.equal(apart(t).length, 1, JSON.stringify(line))
  }
})

test('an Apart line in the first task does not clear it', () => {
  const t = plan([TASK(1, [SHARED], '\n**Apart:** a reason\n'), TASK(2, [SHARED])])
  assert.equal(apart(t).length, 1)
})

test('an Apart line inside a fence does not clear it', () => {
  const t = plan([TASK(1, [SHARED]), TASK(2, [SHARED], '\n~~~text\n**Apart:** a reason\n~~~\n')])
  assert.equal(apart(t).length, 1)
})

test('a shared non-test file gives no finding', () => {
  assert.deepEqual(apart(plan([TASK(1, ['src/a.mjs']), TASK(2, ['src/a.mjs'])])), [])
})

test('a shared fixtures path and a shared tests path without .test. each give a finding', () => {
  for (const p of ['a/fixtures/plan.md', 'a/tests/helper.mjs']) {
    const f = apart(plan([TASK(1, [p]), TASK(2, [p])]))
    assert.deepEqual(f, [{ rule: 'apart-reason', message: msg(1, 2, p) }], p)
  }
})

test('a test path named only in a step line, outside Files, gives no finding', () => {
  const t = plan([TASK(1, [SHARED]), TASK(2, [], '- [ ] **Step 3: Run** \`' + SHARED + '\`.\n')])
  assert.deepEqual(apart(t), [])
})

test('only neighbours count: Tasks 1 and 3 sharing gives no finding', () => {
  assert.deepEqual(apart(plan([TASK(1, [SHARED]), TASK(2, ['b/tests/y.test.mjs']), TASK(3, [SHARED])])), [])
})

test('a superseded task is no neighbour', () => {
  const sup = '\n**Superseded by:** Task 3 (plan rev 1)\n'
  const three = apart(plan([TASK(1, [SHARED]), TASK(2, [SHARED], sup), TASK(3, [SHARED])]))
  assert.deepEqual(three, [])
  const four = apart(plan([TASK(1, [SHARED]), TASK(2, [SHARED], sup), TASK(3, [SHARED]), TASK(4, [SHARED])]))
  assert.deepEqual(four, [{ rule: 'apart-reason', message: msg(3, 4, SHARED) }])
})

test('a fenced example task does not count', () => {
  const t = plan([TASK(1, [SHARED])], '\n~~~markdown\n' + TASK(2, [SHARED]) + '~~~\n')
  assert.deepEqual(apart(t), [])
})

test('three neighbours sharing one test give two findings', () => {
  const f = apart(plan([TASK(1, [SHARED]), TASK(2, [SHARED]), TASK(3, [SHARED])]))
  assert.deepEqual(f, [
    { rule: 'apart-reason', message: msg(1, 2, SHARED) },
    { rule: 'apart-reason', message: msg(2, 3, SHARED) },
  ])
})

test('the path named is the first shared test path in the first task\'s Files order', () => {
  const f = apart(plan([TASK(1, ['b/tests/z.test.mjs', SHARED]), TASK(2, [SHARED, 'b/tests/z.test.mjs'])]))
  assert.deepEqual(f, [{ rule: 'apart-reason', message: msg(1, 2, 'b/tests/z.test.mjs') }])
})

test('isTestPath reads directory segments and the file name', () => {
  for (const p of ['a/tests/b.mjs', 'a/fixtures/b.md', 'a/b.test.mjs']) assert.equal(isTestPath(p), true, p)
  for (const p of ['a/testsuite/b.mjs', 'a/b.mjs', 'tests.md']) assert.equal(isTestPath(p), false, p)
})

test('never throws on null, empty text or a plan with no Files blocks', () => {
  assert.doesNotThrow(() => checkPlan(null))
  assert.doesNotThrow(() => checkPlan(''))
  assert.deepEqual(apart(plan(['### Task 1: A\n\n- [ ] Commit\n', '### Task 2: B\n\n- [ ] Commit\n'])), [])
  assert.equal(isTestPath(null), false)
  assert.equal(isTestPath(''), false)
})

test('the CLI prints the finding and exits 1', () => {
  const root = mkdtempSync(join(tmpdir(), 'plan-apart-'))
  const item = join(root, '.claude/backlog/items/S1-first-step.md')
  mkdirSync(dirname(item), { recursive: true })
  writeFileSync(item, '---\nid: S1\ntitle: "first"\nkind: step\nstatus: planned\norder: 1\n---\n## Evidence\n\n## Decisions\n')
  const file = join(mkdtempSync(join(tmpdir(), 'plan-apart-file-')), 'plan.md')
  writeFileSync(file, plan([TASK(1, [SHARED]), TASK(2, [SHARED])]))
  const r = spawnSync(process.execPath, [CLI, file, '--root', root], { encoding: 'utf8' })
  assert.equal(r.status, 1, r.stdout + r.stderr)
  assert.equal(r.stdout.trim(), '- ✗ apart-reason — ' + msg(1, 2, SHARED))
})
