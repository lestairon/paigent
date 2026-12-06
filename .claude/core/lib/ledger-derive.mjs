// deriveLedger({ planText, reviews, preps, progress }): the Task lines and Attempts rows of a step's
// progress.md, derived from the plan, the task-<n>-review.md files, the task-<n>-prep.md files and the
// current progress.md (its cost table and History). Pure and never throwing.
//
// Run order: the plan's tasks by number; a task whose section starts with
// `**Superseded by:** Task <M>, Task <K>` is followed directly by M and K (recursively).

import { planTasks } from './plan-rules.mjs'
import { readPasses } from './review-passes.mjs'
import { COST_HEADER, readHistory } from './ledger-blocks.mjs'

const TIERS = { haiku: 1, sonnet: 2, opus: 3 }
const SUPERSEDED_BY = /^\*\*Superseded by:\*\*\s*(.*)$/

const EMPTY = () => ({ taskLines: [], rows: [], problems: [] })

// Task number → successor numbers, for the tasks whose section opens with a Superseded by line.
function supersededMap(lines, tasks) {
  const out = new Map()
  for (const t of tasks) {
    const first = lines.slice(t.line, t.end - 1).find((l) => l.trim() !== '')
    const m = first === undefined ? null : SUPERSEDED_BY.exec(first.trim())
    if (!m) continue
    const succ = [...m[1].matchAll(/Task (\d+)/g)].map((x) => Number(x[1]))
    if (succ.length > 0) out.set(t.n, succ)
  }
  return out
}

function runOrder(tasks, superseded) {
  const nums = [...new Set(tasks.map((t) => t.n))].sort((a, b) => a - b)
  const known = new Set(nums)
  const order = []
  const seen = new Set()
  const visit = (n) => {
    if (seen.has(n) || !known.has(n)) return
    seen.add(n)
    order.push(n)
    for (const s of superseded.get(n) ?? []) visit(s)
  }
  nums.forEach(visit)
  return order
}

// "T<n>" / "T<n> fix <k>" → model, read from the rows after the cost header (later rows win).
function costModels(progress) {
  const models = new Map()
  if (typeof progress !== 'string') return models
  let inTable = false
  for (const line of progress.split(/\r?\n/)) {
    if (COST_HEADER.test(line)) {
      inTable = true
      continue
    }
    if (!inTable) continue
    if (!line.startsWith('|')) {
      inTable = false
      continue
    }
    const cells = line.split('|').slice(1).map((c) => c.trim())
    if (cells.length < 3 || cells[0] === '' || /^[:-]+$/.test(cells[0])) continue
    models.set(cells[0], cells[2].toLowerCase())
  }
  return models
}

const tier = (model) => (model !== undefined && Object.hasOwn(TIERS, model) ? TIERS[model] : null)

function escalates(models, n, k) {
  const cur = tier(models.get(`T${n} fix ${k - 1}`))
  const prev = tier(models.get(k === 2 ? `T${n}` : `T${n} fix ${k - 2}`))
  return cur !== null && prev !== null && cur > prev
}

export function deriveLedger(input) {
  try {
    return derive(input ?? {})
  } catch {
    return EMPTY()
  }
}

function derive({ planText, reviews, preps, progress }) {
  if (typeof planText !== 'string') return EMPTY()
  const reviewMap = reviews instanceof Map ? reviews : new Map()
  const prepSet = preps instanceof Set ? preps : new Set()
  const progressText = typeof progress === 'string' ? progress : null

  const tasks = planTasks(planText)
  const inPlan = new Set(tasks.map((t) => t.n))
  const superseded = supersededMap(planText.split(/\r?\n/), tasks)
  const order = runOrder(tasks, superseded)

  const read = new Map()
  const problems = []
  for (const n of [...reviewMap.keys()].sort((a, b) => a - b)) {
    const file = `task-${n}-review.md`
    if (!inPlan.has(n)) {
      problems.push({ file, message: `task ${n} is not in the plan` })
      continue
    }
    const r = readPasses(reviewMap.get(n))
    read.set(n, r.passes)
    for (const message of r.problems) problems.push({ file, message })
  }
  if (problems.length > 0) return { taskLines: [], rows: [], problems }

  const models = costModels(progressText)
  const history = progressText === null ? [] : readHistory(progressText).lines.map((l) => l.text)
  const hasHistory = (prefix) => history.some((t) => t.startsWith(prefix))

  const active = order.filter((n) => read.has(n) || superseded.has(n))
  const taskLines = []
  const rows = []
  for (const n of active) {
    const passes = read.get(n) ?? []
    const file = `task-${n}-review.md`
    const succ = superseded.get(n)
    if (succ) taskLines.push(`Task ${n}: superseded by ${succ.join(', ')}`)
    else {
      const ok = passes.find((p) => p.verdict === 'approved' && p.exit === 0)
      if (ok) taskLines.push(`Task ${n}: complete (commits ${passes[0].range.base}..${ok.range.tip}, review approved: ${file})`)
    }

    for (const p of passes) {
      let kind = p.n === 1 ? 'first' : 'fix'
      if (p.n >= 2 && p.wave === null && escalates(models, n, p.n)) kind = 'escalate'
      if (p.n === 5 && hasHistory(`T${n} re-specify: `)) kind = 're-specify'
      let fault = p.fault ?? '—'
      let why = p.why
      if (p.verdict === 'approved' && p.exit !== 0) {
        fault = p.fault ?? 'unit'
        why = `approved over EXIT=${p.exit}; ${why}`
      }
      let prep = ''
      if (p.n === 1 && prepSet.has(n)) {
        const writer = active[active.indexOf(n) - 1]
        const wp = writer === undefined ? undefined : read.get(writer)
        if (hasHistory(`T${n} prep discarded`)) prep = 'discarded'
        else if (wp && (wp.filter((x) => x.wave === null).length > 1 || wp[0].flagged)) prep = 'stale'
        else prep = 'used'
      }
      rows.push(`| T${n} | ${p.n} | ${kind} | ${fault} | ${prep} | ${why.replaceAll('|', '/')} (${file}) |`)
    }
    if (succ && passes.length > 0) {
      rows.push(`| T${n} | ${passes.length + 1} | split | — |  | superseded by ${succ.join(', ')} |`)
    }
  }
  return { taskLines, rows, problems }
}
