// The rows of a step's measures.csv, the CSV text, and the guard against shrinking a saved row
// (spec sections 2 and 3, R3, R5, R6). Pure, no IO, never throws.
//
// Rows, in order:
//   task           one per plan task (taskNums): the passes with that task and a kind not in STEP_KINDS
//   planner        passes of kind plan
//   branch-review  passes of kind branch-review
//   branch-fix     passes of kind branch-fix and branch-re-review
//   orchestrator   the step's own sessions; its passes cell is the number of session files
//   unassigned     every other pass (a task not in the plan, or no task)
//   step           totals over the rows above
// Every pass is in exactly one of the first six kinds of row. Every row is written, even with no pass.
//
// Missing is blank (''), never 0: a cell with no source is the empty cell, so a pruned or partial
// transcript set never reads as zero. Blank: attempts_fix and first_pass_clean when there is no
// Attempts table (or no readable row for the task); branch_* when there is no branch review;
// saboteur_survived when the row has no saboteur pass or none has a number; impl_model and
// review_model when the row has no implement or review pass; the commit and size cells on every
// non-task row; fix_rounds, attempts_fix, first_pass_clean and reports_lost on non-task rows but
// step; wall_h on all rows but step; every number cell of the orchestrator row when it is null.
//
// Input shapes: commitMap is the mapCommits result ({ byTask }); attempts the attemptsByTask
// result or null; lost the reportsLost result (null gives blank reports_lost); findings the
// branchFindings result ({ read, findings }) or null; each pass's usage a passUsage result.
// Per-kind pass cells count kinds implement, review, fix, re-review, saboteur and other exactly;
// plan and branch-* passes add to passes only. branch_* cells count findings not known: weighted
// 1 / tasks.length on task rows (3 decimals), unweighted on the branch-review and step rows.
// usd and advisor_usd are rounded to 4 decimals once, after summing.
import { STEP_KINDS } from './spawn-label.mjs'

export const COLUMNS = [
  'step', 'row', 'task', 'change', 'commit_map', 'commits', 'lines_added', 'lines_deleted', 'size_lines', 'files',
  'task_kind', 'passes', 'labelled_passes', 'implement_passes', 'review_passes', 'fix_passes', 're_review_passes',
  'saboteur_passes', 'other_passes', 'tok_input', 'tok_cache_write', 'tok_cache_read', 'tok_output', 'tok_total',
  'usd', 'tok_unpriced', 'advisor_passes', 'advisor_tok_input', 'advisor_tok_cache_write', 'advisor_tok_cache_read',
  'advisor_tok_output', 'advisor_tok', 'advisor_usd', 'wall_s', 'rewrites', 'rewrite_tok', 'impl_model',
  'review_model', 'fix_rounds', 'attempts_fix', 'first_pass_clean', 'branch_critical', 'branch_important',
  'branch_minor', 'saboteur_survived', 'reports_lost', 'wall_h', 'text_in_force', 'version',
]

const KIND_CELLS = [
  ['implement', 'implement_passes'], ['review', 'review_passes'], ['fix', 'fix_passes'],
  ['re-review', 're_review_passes'], ['saboteur', 'saboteur_passes'], ['other', 'other_passes'],
]
const SEVERITY_CELLS = [['critical', 'branch_critical'], ['important', 'branch_important'], ['minor', 'branch_minor']]
// Number cells summed onto the step row from every other row.
const SUMMED = [
  'passes', 'labelled_passes', 'implement_passes', 'review_passes', 'fix_passes', 're_review_passes',
  'saboteur_passes', 'other_passes', 'tok_input', 'tok_cache_write', 'tok_cache_read', 'tok_output', 'tok_total',
  'tok_unpriced', 'advisor_passes', 'advisor_tok_input', 'advisor_tok_cache_write', 'advisor_tok_cache_read',
  'advisor_tok_output', 'advisor_tok', 'wall_s', 'rewrites', 'rewrite_tok',
]

const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x)
const num = (x) => {
  const n = Number(x)
  return Number.isFinite(n) ? n : 0
}
const round = (x, d) => Math.round(x * 10 ** d) / 10 ** d
const str = (x) => (typeof x === 'string' ? x : x === null || x === undefined ? '' : String(x))

function blankRow(base) {
  const r = Object.fromEntries(COLUMNS.map((c) => [c, '']))
  return Object.assign(r, base)
}

// Token and dollar cells of one passUsage result; raw dollars kept apart for summing.
function usageCells(u) {
  const a = isObj(u?.advisor) ? u.advisor : {}
  return {
    cells: {
      tok_input: num(u?.input), tok_cache_write: num(u?.cacheWrite), tok_cache_read: num(u?.cacheRead),
      tok_output: num(u?.output), tok_total: num(u?.total), tok_unpriced: num(u?.unpriced),
      advisor_passes: num(a.passes), advisor_tok_input: num(a.input), advisor_tok_cache_write: num(a.cacheWrite),
      advisor_tok_cache_read: num(a.cacheRead), advisor_tok_output: num(a.output), advisor_tok: num(a.total),
      wall_s: num(u?.wallS),
    },
    usd: num(u?.usd),
    advUsd: num(a.usd),
  }
}

// The pass cells of a row from its passes.
function passCells(row, list) {
  row.passes = list.length
  row.labelled_passes = list.filter((p) => p.labelled === true).length
  for (const [kind, cell] of KIND_CELLS) row[cell] = list.filter((p) => p.kind === kind).length
  const sums = usageCells(null).cells
  let usd = 0
  let advUsd = 0
  let rw = 0
  let rwTok = 0
  for (const p of list) {
    const u = usageCells(p.usage)
    for (const k of Object.keys(sums)) sums[k] += u.cells[k]
    usd += u.usd
    advUsd += u.advUsd
    rw += num(p.rewrites?.events)
    rwTok += num(p.rewrites?.tokens)
  }
  Object.assign(row, sums)
  row.usd = round(usd, 4)
  row.advisor_usd = round(advUsd, 4)
  row.rewrites = rw
  row.rewrite_tok = rwTok
  const impl = list.find((p) => p.kind === 'implement')
  const rev = list.find((p) => p.kind === 'review')
  row.impl_model = impl ? str(impl.model) : ''
  row.review_model = rev ? str(rev.model) : ''
  const survived = list.filter((p) => p.kind === 'saboteur' && Number.isFinite(p.survived)).map((p) => p.survived)
  row.saboteur_survived = survived.length ? survived.reduce((s, x) => s + x, 0) : ''
  return { usd, advUsd }
}

function severityCounts(list, weigh) {
  const out = {}
  for (const [sev, cell] of SEVERITY_CELLS) {
    out[cell] = list.filter((f) => f.severity === sev).reduce((s, f) => s + weigh(f), 0)
  }
  return out
}

function normalisePass(p) {
  if (!isObj(p)) return null
  return {
    task: Number.isInteger(p.task) ? p.task : null,
    kind: typeof p.kind === 'string' ? p.kind : 'other',
    labelled: p.labelled === true,
    usage: isObj(p.usage) ? p.usage : null,
    rewrites: isObj(p.rewrites) ? p.rewrites : null,
    survived: Number.isFinite(p.survived) ? p.survived : null,
    model: p.model,
  }
}

export function buildRows(input) {
  try {
    const inp = isObj(input) ? input : {}
    const taskNums = (Array.isArray(inp.taskNums) ? inp.taskNums : []).filter((n) => Number.isInteger(n))
    const passes = (Array.isArray(inp.passes) ? inp.passes : []).map(normalisePass).filter(Boolean)
    const byTask = isObj(inp.commitMap?.byTask) ? inp.commitMap.byTask : {}
    const attempts = isObj(inp.attempts) ? inp.attempts : null
    const lost = isObj(inp.lost) ? inp.lost : null
    const findings = isObj(inp.findings) && Array.isArray(inp.findings.findings)
      ? inp.findings.findings.filter((f) => isObj(f) && !f.known)
      : null
    const orch = isObj(inp.orchestrator) ? inp.orchestrator : null
    const base = {
      step: str(inp.step), change: str(inp.change), text_in_force: str(inp.textInForce),
      version: passes.length ? str(passes[0].usage?.version) : '',
    }

    const used = new Set()
    const take = (test) => passes.filter((p) => {
      if (used.has(p) || !test(p)) return false
      used.add(p)
      return true
    })
    const rows = []
    const raw = []

    for (const t of taskNums) {
      const list = take((p) => p.task === t && !STEP_KINDS.includes(p.kind))
      const row = blankRow({ ...base, row: 'task', task: t })
      raw.push(passCells(row, list))
      const cm = isObj(byTask[t]) ? byTask[t] : null
      if (cm) {
        row.commit_map = str(cm.method)
        row.commits = Array.isArray(cm.commits) ? cm.commits.length : 0
        row.lines_added = num(cm.linesAdded)
        row.lines_deleted = num(cm.linesDeleted)
        row.size_lines = num(cm.sizeLines)
        row.files = num(cm.files)
        row.task_kind = str(cm.kind)
      }
      row.fix_rounds = Math.max(0, row.implement_passes + row.fix_passes - 1)
      const a = attempts && isObj(attempts[t]) ? attempts[t] : null
      if (a) {
        row.attempts_fix = num(a.attemptsFix)
        row.first_pass_clean = num(a.firstPassClean)
      }
      if (findings) {
        const w = (f) => (Array.isArray(f.tasks) && f.tasks.includes(t) ? 1 / f.tasks.length : 0)
        const c = severityCounts(findings, w)
        for (const k of Object.keys(c)) row[k] = round(c[k], 3)
      }
      if (lost) row.reports_lost = num(lost.byTask?.[t])
      rows.push(row)
    }

    const stepPart = (name, kinds) => {
      const row = blankRow({ ...base, row: name })
      raw.push(passCells(row, take((p) => kinds.includes(p.kind))))
      rows.push(row)
      return row
    }
    stepPart('planner', ['plan'])
    const br = stepPart('branch-review', ['branch-review'])
    if (findings) Object.assign(br, severityCounts(findings, () => 1))
    stepPart('branch-fix', ['branch-fix', 'branch-re-review'])

    const orow = blankRow({ ...base, row: 'orchestrator' })
    if (orch) {
      const u = usageCells(isObj(orch.usage) ? orch.usage : null)
      Object.assign(orow, u.cells)
      orow.passes = num(orch.sessions)
      orow.usd = round(u.usd, 4)
      orow.advisor_usd = round(u.advUsd, 4)
      orow.rewrites = num(orch.rewrites?.events)
      orow.rewrite_tok = num(orch.rewrites?.tokens)
      raw.push({ usd: u.usd, advUsd: u.advUsd })
    }
    rows.push(orow)

    const un = blankRow({ ...base, row: 'unassigned' })
    raw.push(passCells(un, take(() => true)))
    rows.push(un)

    const step = blankRow({ ...base, row: 'step' })
    for (const c of SUMMED) step[c] = rows.reduce((s, r) => s + (r[c] === '' ? 0 : num(r[c])), 0)
    step.usd = round(raw.reduce((s, x) => s + x.usd, 0), 4)
    step.advisor_usd = round(raw.reduce((s, x) => s + x.advUsd, 0), 4)
    const impl = passes.find((p) => p.kind === 'implement')
    const rev = passes.find((p) => p.kind === 'review')
    step.impl_model = impl ? str(impl.model) : ''
    step.review_model = rev ? str(rev.model) : ''
    const taskRows = rows.filter((r) => r.row === 'task')
    step.fix_rounds = taskRows.reduce((s, r) => s + r.fix_rounds, 0)
    if (attempts) {
      step.attempts_fix = taskRows.reduce((s, r) => s + num(r.attempts_fix), 0)
      step.first_pass_clean = taskRows.reduce((s, r) => s + num(r.first_pass_clean), 0)
    }
    if (findings) Object.assign(step, severityCounts(findings, () => 1))
    const surv = rows.filter((r) => r.saboteur_survived !== '')
    step.saboteur_survived = surv.length ? surv.reduce((s, r) => s + r.saboteur_survived, 0) : ''
    if (lost) step.reports_lost = num(lost.total)
    step.wall_h = Number.isFinite(inp.wallH) ? round(inp.wallH, 2) : ''
    rows.push(step)
    return rows
  } catch {
    return []
  }
}

function cell(v) {
  const s = str(v)
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}

export function toCsv(rows) {
  try {
    const list = Array.isArray(rows) ? rows.filter(isObj) : []
    const lines = [COLUMNS.join(',')]
    for (const r of list) lines.push(COLUMNS.map((c) => cell(r[c])).join(','))
    return lines.join('\n') + '\n'
  } catch {
    return COLUMNS.join(',') + '\n'
  }
}

// Records of the CSV text, or null when a quote is left open.
function records(text) {
  const out = []
  let rec = []
  let field = ''
  let quoted = false
  let i = 0
  while (i < text.length) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i += 2
          continue
        }
        quoted = false
      } else field += ch
      i++
      continue
    }
    if (ch === '"' && field === '') quoted = true
    else if (ch === ',') {
      rec.push(field)
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      rec.push(field)
      out.push(rec)
      rec = []
      field = ''
    } else field += ch
    i++
  }
  if (quoted) return null
  if (field !== '' || rec.length) {
    rec.push(field)
    out.push(rec)
  }
  return out
}

export function parseCsv(text) {
  try {
    if (typeof text !== 'string' || text.trim() === '') return []
    const recs = records(text)
    if (!recs || recs.length === 0) return []
    const [header, ...body] = recs
    if (header.some((h) => h === '')) return []
    const rows = body.filter((r) => !(r.length === 1 && r[0] === ''))
    if (rows.some((r) => r.length !== header.length)) return []
    return rows.map((r) => Object.fromEntries(header.map((h, k) => [h, r[k]])))
  } catch {
    return []
  }
}

const rowKey = (r) => (str(r.row) === 'task' ? 'task ' + str(r.task) : str(r.row))
const value = (x) => {
  if (x === '' || x === null || x === undefined) return null
  const n = Number(x)
  return Number.isFinite(n) ? n : null
}

export function shrunk(saved, rows) {
  try {
    const before = Array.isArray(saved) ? saved.filter(isObj) : []
    const now = new Map((Array.isArray(rows) ? rows.filter(isObj) : []).map((r) => [rowKey(r), r]))
    const out = []
    for (const s of before) {
      const k = rowKey(s)
      const r = now.get(k)
      if (!r) {
        out.push(k)
        continue
      }
      const less = ['passes', 'tok_total'].some((c) => {
        const was = value(s[c])
        if (was === null) return false
        const is = value(r[c])
        return is === null ? was > 0 : is < was
      })
      if (less) out.push(k)
    }
    return out
  } catch {
    return []
  }
}
