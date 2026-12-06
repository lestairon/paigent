// Step quality readings over a ledger: fix rounds per task, lost reports, branch-review findings by
// severity, and saboteur survivors. Pure, never throws.
import { ATTEMPTS_HEADER, readAttempts, readHistory } from '../../core/lib/ledger-blocks.mjs'
import { readReview } from './unit-record.mjs'

// The same rule as REPORT_LOST in ledger-measures.mjs (not exported there).
const REPORT_LOST = /^(?:T\d+|plan rev \d+|branch(?: fix wave \d+)?) report lost\b/
const TASK_REPORT_LOST = /^T(\d+) report lost\b/
const SEVERITIES = ['critical', 'important', 'minor']
const KNOWN = /carried from|already (recorded|carried)|is resolved|resolved \(/i

export function attemptsByTask(progress) {
  try {
    const text = String(progress ?? '')
    if (!text.split(/\r?\n/).some((l) => ATTEMPTS_HEADER.test(l))) return null
    const perTask = new Map()
    for (const r of readAttempts(text).rows) perTask.set(r.task, [...(perTask.get(r.task) ?? []), r.kind])
    const out = {}
    for (const [t, kinds] of perTask) {
      out[t] = {
        attemptsFix: kinds.filter((k) => k === 'fix').length,
        firstPassClean: kinds.length === 1 && kinds[0] === 'first' ? 1 : 0,
      }
    }
    return out
  } catch {
    return null
  }
}

export function reportsLost(progress) {
  try {
    const byTask = {}
    let total = 0
    for (const l of readHistory(String(progress ?? '')).lines) {
      if (REPORT_LOST.test(l.text)) total++
      const m = TASK_REPORT_LOST.exec(l.text)
      if (m) byTask[Number(m[1])] = (byTask[Number(m[1])] ?? 0) + 1
    }
    return { byTask, total }
  } catch {
    return { byTask: {}, total: 0 }
  }
}

// The study's attribution: a named task first, else the tasks that changed a file the finding names.
function attribute(taskNums, fileTasks, text) {
  const ts = [...text.matchAll(/\b(?:T|Task |task-?)(\d+)\b/g)].map((m) => +m[1]).filter((n) => taskNums.includes(n))
  if (ts.length) return { tasks: [...new Set(ts)], by: 'named' }
  const paths = [...text.matchAll(/[\w./-]+\.(?:mjs|md|rs|js|css|json|toml)\b/g)].map((m) => m[0])
  const hit = new Set()
  for (const p of paths) {
    for (const [f, set] of Object.entries(fileTasks)) {
      if (f === p || f.endsWith('/' + p)) for (const x of set) hit.add(x)
    }
  }
  if (hit.size) return { tasks: [...hit], by: 'path' }
  return { tasks: [], by: 'none' }
}

export function branchFindings(text, opts) {
  try {
    if (typeof text !== 'string' || text.trim() === '') return null
    const taskNums = Array.isArray(opts?.taskNums) ? opts.taskNums : []
    const ft = opts?.fileTasks
    const fileTasks = ft !== null && typeof ft === 'object' ? ft : {}
    const review = readReview(text)
    const findings = review.findings
      .filter((f) => SEVERITIES.includes(f.severity))
      .map((f) => ({ severity: f.severity, known: KNOWN.test(f.text), ...attribute(taskNums, fileTasks, f.text) }))
    return { read: review.read, findings }
  } catch {
    return null
  }
}

const SURVIVED_ROW = /^\s*\|\s*survived\s*\|\s*(\d+)\s*\|/i
const SURVIVED_LINE = /^\s*(?:[-*]\s+)?[*`]*survived[*`]*\s*:[*`]*\s*(.*?)\s*$/i

function survivedValue(raw) {
  const v = raw.replace(/[*`]+$/, '').trim()
  if (/^\d+$/.test(v)) return Number(v)
  if (/^none$/i.test(v) || /^\[\s*\]$/.test(v)) return 0
  const inner = /^\[(.*)\]$/.exec(v)
  const list = inner ? inner[1] : v
  if (!inner && !list.includes(',')) return null
  return list.split(',').filter((x) => x.trim() !== '').length
}

export function survivedOf(text) {
  try {
    for (const line of String(text ?? '').split(/\r?\n/)) {
      const row = SURVIVED_ROW.exec(line)
      if (row) return Number(row[1])
      const m = SURVIVED_LINE.exec(line)
      if (m) {
        const n = survivedValue(m[1])
        if (n !== null) return n
      }
    }
    return null
  } catch {
    return null
  }
}
