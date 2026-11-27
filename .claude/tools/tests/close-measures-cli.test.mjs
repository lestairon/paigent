import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync, execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync, renameSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { COLUMNS, parseCsv } from '../lib/measures-rows.mjs'

const cli = fileURLToPath(new URL('../close-measures.mjs', import.meta.url))
const SECRET = 'SECRET-TEXT-7f3'
const MATCH = '.worktrees/S99-x'

function put(p, text) {
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}

const jsonl = (list) => list.map((o) => JSON.stringify(o)).join('\n') + '\n'
const user = (ts, text) => ({ type: 'user', timestamp: ts, uuid: 'u-' + ts, version: '2.1.0', message: { role: 'user', content: text } })
const asst = (ts, id, usage, content = [{ type: 'text', text: 'done ' + SECRET }]) => ({
  type: 'assistant', timestamp: ts, uuid: 'a-' + id, version: '2.1.0',
  message: { id, role: 'assistant', model: 'claude-opus-5-5', content, usage },
})
const u = (input, read, write, output) => ({ input_tokens: input, cache_read_input_tokens: read, cache_creation_input_tokens: write, output_tokens: output })

// Task 1's T2 turn: one advisor pass among its own passes.
const ADVISOR_TURN = {
  input_tokens: 10, cache_read_input_tokens: 40500, cache_creation_input_tokens: 800, output_tokens: 90,
  iterations: [
    { type: 'message', input_tokens: 5, cache_read_input_tokens: 20000, cache_creation_input_tokens: 500, output_tokens: 40 },
    { type: 'advisor_message', model: 'claude-opus-5-5', input_tokens: 3, cache_read_input_tokens: 0, cache_creation_input_tokens: 9000, output_tokens: 700 },
    { type: 'message', input_tokens: 5, cache_read_input_tokens: 20500, cache_creation_input_tokens: 300, output_tokens: 50 },
  ],
}

function subagent(dir, name, label, turns) {
  const first = user(turns[0][0], 'work in /home/x/' + MATCH + ' on it ' + SECRET)
  put(join(dir, name + '.jsonl'), jsonl([first, ...turns.map(([ts, id, usage]) => asst(ts, id, usage))]))
  put(join(dir, name + '.meta.json'), JSON.stringify({ agentType: / plan$/.test(label) ? 'planner' : / review$/.test(label) ? 'reviewer' : 'implementer', description: label + ' ' + SECRET, model: 'opus' }))
}

function orchTurn(ts, id, usage) {
  return asst(ts, id, usage, [{ type: 'tool_use', id: 'tu-' + id, name: 'REPL', input: { code: 'run("' + MATCH + '") // ' + SECRET } }])
}

function git(root, ...args) {
  return execFileSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], {
    encoding: 'utf8', env: { ...process.env, GIT_AUTHOR_DATE: '2026-11-20T09:00:00Z', GIT_COMMITTER_DATE: '2026-11-20T09:00:00Z' },
  })
}

function setup() {
  const top = mkdtempSync(join(tmpdir(), 'close-measures-'))
  const root = join(top, 'repo')
  mkdirSync(root)
  git(root, 'init', '-q', '-b', 'main')
  put(join(root, 'README.md'), 'base\n')
  git(root, 'add', '.')
  git(root, 'commit', '-q', '-m', 'base')
  git(root, 'checkout', '-q', '-b', 'step/S99-x')
  put(join(root, 'a.mjs'), 'export const a = 1\nexport const b = 2\n')
  git(root, 'add', 'a.mjs')
  git(root, 'commit', '-q', '-m', 'S99 T1: a')
  put(join(root, 'b.mjs'), 'export const c = 3\n')
  git(root, 'add', 'b.mjs')
  git(root, 'commit', '-q', '-m', 'S99 T2: b')
  put(join(root, '.claude/backlog/items/S99-x.md'),
    '---\nid: S99\n---\n# S99 x\n\n## Scope\n\nA child. ' + '\nChange under test: smaller briefs\n\n## Decisions\n')
  put(join(root, 'docs/plan.md'), '# Plan\n\n### Task 1: one\n\n### Task 2: two\n')
  const ledger = join(root, '.superpowers/sdd/plan')
  put(join(ledger, 'plan-path'), 'docs/plan.md\n')
  put(join(ledger, 'progress.md'), [
    '# progress', '', '## Attempts', '| task | try | kind | fault | prep | why |', '|---|---|---|---|---|---|',
    '| T1 | 1 | first | — |  | approved ' + SECRET + ' |', '| T2 | 1 | first | — |  | approved ' + SECRET + ' |', '',
    '## History', '- 2026-11-20 10:00 T2 report lost: ' + SECRET + ' (task-2-report.md)', '',
  ].join('\n'))
  put(join(ledger, 'branch-review.md'), [
    '# Branch review', '', 'verdict: approved', '', '## Findings',
    '- important: T1 leaves ' + SECRET + ' unchecked — rule: none — check: soft', '',
  ].join('\n'))
  const tr = join(top, 'transcripts')
  const sa = join(tr, 'sess-a', 'subagents')
  subagent(sa, 'agent-1', 'S99 T1 implement', [['2026-11-20T10:00:00Z', 'm1', u(10, 100, 1000, 50)]])
  subagent(sa, 'agent-2', 'S99 T1 review', [['2026-11-20T10:10:00Z', 'm2', ADVISOR_TURN]])
  subagent(sa, 'agent-3', 'S99 T2 implement', [['2026-11-20T10:20:00Z', 'm3', u(20, 200, 2000, 60)]])
  subagent(sa, 'agent-4', 'S99 plan', [['2026-11-20T09:30:00Z', 'm4', u(5, 0, 500, 10)]])
  put(join(tr, 'sess-a.jsonl'), jsonl([
    user('2026-11-20T09:00:00Z', 'do the step ' + SECRET),
    orchTurn('2026-11-20T09:01:00Z', 'o1', u(1, 1000, 100, 10)),
    orchTurn('2026-11-20T09:02:00Z', 'o2', u(1, 1100, 50, 20)),
  ]))
  return { top, root, ledger, tr, sa }
}

function run(s, ...extra) {
  const r = spawnSync(process.execPath, [cli, '--from', '2026-11-20', '--to', '2026-11-21', '--match', MATCH,
    '--ledger', s.ledger, '--root', s.root, '--transcripts', s.tr, ...extra], { encoding: 'utf8' })
  assert.ok(!r.stdout.includes(SECRET), 'stdout leaks text')
  assert.ok(!r.stderr.includes(SECRET), 'stderr leaks text')
  return r
}

const csvPath = (s) => join(s.ledger, 'measures.csv')
const rowsOf = (s) => parseCsv(readFileSync(csvPath(s), 'utf8'))
const key = (r) => (r.row === 'task' ? 'task ' + r.task : r.row)

test('writes measures.csv with the rows, hand sums and ledger readings, numbers only', () => {
  const s = setup()
  try {
    const r = run(s)
    assert.equal(r.status, 0, r.stderr)
    const text = readFileSync(csvPath(s), 'utf8')
    assert.equal(text.split('\n')[0], COLUMNS.join(','))
    assert.ok(!text.includes(SECRET))
    const rows = rowsOf(s)
    assert.deepEqual(rows.map(key), ['task 1', 'task 2', 'planner', 'branch-review', 'branch-fix', 'orchestrator', 'unassigned', 'step'])
    const by = Object.fromEntries(rows.map((x) => [key(x), x]))
    assert.equal(by['task 1'].tok_cache_read, String(100 + 40500))
    assert.equal(by['task 1'].advisor_tok, String(3 + 9000 + 700))
    assert.equal(by['task 1'].tok_total, String(10 + 100 + 1000 + 50 + 13 + 40500 + 9800 + 790))
    assert.equal(by['task 1'].passes, '2')
    // The planted text follows every label, so no label is in the fixed form: the fallback reads them.
    assert.equal(by['task 1'].labelled_passes, '0')
    assert.equal(by['task 1'].branch_important, '1')
    assert.equal(by['task 2'].reports_lost, '1')
    assert.equal(by['task 1'].commit_map, 'subject')
    assert.equal(by['task 2'].commit_map, 'subject')
    assert.equal(by['task 1'].size_lines, '2')
    assert.equal(by.planner.passes, '1')
    for (const x of rows) assert.equal(x.change, 'smaller briefs')
    for (const x of rows) assert.equal(x.step, 'S99')
    assert.equal(by.orchestrator.passes, '1')
    assert.equal(by.orchestrator.tok_total, String(1 + 1000 + 100 + 10 + 1 + 1100 + 50 + 20))
    assert.match(by.step.wall_h, /^\d+(\.\d+)?$/)
    const step = by.step
    assert.equal(r.stdout, 'measures.csv: 8 rows (2 tasks), ' + step.passes + ' passes, ' + step.tok_total + ' tokens, ' +
      step.usd + ' usd, advisor ' + step.advisor_passes + ' passes\n')
  } finally {
    rmSync(s.top, { recursive: true, force: true })
  }
})

test('a label in the fixed form is counted as labelled', () => {
  const s = setup()
  try {
    put(join(s.sa, 'agent-1.meta.json'), JSON.stringify({ agentType: 'implementer', description: 'S99 T1 implement', model: 'opus' }))
    assert.equal(run(s).status, 0)
    const t1 = rowsOf(s).find((x) => key(x) === 'task 1')
    assert.equal(t1.labelled_passes, '1')
    assert.equal(t1.implement_passes, '1')
  } finally {
    rmSync(s.top, { recursive: true, force: true })
  }
})

test('a set with fewer passes is refused and leaves the file unchanged; more passes rewrite it', () => {
  const s = setup()
  try {
    assert.equal(run(s).status, 0)
    const before = readFileSync(csvPath(s))
    const t2 = join(s.sa, 'agent-3.jsonl')
    renameSync(t2, t2 + '.away')
    const r = run(s)
    assert.equal(r.status, 3)
    assert.match(r.stdout + r.stderr, /refused: fewer passes or tokens than the saved measures\.csv for .*task 2/)
    assert.ok(readFileSync(csvPath(s)).equals(before))
    renameSync(t2 + '.away', t2)
    subagent(s.sa, 'agent-5', 'S99 T2 fix 1', [['2026-11-20T10:30:00Z', 'm5', u(7, 300, 400, 20)]])
    const r2 = run(s)
    assert.equal(r2.status, 0, r2.stderr)
    const t2row = rowsOf(s).find((x) => key(x) === 'task 2')
    assert.equal(t2row.passes, '2')
    assert.equal(t2row.fix_passes, '1')
    assert.ok(!readFileSync(csvPath(s)).equals(before))
  } finally {
    rmSync(s.top, { recursive: true, force: true })
  }
})

test('a resumed session repeating one orchestrator turn counts it once', () => {
  const s = setup()
  try {
    assert.equal(run(s).status, 0)
    const one = rowsOf(s).find((x) => x.row === 'orchestrator')
    subagent(join(s.tr, 'sess-b', 'subagents'), 'agent-6', 'S99 T2 review', [['2026-11-20T11:00:00Z', 'm6', u(3, 30, 300, 9)]])
    put(join(s.tr, 'sess-b.jsonl'), jsonl([
      user('2026-11-20T10:59:00Z', 'resume ' + SECRET),
      orchTurn('2026-11-20T09:02:00Z', 'o2', u(1, 1100, 50, 20)),
      orchTurn('2026-11-20T11:01:00Z', 'o3', u(2, 1200, 40, 30)),
    ]))
    const r = run(s)
    assert.equal(r.status, 0, r.stderr)
    const orch = rowsOf(s).find((x) => x.row === 'orchestrator')
    assert.equal(orch.tok_total, String(Number(one.tok_total) + 2 + 1200 + 40 + 30))
    assert.equal(orch.passes, '2')
  } finally {
    rmSync(s.top, { recursive: true, force: true })
  }
})

test('no matched transcript exits 1 and writes nothing; a missing --ledger exits 2', () => {
  const s = setup()
  try {
    const r = spawnSync(process.execPath, [cli, '--from', '2026-11-20', '--to', '2026-11-21', '--match', '.worktrees/S98-none',
      '--ledger', s.ledger, '--root', s.root, '--transcripts', s.tr], { encoding: 'utf8' })
    assert.equal(r.status, 1)
    assert.match(r.stdout + r.stderr, /not recorded: no transcripts matched/)
    assert.ok(!existsSync(csvPath(s)))
    const m = spawnSync(process.execPath, [cli, '--from', '2026-11-20', '--match', MATCH, '--root', s.root, '--transcripts', s.tr], { encoding: 'utf8' })
    assert.equal(m.status, 2)
    assert.match(m.stderr, /usage: close-measures\.mjs/)
    const d = run(s, '--ledger', join(s.top, 'nowhere'))
    assert.equal(d.status, 2)
  } finally {
    rmSync(s.top, { recursive: true, force: true })
  }
})
