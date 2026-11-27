import { test } from 'node:test'
import assert from 'node:assert/strict'
import { COLUMNS, buildRows, toCsv, parseCsv, shrunk } from '../lib/measures-rows.mjs'
import { passUsage } from '../lib/pass-usage.mjs'

const BASE = Date.parse('2026-11-27T10:00:00Z')
const iso = (i) => new Date(BASE + i * 10000).toISOString()
function entry(i, id, usage, model = 'claude-opus-5-5', extra = {}) {
  return JSON.stringify({ type: 'assistant', uuid: 'u' + i, timestamp: iso(i), ...extra, message: { id, model, content: [], usage } })
}
// Task 2's fixtures.
const U1 = {
  input_tokens: 10, cache_read_input_tokens: 0, cache_creation_input_tokens: 1000, output_tokens: 50,
  cache_creation: { ephemeral_5m_input_tokens: 1000, ephemeral_1h_input_tokens: 0 },
}
const U2 = {
  input_tokens: 20, cache_read_input_tokens: 1010, cache_creation_input_tokens: 200, output_tokens: 30,
  cache_creation: { ephemeral_5m_input_tokens: 0, ephemeral_1h_input_tokens: 200 },
}
const T2 = {
  input_tokens: 10, cache_read_input_tokens: 40500, cache_creation_input_tokens: 800, output_tokens: 90,
  iterations: [
    { type: 'message', input_tokens: 5, cache_read_input_tokens: 20000, cache_creation_input_tokens: 500, output_tokens: 40 },
    { type: 'advisor_message', model: 'claude-opus-5-5', input_tokens: 3, cache_read_input_tokens: 0, cache_creation_input_tokens: 9000, output_tokens: 700 },
    { type: 'message', input_tokens: 5, cache_read_input_tokens: 20500, cache_creation_input_tokens: 300, output_tokens: 50 },
  ],
}
const noIter = passUsage([entry(0, 'a', U1, 'claude-opus-5-5', { version: '2.1.0' }), entry(1, 'b', U2)].join('\n'))
const withAdv = passUsage(entry(2, 'c', T2))
const small = passUsage(entry(3, 'd', U1, 'claude-sonnet-5-5'))
const pass = (task, kind, usage, extra = {}) => ({
  task, kind, labelled: false, usage, rewrites: { events: 0, tokens: 0 }, survived: null, model: 'opus', ...extra,
})

function input(over = {}) {
  return {
    step: 'S99',
    change: 'smaller briefs',
    taskNums: [1, 2],
    passes: [
      pass(1, 'implement', noIter, { rewrites: { events: 2, tokens: 300 } }),
      pass(1, 'review', withAdv, { labelled: true }),
      pass(2, 'implement', small, { model: 'sonnet' }),
      pass(2, 'fix', small, { model: 'sonnet' }),
      pass(null, 'plan', small),
      pass(null, 'branch-review', small),
      pass(9, 'other', small),
    ],
    commitMap: {
      byTask: {
        1: { method: 'subject', commits: [{ sha: 'a' }], linesAdded: 10, linesDeleted: 2, sizeLines: 12, files: 1, kind: 'tool' },
        2: { method: 'none', commits: [], linesAdded: 0, linesDeleted: 0, sizeLines: 0, files: 0, kind: 'none' },
      },
      fileTasks: {},
    },
    attempts: { 1: { attemptsFix: 0, firstPassClean: 1 }, 2: { attemptsFix: 1, firstPassClean: 0 } },
    lost: { byTask: { 2: 1 }, total: 2 },
    findings: {
      read: true,
      findings: [
        { severity: 'important', known: false, tasks: [1], by: 'named' },
        { severity: 'minor', known: false, tasks: [1, 2], by: 'path' },
        { severity: 'minor', known: false, tasks: [], by: 'none' },
        { severity: 'critical', known: true, tasks: [2], by: 'named' },
      ],
    },
    orchestrator: { sessions: 2, usage: small, rewrites: { events: 1, tokens: 50 } },
    wallH: 3.25,
    textInForce: 'abc1234',
    ...over,
  }
}

const key = (r) => (r.row === 'task' ? 'task ' + r.task : r.row)

test('COLUMNS is the planned order and toCsv writes it as the header', () => {
  assert.equal(COLUMNS.join(','), 'step,row,task,change,commit_map,commits,lines_added,lines_deleted,size_lines,files,task_kind,passes,labelled_passes,implement_passes,review_passes,fix_passes,re_review_passes,saboteur_passes,other_passes,tok_input,tok_cache_write,tok_cache_read,tok_output,tok_total,usd,tok_unpriced,advisor_passes,advisor_tok_input,advisor_tok_cache_write,advisor_tok_cache_read,advisor_tok_output,advisor_tok,advisor_usd,wall_s,rewrites,rewrite_tok,impl_model,review_model,fix_rounds,attempts_fix,first_pass_clean,branch_critical,branch_important,branch_minor,saboteur_survived,reports_lost,wall_h,text_in_force,version')
  const csv = toCsv(buildRows(input()))
  assert.equal(csv.split('\n')[0], COLUMNS.join(','))
  assert.ok(csv.endsWith('\n'))
})

test('tokens come before dollars (R5)', () => {
  assert.ok(COLUMNS.indexOf('tok_output') < COLUMNS.indexOf('usd'))
  assert.ok(COLUMNS.indexOf('advisor_tok_output') < COLUMNS.indexOf('advisor_usd'))
})

test('rows come in the planned order, every row carries every column', () => {
  const rows = buildRows(input())
  assert.deepEqual(rows.map(key), ['task 1', 'task 2', 'planner', 'branch-review', 'branch-fix', 'orchestrator', 'unassigned', 'step'])
  for (const r of rows) {
    assert.deepEqual(Object.keys(r), COLUMNS)
    assert.equal(r.step, 'S99')
    assert.equal(r.change, 'smaller briefs')
    assert.equal(r.text_in_force, 'abc1234')
    assert.equal(r.version, '2.1.0')
  }
})

test('the task 1 row sums its passes by token type, advisor passes apart (R6)', () => {
  const t1 = buildRows(input())[0]
  assert.equal(t1.passes, 2)
  assert.equal(t1.labelled_passes, 1)
  assert.equal(t1.implement_passes, 1)
  assert.equal(t1.review_passes, 1)
  assert.equal(t1.tok_input, 43)
  assert.equal(t1.tok_cache_write, 11000)
  assert.equal(t1.tok_cache_read, 41510)
  assert.equal(t1.tok_output, 870)
  assert.equal(t1.tok_total, 53423)
  assert.equal(t1.tok_unpriced, 0)
  assert.equal(t1.advisor_passes, 1)
  assert.equal(t1.advisor_tok_input, 3)
  assert.equal(t1.advisor_tok_cache_write, 9000)
  assert.equal(t1.advisor_tok_cache_read, 0)
  assert.equal(t1.advisor_tok_output, 700)
  assert.equal(t1.advisor_tok, 9703)
  assert.equal(t1.advisor_usd, 0.0590)
  // (43*4 + 1000*5 + 200*8 + 9800*5 + 41510*0.2 + 870*20) / 1e6 = 0.081474, 4 decimals
  assert.equal(t1.usd, 0.0815)
  assert.equal(t1.wall_s, 10)
  assert.equal(t1.rewrites, 2)
  assert.equal(t1.rewrite_tok, 300)
  assert.equal(t1.impl_model, 'opus')
  assert.equal(t1.review_model, 'opus')
  assert.equal(t1.commit_map, 'subject')
  assert.equal(t1.commits, 1)
  assert.equal(t1.lines_added, 10)
  assert.equal(t1.lines_deleted, 2)
  assert.equal(t1.size_lines, 12)
  assert.equal(t1.files, 1)
  assert.equal(t1.task_kind, 'tool')
  assert.equal(t1.fix_rounds, 0)
  assert.equal(t1.attempts_fix, 0)
  assert.equal(t1.first_pass_clean, 1)
  assert.equal(t1.branch_critical, 0)
  assert.equal(t1.branch_important, 1)
  assert.equal(t1.branch_minor, 0.5)
  assert.equal(t1.reports_lost, 0)
})

test('the task 2 row: fix rounds, attempts, lost reports, weighted findings', () => {
  const t2 = buildRows(input())[1]
  assert.equal(t2.fix_rounds, 1)
  assert.equal(t2.fix_passes, 1)
  assert.equal(t2.attempts_fix, 1)
  assert.equal(t2.first_pass_clean, 0)
  assert.equal(t2.reports_lost, 1)
  assert.equal(t2.branch_critical, 0)
  assert.equal(t2.branch_minor, 0.5)
  assert.equal(t2.impl_model, 'sonnet')
  assert.equal(t2.review_model, '')
  assert.equal(t2.commit_map, 'none')
})

test('a weight of a third is kept to 3 decimals', () => {
  const rows = buildRows(input({ taskNums: [1, 2, 3], findings: { read: true, findings: [{ severity: 'minor', known: false, tasks: [1, 2, 3], by: 'path' }] } }))
  assert.equal(rows[0].branch_minor, 0.333)
})

test('step-level rows and unassigned take the other passes; size and task cells are blank there', () => {
  const rows = buildRows(input())
  const by = Object.fromEntries(rows.map((r) => [key(r), r]))
  assert.equal(by.planner.passes, 1)
  assert.equal(by['branch-review'].passes, 1)
  assert.equal(by['branch-fix'].passes, 0)
  assert.equal(by.unassigned.passes, 1)
  assert.equal(by.unassigned.other_passes, 1)
  assert.equal(by.orchestrator.passes, 2)
  assert.equal(by.orchestrator.rewrites, 1)
  assert.equal(by.orchestrator.tok_total, small.total)
  for (const k of ['planner', 'branch-review', 'branch-fix', 'orchestrator', 'unassigned', 'step']) {
    const r = by[k]
    assert.equal(r.task, '')
    for (const c of ['commit_map', 'commits', 'lines_added', 'lines_deleted', 'size_lines', 'files', 'task_kind']) assert.equal(r[c], '', k + ' ' + c)
    if (k !== 'step') {
      assert.equal(r.wall_h, '', k)
      assert.equal(r.fix_rounds, '', k)
      assert.equal(r.reports_lost, '', k)
    }
  }
  assert.equal(by['branch-review'].branch_critical, 0)
  assert.equal(by['branch-review'].branch_important, 1)
  assert.equal(by['branch-review'].branch_minor, 2)
  assert.equal(by.planner.branch_minor, '')
  assert.equal(rows[0].wall_h, '')
})

test('a pass is in exactly one row; the step row sums the others', () => {
  const rows = buildRows(input())
  const step = rows[rows.length - 1]
  const others = rows.slice(0, -1)
  const sum = (c) => others.reduce((s, r) => s + (r[c] === '' ? 0 : r[c]), 0)
  assert.equal(step.passes, sum('passes'))
  assert.equal(step.passes, 7 + 2)
  assert.equal(step.tok_total, sum('tok_total'))
  assert.equal(step.tok_input, sum('tok_input'))
  assert.equal(step.advisor_passes, 1)
  assert.equal(step.fix_rounds, 1)
  assert.equal(step.attempts_fix, 1)
  assert.equal(step.first_pass_clean, 1)
  assert.equal(step.branch_critical, 0)
  assert.equal(step.branch_important, 1)
  assert.equal(step.branch_minor, 2)
  assert.equal(step.reports_lost, 2)
  assert.equal(step.wall_h, 3.25)
  const raw = noIter.usd + withAdv.usd + small.usd * 6
  assert.equal(step.usd, Math.round(raw * 1e4) / 1e4)
})

test('missing sources read blank, never 0', () => {
  const rows = buildRows(input({ attempts: null, findings: null, orchestrator: null, wallH: null }))
  const by = Object.fromEntries(rows.map((r) => [key(r), r]))
  for (const r of rows) {
    assert.equal(r.attempts_fix, '')
    assert.equal(r.first_pass_clean, '')
    assert.equal(r.branch_critical, '')
    assert.equal(r.branch_important, '')
    assert.equal(r.branch_minor, '')
    assert.equal(r.saboteur_survived, '')
  }
  assert.equal(by.orchestrator.passes, '')
  assert.equal(by.orchestrator.tok_total, '')
  assert.equal(by.orchestrator.usd, '')
  assert.equal(by.step.wall_h, '')
  assert.equal(by.step.passes, 7)
  assert.equal(by.planner.impl_model, '')
})

test('a task with no readable Attempts row reads blank', () => {
  const rows = buildRows(input({ attempts: { 1: { attemptsFix: 0, firstPassClean: 1 } } }))
  assert.equal(rows[1].attempts_fix, '')
  assert.equal(rows[1].first_pass_clean, '')
  assert.equal(rows[rows.length - 1].attempts_fix, 0)
})

test('saboteur survivors: blank with no number, summed otherwise', () => {
  const base = input()
  const sab = (n) => pass(1, 'saboteur', small, { survived: n })
  let rows = buildRows({ ...base, passes: [...base.passes, sab(null)] })
  assert.equal(rows[0].saboteur_passes, 1)
  assert.equal(rows[0].saboteur_survived, '')
  rows = buildRows({ ...base, passes: [...base.passes, sab(null), sab(2), sab(0)] })
  assert.equal(rows[0].saboteur_survived, 2)
  assert.equal(rows[1].saboteur_survived, '')
  assert.equal(rows[rows.length - 1].saboteur_survived, 2)
})

test('branch-fix and branch-re-review passes share the branch-fix row', () => {
  const base = input()
  const rows = buildRows({ ...base, passes: [...base.passes, pass(null, 'branch-fix', small), pass(null, 'branch-re-review', small)] })
  assert.equal(rows.find((r) => r.row === 'branch-fix').passes, 2)
})

test('parseCsv(toCsv(rows)) gives every cell back as a string', () => {
  const rows = buildRows(input({ change: 'a, b "quoted"\nnext line' }))
  const back = parseCsv(toCsv(rows))
  assert.equal(back.length, rows.length)
  rows.forEach((r, i) => {
    for (const c of COLUMNS) assert.equal(back[i][c], String(r[c]), c)
  })
  assert.equal(back[0].change, 'a, b "quoted"\nnext line')
  assert.ok(toCsv(rows).includes('"a, b ""quoted""\nnext line"'))
})

test('parseCsv gives [] for blank or bad text', () => {
  for (const bad of ['', '   ', null, undefined, 42, 'a,b\n"x,1\n', 'a,b\n1,2,3\n']) assert.deepEqual(parseCsv(bad), [])
})

test('shrunk names a task whose passes drop, a missing row, and nothing when rows grow', () => {
  const saved = parseCsv(toCsv(buildRows(input())))
  assert.deepEqual(shrunk(saved, buildRows(input())), [])
  const base = input()
  const fewer = buildRows({ ...base, passes: base.passes.filter((p) => !(p.task === 1 && p.kind === 'review')) })
  assert.ok(shrunk(saved, fewer).includes('task 1'))
  const noPlanner = buildRows(input()).filter((r) => r.row !== 'planner')
  assert.deepEqual(shrunk(saved, noPlanner), ['planner'])
  const more = buildRows({ ...base, passes: [...base.passes, pass(1, 'fix', small), pass(null, 'plan', small)] })
  assert.deepEqual(shrunk(saved, more), [])
})

test('shrunk: a saved number now blank is shrunk; a saved blank never is', () => {
  const saved = parseCsv(toCsv(buildRows(input())))
  assert.deepEqual(shrunk(saved, buildRows(input({ orchestrator: null }))), ['orchestrator', 'step'])
  const savedBlank = parseCsv(toCsv(buildRows(input({ orchestrator: null }))))
  assert.deepEqual(shrunk(savedBlank, buildRows(input())), [])
})

test('bad input never throws', () => {
  for (const bad of [null, undefined, 42, 'x', {}]) {
    const rows = buildRows(bad)
    assert.ok(Array.isArray(rows))
    assert.equal(typeof toCsv(rows), 'string')
  }
  assert.deepEqual(buildRows({}).map(key), ['planner', 'branch-review', 'branch-fix', 'orchestrator', 'unassigned', 'step'])
  assert.equal(toCsv(null), COLUMNS.join(',') + '\n')
  assert.deepEqual(shrunk(null, null), [])
  assert.deepEqual(shrunk('x', [{}]), [])
})
