import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync, execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, readFileSync, existsSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), '..', 'sdd', 'task-brief.ts')
const made = []

function repo() {
  const d = realpathSync(mkdtempSync(join(tmpdir(), 'sdd-tb-')))
  made.push(d)
  execFileSync('git', ['init', '-q', d])
  return d
}
function run(cwd, ...args) {
  return spawnSync('node', [SCRIPT, ...args], { cwd, encoding: 'utf8' })
}
after(() => { for (const d of made) rmSync(d, { recursive: true, force: true }) })

const PLAN = [
  '# Plan', '', '## Tasks', '',
  '### Task 1: one', 'one body', '',
  '### Task 2: two', 'two body', '#### Sub heading', 'sub body',
  '~~~', '### Task 9: fenced', '~~~', '',
  '### Task 3: three', 'three body', '',
  '### Task 10: ten', 'ten body', '',
].join('\n')

function setup(text = PLAN) {
  const r = repo()
  writeFileSync(join(r, 'plan.md'), text)
  return r
}

test('task 2 is cut exactly, keeping a #### sub-heading and a fenced Task 9', () => {
  const r = setup()
  const out = run(r, 'plan.md', '2', 'out.md')
  assert.equal(out.status, 0)
  assert.equal(
    readFileSync(join(r, 'out.md'), 'utf8'),
    '### Task 2: two\ntwo body\n#### Sub heading\nsub body\n~~~\n### Task 9: fenced\n~~~\n\n',
  )
  assert.equal(out.stdout, `wrote ${join(r, 'out.md')}: 8 lines\n`)
})

test('Task 1 does not match Task 10, and the last task runs to end of file', () => {
  const r = setup()
  run(r, 'plan.md', '1', 'one.md')
  assert.equal(readFileSync(join(r, 'one.md'), 'utf8'), '### Task 1: one\none body\n\n')
  run(r, 'plan.md', '10', 'ten.md')
  assert.equal(readFileSync(join(r, 'ten.md'), 'utf8'), '### Task 10: ten\nten body\n')
})

test('the last task stops at the next ## section', () => {
  const r = setup('### Task 1: a\nbody\n## Notes\nnot part\n')
  run(r, 'plan.md', '1', 'o.md')
  assert.equal(readFileSync(join(r, 'o.md'), 'utf8'), '### Task 1: a\nbody\n')
})

test('default output is task-N-brief.md in the workspace', () => {
  const r = setup()
  const out = run(r, 'plan.md', '3')
  assert.equal(out.status, 0)
  const f = join(r, '.superpowers/sdd/plan/task-3-brief.md')
  assert.ok(existsSync(f))
  assert.equal(readFileSync(f, 'utf8'), '### Task 3: three\nthree body\n\n')
  assert.equal(out.stdout, `wrote ${f}: 3 lines\n`)
})

test('-C runs against another directory', () => {
  const r = setup()
  const out = run(tmpdir(), '-C', r, 'plan.md', '1', 'o.md')
  assert.equal(out.status, 0)
  assert.ok(existsSync(join(r, 'o.md')))
})

test('a missing task exits 3 and leaves no file', () => {
  const r = setup()
  const out = run(r, 'plan.md', '7', 'out.md')
  assert.equal(out.status, 3)
  assert.match(out.stderr, /task 7 not found in plan\.md \(no heading matching 'Task 7'\)/)
  assert.equal(existsSync(join(r, 'out.md')), false)
})

test('usage errors, a bad task number and a missing plan exit 2', () => {
  const r = setup()
  assert.equal(run(r).status, 2)
  assert.equal(run(r, 'plan.md').status, 2)
  assert.equal(run(r, 'plan.md', '1', 'a', 'b').status, 2)
  assert.equal(run(r, 'plan.md', '0').status, 2)
  assert.equal(run(r, 'plan.md', 'x').status, 2)
  assert.equal(run(r, 'plan.md', '-1').status, 2)
  assert.equal(run(r, 'nope.md', '1').status, 2)
})
