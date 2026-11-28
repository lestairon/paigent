// Written for plan 2026-11-25-orchestrator-cost-and-review-gaps (S32, D5): the resume digest.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { resumeDigest } from '../lib/resume-digest.mjs'

const CLI = fileURLToPath(new URL('../step-resume.mjs', import.meta.url))
const CANARY = 'CANARY-7f3a'

const PLAN = [
  '# Plan', '', '### Task 1: Alpha', 'text', '', '### Task 2: Beta', 'text', '', '### Task 3: Gamma', 'text', '',
].join('\n')

const ATTEMPTS = [
  '## Attempts',
  '| task | try | kind | fault | prep | why |',
  '|---|---|---|---|---|---|',
  '| T1 | 1 | first | — |  | approved |',
  '| T2 | 1 | first | — |  | approved |',
  '| T3 | 1 | first | input |  | changes requested |',
  '| T3 | 2 | fix | unit |  | changes requested again |',
]

function progress({ complete = [1, 2], history = 4, extra = [] } = {}) {
  return [
    '# SDD ledger', '',
    ...complete.map((n) => 'Task ' + n + ': complete (commits a..b, review approved)'), '',
    ...ATTEMPTS, '',
    '## History',
    ...Array.from({ length: history }, (_, i) => '- 2026-11-25 22:' + String(10 + i).padStart(2, '0') + ' event ' + (i + 1)),
    '', ...extra,
  ].join('\n')
}

const review = (open) => ['# Review', 'prose', '', '## Summary', 'did: x', 'found: y', 'differs: none', 'open: ' + open, 'safe: none'].join('\n')

const INPUT = {
  planPath: 'docs/plan.md', planText: PLAN, progress: progress(),
  reviews: { 1: review('none'), 2: review('x') }, branchReview: null,
  markers: [{ name: 'impl-T3-2.done', text: 'DONE\n' }, { name: 'impl-T1-1.done', text: 'DONE' }],
}

test('a mid-step ledger gives exactly the expected lines', () => {
  assert.deepEqual(resumeDigest(INPUT), [
    '## Resume',
    '- plan: docs/plan.md; tasks 3; complete 1, 2; superseded none',
    '- next: Task 3 (Gamma), tries so far 2; last: fix unit',
    '- markers: impl-T3-2.done=DONE',
    '- history: 2026-11-25 22:11 event 2',
    '- history: 2026-11-25 22:12 event 3',
    '- history: 2026-11-25 22:13 event 4',
    '- open: T2 x',
  ])
})

test('a next task without Attempts rows has no last clause', () => {
  const out = resumeDigest({ ...INPUT, progress: progress({ complete: [1] }).replace(/^\| T[23] .*$/gm, '') })
  assert.ok(out.includes('- next: Task 2 (Beta), tries so far 0'))
})

test('all tasks complete: branch review, then close-out once branch-review.md exists', () => {
  const done = { ...INPUT, progress: progress({ complete: [1, 2, 3] }), markers: [] }
  assert.ok(resumeDigest(done).includes('- next: branch review'))
  assert.ok(resumeDigest({ ...done, branchReview: '# Branch review' }).includes('- next: close-out'))
})

test('a superseded task is never next', () => {
  const p = progress({ complete: [1], extra: ['Task 2: superseded by 3'] })
  const out = resumeDigest({ ...INPUT, progress: p })
  assert.ok(out.some((l) => l.includes('superseded 2')))
  assert.ok(out.some((l) => l.startsWith('- next: Task 3 (Gamma)')))
  const all = resumeDigest({ ...INPUT, progress: progress({ complete: [1, 3], extra: ['Task 2: superseded by 3'] }) })
  assert.ok(all.includes('- next: branch review'))
})

test('a long open: value is cut to the line limit', () => {
  const out = resumeDigest({ ...INPUT, reviews: { 2: review('y'.repeat(500)) } })
  const line = out.find((l) => l.startsWith('- open: T2'))
  assert.equal(line.length, 200)
})

test('at most five open lines', () => {
  const prog = progress({ complete: [1, 2, 3] })
  const plan = PLAN + ['4', '5', '6', '7'].map((n) => '### Task ' + n + ': T' + n + '\n').join('')
  const prog7 = prog + '\n' + [4, 5, 6, 7].map((n) => 'Task ' + n + ': complete').join('\n') + '\n'
  const reviews = Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((n) => [n, review('o' + n)]))
  const out = resumeDigest({ ...INPUT, planText: plan, progress: prog7, reviews })
  assert.equal(out.filter((l) => l.startsWith('- open:')).length, 5)
})

test('reviews and the plan text never leak outside the open: line', () => {
  const dirty = (open) => ['# Review', CANARY + ' prose', '## Summary', 'did: ' + CANARY, 'found: ' + CANARY, 'differs: none', 'open: ' + open, 'safe: ' + CANARY].join('\n')
  const out = resumeDigest({ ...INPUT, reviews: { 1: dirty('none'), 2: dirty('x') }, branchReview: null })
  assert.ok(!out.join('\n').includes(CANARY))
})

test('at most 30 lines for a ledger with 40 History lines', () => {
  const out = resumeDigest({ ...INPUT, progress: progress({ history: 40 }) })
  assert.ok(out.length <= 30)
  assert.equal(out.filter((l) => l.startsWith('- history:')).length, 3)
  assert.ok(out.every((l) => l.length <= 200))
})

test('empty or odd input does not throw', () => {
  assert.doesNotThrow(() => resumeDigest({}))
  assert.doesNotThrow(() => resumeDigest())
  assert.doesNotThrow(() => resumeDigest({ planText: 5, progress: null, reviews: 'x', markers: [null, {}, { name: 3 }] }))
  assert.equal(resumeDigest({})[0], '## Resume')
})

function ledger() {
  const root = mkdtempSync(join(tmpdir(), 'resume-'))
  const dir = join(root, 'ledger')
  mkdirSync(join(dir, '.markers'), { recursive: true })
  mkdirSync(join(root, 'docs'))
  writeFileSync(join(root, 'docs', 'plan.md'), PLAN)
  writeFileSync(join(dir, 'plan-path'), 'docs/plan.md\n')
  writeFileSync(join(dir, 'progress.md'), progress())
  writeFileSync(join(dir, 'task-2-review.md'), review('x'))
  writeFileSync(join(dir, 'task-2-report.md'), CANARY)
  writeFileSync(join(dir, '.markers', 'impl-T3-2.done'), 'DONE\n')
  return { root, dir }
}

const run = (...args) => spawnSync('node', [CLI, ...args], { encoding: 'utf8' })

test('the CLI prints the digest from a ledger and its plan-path', () => {
  const { root, dir } = ledger()
  try {
    const r = run('--ledger', dir, '--root', root)
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, /^## Resume\n- plan: docs\/plan\.md; tasks 3; complete 1, 2; superseded none\n- next: Task 3 \(Gamma\), tries so far 2; last: fix unit\n- markers: impl-T3-2\.done=DONE\n/)
    assert.match(r.stdout, /- open: T2 x\n$/)
    assert.ok(!r.stdout.includes(CANARY) && !r.stderr.includes(CANARY))
    const planned = run('--ledger', dir, '--plan', join(root, 'docs', 'plan.md'))
    assert.equal(planned.status, 0, planned.stderr)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('the CLI exits 2 without --ledger, with a missing directory and with an unreadable plan', () => {
  const noLedger = run()
  assert.equal(noLedger.status, 2)
  assert.match(noLedger.stderr, /missing --ledger/)
  const missing = run('--ledger', join(tmpdir(), 'resume-no-such-dir'))
  assert.equal(missing.status, 2)
  assert.match(missing.stderr, /unreadable ledger/)
  assert.equal(run('--ledger', 'x', '--bogus').status, 2)
  const { root, dir } = ledger()
  try {
    const r = run('--ledger', dir, '--plan', join(root, 'nope.md'))
    assert.equal(r.status, 2)
    assert.ok(!r.stderr.includes(CANARY))
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

// S40 T6: the digest reads the rebuilt view; a flag is not a value (S32-D18).
const newReview = (n) => ['# Task review ' + n, '', 'full check: EXIT=0', 'amend: none', '', 'range: aaaaaaa..bbbbbbb', 'verdict: approved', 'fault: —', 'why: approved, fine', '',
  '## Summary', 'did: a', 'found: b', 'differs: none', 'open: none', 'safe: none', ''].join('\n')
const COST = '## Cost\n| step | agent | model | tokens | duration |\n|---|---|---|---|---|\n'
const HIST = '\n## History\n- 2026-11-25 22:10 event 1\n'

function newLedger({ withProgress = true } = {}) {
  const { root, dir } = ledger()
  rmSync(join(dir, 'task-2-review.md'))
  rmSync(join(dir, '.markers', 'impl-T3-2.done'))
  writeFileSync(join(dir, 'task-1-review.md'), newReview(1))
  if (withProgress) writeFileSync(join(dir, 'progress.md'), '# SDD ledger\n\n' + COST + HIST)
  else rmSync(join(dir, 'progress.md'))
  return { root, dir }
}

test('new-form reviews: the digest reads the rebuilt Task lines', () => {
  const { root, dir } = newLedger()
  try {
    const r = run('--ledger', dir, '--root', root)
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, /- plan: docs\/plan\.md; tasks 3; complete 1; superseded none\n- next: Task 2 \(Beta\)/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('missing progress.md with new-form reviews digests from a skeleton', () => {
  const { root, dir } = newLedger({ withProgress: false })
  try {
    const r = run('--ledger', dir, '--root', root)
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, /complete 1;/)
    assert.ok(!r.stdout.includes('- history:'))
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('missing progress.md with an old-form review stays exit 2', () => {
  const { root, dir } = ledger()
  try {
    rmSync(join(dir, 'progress.md'))
    const r = run('--ledger', dir, '--root', root)
    assert.equal(r.status, 2)
    assert.match(r.stderr, /^unreadable ledger:/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('old-form reviews: the digest reads progress.md as it is', () => {
  const { root, dir } = ledger()
  try {
    writeFileSync(join(dir, 'task-1-review.md'), review('none'))
    const r = run('--ledger', dir, '--root', root)
    assert.equal(r.status, 0, r.stderr)
    assert.equal(r.stdout, resumeDigest({ ...INPUT, reviews: { 1: review('none'), 2: review('x') }, markers: [{ name: 'impl-T3-2.done', text: 'DONE\n' }] }).join('\n') + '\n')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a flag is not a value (S32-D18)', () => {
  const r = run('--ledger', '--plan', 'x')
  assert.equal(r.status, 2)
  assert.match(r.stderr, /missing value for --ledger/)
})

test('a -T1- marker does not match -T10- (S32-D18)', () => {
  const plan = Array.from({ length: 10 }, (_, i) => '### Task ' + (i + 1) + ': T' + (i + 1) + '\ntext\n').join('\n')
  const out = resumeDigest({ ...INPUT, planText: plan, progress: progress({ complete: [1] }), reviews: {}, markers: [{ name: 'impl-T10-1.done', text: 'DONE\n' }] })
  assert.ok(out.some((l) => l.startsWith('- markers:') && l.includes('impl-T10-1.done')), out.join('\n'))
})
