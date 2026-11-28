// A whole step's backlog and ledger writes through backlog-write, on a temp
// git repo (study §5, acceptance checks 1 to 5): SKILL.md 2.6 to 8 in order.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const TOOLS = join(dirname(fileURLToPath(import.meta.url)), '..')
const CLI = join(TOOLS, 'backlog-write.mjs')
const CHECK = join(TOOLS, 'backlog-check.mjs')
const D = '2026-11-27'
const L = '.superpowers/sdd/p'
const PROGRESS = `${L}/progress.md`
const REVIEW = `${L}/branch-review.md`
const INDEX = '.claude/backlog.md'
const itemPath = (id) => `.claude/backlog/items/${id}.md`

const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}
const read = (root, rel) => readFileSync(join(root, rel), 'utf8')
const git = (root, ...args) => {
  const r = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  return r.stdout.trim()
}
const step = (id, order, status, extra = '', evidence = '') =>
  `---\nid: ${id}\ntitle: "step ${id}"\nkind: step\nstatus: ${status}\norder: ${order}\n${extra}---\n## Evidence\n${evidence}\n## Decisions\n`
const record = (id, what, state, extra = '') => `- ${id} — ${what}\n  - from: \`a.txt\`\n  - touches: \`.claude/tools/x.mjs\`\n  - state: ${state}\n${extra}`

const PLAN = '# Plan\n\n## Review Focus\n\n1. x\n\n## Deferred records\n\n- S5-D1 — taken — Task 1\n- S5-D2 — left — not this step\'s change\n\n### Context\n\nx\n\n### Task 1: x\n\n### Task 2: y\n'
const LEDGER_HEAD = '# SDD ledger — plan: docs/plan.md\n\nBranch `step/C2-x`, worktree `.worktrees/C2-x` (created 2026-11-27T21:27:47Z; plan written 2026-11-27).\n\n\n'
const COST = '## Cost\n| step | agent | model | tokens | duration |\n|---|---|---|---|---|\n'

const call = (root, ...args) => spawnSync(process.execPath, [CLI, '--root', root, '--date', D, '--time', '10:00', ...args], { encoding: 'utf8' })

function ok(root, ...args) {
  const r = call(root, ...args)
  assert.equal(r.status, 0, `${args.join(' ')}: ${r.stdout}${r.stderr}`)
  assert.equal(r.stdout, '')
  assert.equal(r.stderr, '')
  const c = spawnSync(process.execPath, [CHECK, '--check', '--root', root], { encoding: 'utf8' })
  assert.equal(c.status, 0, `after ${args.join(' ')}: ${c.stdout}`)
}

const committed = (root) => git(root, 'show', '--name-only', '--format=', 'HEAD').split('\n').filter(Boolean).sort()

function snapshot(root) {
  const out = new Map()
  const walk = (rel) => {
    for (const name of readdirSync(join(root, rel)).sort()) {
      if (rel === '' && name === '.git') continue
      const r = rel === '' ? name : `${rel}/${name}`
      if (statSync(join(root, r)).isDirectory()) walk(r)
      else out.set(r, readFileSync(join(root, r)))
    }
  }
  walk('')
  return out
}

function fails(root, ...args) {
  const before = snapshot(root)
  const head = git(root, 'rev-parse', 'HEAD')
  const r = call(root, ...args)
  assert.equal(r.status, 1, r.stdout + r.stderr)
  const lines = r.stdout.trim().split('\n')
  assert.equal(lines.length, 1, r.stdout)
  const j = JSON.parse(lines[0])
  assert.deepEqual(Object.keys(j).sort(), ['error', 'file', 'op'])
  assert.deepEqual(snapshot(root), before)
  assert.equal(git(root, 'rev-parse', 'HEAD'), head)
  return j
}

// main: umbrella U1 with C1 closed and C2 planned, and S5 (closed) holding two
// open records; then the step branch with the plan, the ledger and a review.
function repo() {
  const root = mkdtempSync(join(tmpdir(), 'backlog-write-step-'))
  git(root, 'init', '-q', '-b', 'main')
  git(root, 'config', 'user.name', 't')
  git(root, 'config', 'user.email', 't@t')
  git(root, 'config', 'commit.gpgsign', 'false')
  put(root, 'a.txt', 'a\n')
  git(root, 'add', '.')
  git(root, 'commit', '-q', '-m', 'one')
  const sha = git(root, 'rev-parse', 'HEAD')
  put(root, itemPath('U1'), step('U1', 1, 'in-progress'))
  put(root, itemPath('C1'), step('C1', 1, 'closed', `parent: U1\ncommit: ${sha}\n`, '- 2026-11-01 — merged\n'))
  put(root, itemPath('C2'), step('C2', 2, 'planned', 'parent: U1\n'))
  const s5 = step('S5', 2, 'closed', `commit: ${sha}\n`, '- 2026-11-01 — merged\n')
  put(root, itemPath('S5'), `${s5}\n## Deferred\n${record('S5-D1', 'one', '2026-11-01 — open')}${record('S5-D2', 'two', '2026-11-01 — open')}`)
  const gen = spawnSync(process.execPath, [CHECK, '--root', root], { encoding: 'utf8' })
  assert.equal(gen.status, 0, gen.stdout)
  git(root, 'add', '.')
  git(root, 'commit', '-q', '-m', 'items')
  git(root, 'checkout', '-q', '-b', 'step/C2-x')
  put(root, 'docs/plan.md', PLAN)
  put(root, PROGRESS, LEDGER_HEAD + COST)
  put(root, REVIEW, '# review\n')
  return { root, s5 }
}

test("a whole step's writes, 2.6 to 8, keep backlog-check happy and commit exactly their files", () => {
  const { root, s5 } = repo()

  // 2.6: in-progress, plan and branch; the plan and the ledger in the same commit.
  ok(root, '--commit', 'C2: plan', '--paths', 'docs/plan.md', PROGRESS, REVIEW, 'item', 'C2', '--set', 'status=in-progress', 'plan=docs/plan.md', 'branch=step/C2-x')
  assert.deepEqual(committed(root), ['.claude/backlog.md', itemPath('C2'), REVIEW, PROGRESS, 'docs/plan.md'].sort())

  // Section 4: cost rows, task lines and attempts for two tasks; one History line.
  ok(root, 'ledger', L, 'cost', '--step', 'plan', '--agent', 'planner', '--model', 'opus', '--tokens', '211789', '--seconds', '838')
  ok(root, 'ledger', L, 'cost', '--step', 'T1', '--agent', 'implementer', '--model', 'sonnet', '--tokens', '52246', '--seconds', '71')
  ok(root, 'ledger', L, 'task', '--n', '1', '--range', 'aaaaaaa..bbbbbbb')
  ok(root, 'ledger', L, 'attempt', '--task', '1', '--try', '1', '--kind', 'first', '--prep', '', '--why', 'approved', '--review', 'task-1-review.md')
  ok(root, 'ledger', L, 'cost', '--step', 'T2', '--agent', 'implementer', '--model', 'sonnet', '--tokens', '40000', '--seconds', '60')
  ok(root, 'ledger', L, 'task', '--n', '2', '--range', 'bbbbbbb..ccccccc')
  ok(root, 'ledger', L, 'attempt', '--task', '2', '--try', '1', '--kind', 'first', '--why', 'approved', '--review', 'task-2-review.md')
  ok(root, 'ledger', L, 'history', '--unit', 'T2', '--event', 'fix round', '--why', 'one finding', '--source', 'task-2-review.md')

  // Section 3: a ruling.
  ok(root, 'decision', 'C2', '--ruling', '--what', 'two tasks', '--why', 'size', '--cost', 'one spawn')

  // Section 6: close-out as one batch with --commit.
  const closeout = [
    ['ledger', L, 'measures', '--text', '## Measures\n- window: 2026-11-27T09:00Z .. 2026-11-27T10:00Z; transcripts: 2\n', '--sha', 'abcdef0'],
    ['evidence', 'C2', '--line', 'close-out: commits aaaaaaa..ccccccc', '--link', PROGRESS],
    ['deferred', 'C2', '--add', '--what', 'a minor', '--from', REVIEW, '--touches', 'a.txt'],
    ['deferred', 'C2', '--from-plan', 'docs/plan.md'],
    ['item', 'C2', '--set', 'status=built'],
  ]
  ok(root, '--commit', 'C2: close-out', 'batch', '--json', JSON.stringify(closeout))
  assert.deepEqual(committed(root), ['.claude/backlog.md', itemPath('C2'), itemPath('S5'), PROGRESS].sort())

  // Section 7: merge, then close (walks up to U1).
  git(root, 'checkout', '-q', 'main')
  git(root, 'merge', '--no-ff', '-q', '-m', 'Merge step/C2-x', 'step/C2-x')
  const merge = git(root, 'rev-parse', 'HEAD')
  ok(root, '--commit', `backlog(C2): closed, merged as '${merge.slice(0, 7)}'`, 'close', 'C2', '--sha', merge)
  assert.deepEqual(committed(root), ['.claude/backlog.md', itemPath('C2'), itemPath('U1')].sort())

  // Section 8: the owner's answer, on main.
  ok(root, 'ledger', L, 'owner', 'yes')
  ok(root, '--commit', 'backlog(C2): owner answer', '--paths', PROGRESS, 'evidence', 'C2', '--append', 'owner: yes')
  assert.deepEqual(committed(root), [itemPath('C2'), PROGRESS].sort())
  assert.equal(git(root, 'status', '--porcelain'), '')

  assert.equal(
    read(root, itemPath('C2')),
    `---\nid: C2\ntitle: "step C2"\nkind: step\nstatus: closed\norder: 2\nparent: U1\nplan: docs/plan.md\nbranch: step/C2-x\ncommit: ${merge}\n---\n## Evidence\n` +
      `- 2026-11-27 — close-out: commits aaaaaaa..ccccccc; [progress.md](${PROGRESS}); owner: yes\n` +
      `- 2026-11-27 — merged to main as ${merge.slice(0, 7)} (no push); status closed\n` +
      '\n## Decisions\n- 2026-11-27 — ruling — two tasks; why: size; cost if wrong: one spawn\n' +
      `\n## Deferred\n- C2-D1 — a minor\n  - from: \`${REVIEW}\`\n  - touches: \`a.txt\`\n  - state: 2026-11-27 — open\n`,
  )
  assert.equal(read(root, itemPath('U1')), step('U1', 1, 'closed', `commit: ${merge}\n`, '- 2026-11-27 — closed with its last child; children C1, C2\n'))
  assert.equal(
    read(root, itemPath('S5')),
    s5 + '\n## Deferred\n' + record('S5-D1', 'one', '2026-11-27 — taken by C2') + record('S5-D2', 'two', '2026-11-01 — open', "  - left by: 2026-11-27 — C2 — not this step's change\n"),
  )
  assert.equal(
    read(root, PROGRESS),
    LEDGER_HEAD +
      COST +
      '| plan | planner | opus | 211789 | 838 s |\n| T1 | implementer | sonnet | 52246 | 71 s |\n| T2 | implementer | sonnet | 40000 | 60 s |\n' +
      '\nTask 1: complete (commits aaaaaaa..bbbbbbb, review approved: task-1-review.md)\nTask 2: complete (commits bbbbbbb..ccccccc, review approved: task-2-review.md)\n' +
      '\n## Attempts\n| task | try | kind | fault | prep | why |\n|---|---|---|---|---|---|\n| T1 | 1 | first | — |  | approved (task-1-review.md) |\n| T2 | 1 | first | — |  | approved (task-2-review.md) |\n' +
      '\n## History\n- 2026-11-27 10:00 T2 fix round: one finding (task-2-review.md)\n' +
      '\n## Measures\n- window: 2026-11-27T09:00Z .. 2026-11-27T10:00Z; transcripts: 2\n- text in force: abcdef0\n- owner: yes\n',
  )

  // Failures after the step: one JSON line, no file changed, no commit.
  assert.equal(fails(root, 'deferred', 'C2', '--from-plan', 'docs/plan.md').file, 'docs/plan.md')
  assert.equal(fails(root, 'ledger', L, 'measures', '--text', '- window: x', '--sha', 'abcdef0').file, PROGRESS)
  assert.equal(fails(root, 'ledger', '.superpowers/sdd/none', 'cost', '--step', 'T1', '--agent', 'a', '--model', 'm', '--tokens', '1', '--seconds', '1').file, '.superpowers/sdd/none/progress.md')
  assert.equal(fails(root, '--commit', 'x', 'batch', '--json', JSON.stringify([['ledger', L, 'owner', 'no'], ['deferred', 'S5-D1', '--dismiss', 'done']])).op, 'deferred')
})
