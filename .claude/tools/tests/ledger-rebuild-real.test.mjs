// Real-ledger agreement for the ledger rebuild: S39's own ledger in the new form rebuilds to S39's own
// Task line and row; real pre-S40 ledgers are refused and left unchanged. Reads the real files from
// fixtures/ledger-rebuild/aw/, which mirrors agent-world at framework-extraction-point (bytes unchanged):
// .superpowers/sdd/<ledger>/{plan-path,progress.md,task-1-review.md} for 2026-11-27-unit-pane-and-page and
// 2026-11-25-deferred-records, .superpowers/sdd/2026-11-28-model-routing-from-data/progress.md, and
// docs/superpowers/plans/<each of the three>.md. Writes only into temp directories.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const TOOLS = join(dirname(fileURLToPath(import.meta.url)), '..')
const REPO = join(TOOLS, '..', '..')
const CLI = join(TOOLS, 'backlog-write.mjs')
const RESUME = join(TOOLS, 'step-resume.mjs')
const FIXTURE = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'ledger-rebuild', 's39')
const S39 = '2026-11-28-model-routing-from-data'
const sdd = (name) => '.superpowers/sdd/' + name
const AW = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'ledger-rebuild', 'aw')
const readReal = (rel) => readFileSync(join(AW, rel), 'utf8')

// A temp directory laid out as a repo root: the backlog, the plan at its plan-path, the ledger.
function layout(name, files = {}) {
  const root = mkdtempSync(join(tmpdir(), 'ledger-rebuild-real-'))
  cpSync(join(REPO, '.claude', 'backlog'), join(root, '.claude', 'backlog'), { recursive: true })
  const dir = join(root, sdd(name))
  mkdirSync(dir, { recursive: true })
  for (const [file, text] of Object.entries(files)) writeFileSync(join(dir, file), text)
  const planPath = (files['plan-path'] ?? readReal(sdd(name) + '/plan-path')).trim()
  mkdirSync(dirname(join(root, planPath)), { recursive: true })
  writeFileSync(join(root, planPath), readReal(planPath))
  return { root, dir, rel: sdd(name) }
}
const fixtureFiles = (reviewText) => ({
  'plan-path': readFileSync(join(FIXTURE, 'plan-path'), 'utf8'),
  'progress.md': readFileSync(join(FIXTURE, 'progress.md'), 'utf8'),
  'task-1-review.md': reviewText ?? readFileSync(join(FIXTURE, 'task-1-review.md'), 'utf8'),
})
const rebuild = (root, rel) => {
  const r = spawnSync(process.execPath, [CLI, '--root', root, '--date', '2026-11-28', '--time', '10:00', 'ledger', rel, 'rebuild'], { encoding: 'utf8' })
  return { code: r.status, out: r.stdout, err: r.stderr }
}

const ROW = '| T1 | 1 | first | — |  | approved first review, no findings (task-1-review.md) |'
const LINE = 'Task 1: complete (commits 00b6cd1..21acaf8, review approved: task-1-review.md)'

test("the S39 fixture rebuilds to S39's own lines", () => {
  const { root, dir, rel } = layout(S39, fixtureFiles())
  const r = rebuild(root, rel)
  assert.equal(r.code, 0, r.out + r.err)
  const got = readFileSync(join(dir, 'progress.md'), 'utf8')
  assert.ok(got.split('\n').includes(LINE))
  assert.ok(got.split('\n').includes(ROW))
  const real = readReal(sdd(S39) + '/progress.md')
  const doubled = ROW.replace('(task-1-review.md) |', '(task-1-review.md) (task-1-review.md) |')
  assert.ok(real.includes(doubled), 'the real row still carries its doubled review name')
  assert.equal(got, real.replace(doubled, ROW))
  assert.equal(got.split('\n').indexOf(LINE), real.split('\n').indexOf(LINE))
})

test('the S39 fixture review without its range line is refused', () => {
  const review = readFileSync(join(FIXTURE, 'task-1-review.md'), 'utf8')
  assert.ok(review.includes('range: 00b6cd1..21acaf8\n'))
  const { root, dir, rel } = layout(S39, fixtureFiles(review.replace('range: 00b6cd1..21acaf8\n', '')))
  const before = readFileSync(join(dir, 'progress.md'), 'utf8')
  const r = rebuild(root, rel)
  assert.equal(r.code, 1, r.out + r.err)
  assert.ok(JSON.parse(r.out).error.includes('task-1-review.md'))
  assert.equal(readFileSync(join(dir, 'progress.md'), 'utf8'), before)
})

test('step-resume on the fixture with progress.md removed says Task 1 complete', () => {
  const files = fixtureFiles()
  delete files['progress.md']
  const { root, dir } = layout(S39, files)
  const r = spawnSync(process.execPath, [RESUME, '--ledger', dir, '--root', root], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const plan = r.stdout.split('\n').find((l) => l.startsWith('- plan:'))
  assert.ok(plan !== undefined && plan.includes('complete 1'), r.stdout)
})

const PRE_S40 = ['2026-11-27-unit-pane-and-page', '2026-11-25-deferred-records']

test('real pre-S40 ledgers are refused unchanged', () => {
  for (const name of PRE_S40) {
    const files = {}
    for (const f of ['plan-path', 'progress.md', 'task-1-review.md']) files[f] = readReal(sdd(name) + '/' + f)
    const { root, dir, rel } = layout(name, files)
    const r = rebuild(root, rel)
    assert.equal(r.code, 1, name + ': ' + r.out + r.err)
    const j = JSON.parse(r.out.trim())
    assert.match(j.error, /task-\d+-review\.md/, name)
    assert.equal(readFileSync(join(dir, 'progress.md'), 'utf8'), files['progress.md'], name)
  }
})

// Dropped (F2): 'the real ledgers are not touched' guarded agent-world's own ledgers, which this repo does not hold.
