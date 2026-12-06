// Resume digest, pure: no IO, never throws. Used by .claude/tools/step-resume.mjs.
// Written for plan 2026-11-25-orchestrator-cost-and-review-gaps (S32, D5): a few short lines that say
// where a step stands, so a resumed orchestrator reads them instead of every ledger file.
import { readAttempts, readHistory, readSummary, readSuperseded } from '../../core/lib/ledger-blocks.mjs'
import { planTasks } from '../../core/lib/plan-rules.mjs'

export const MAX_LINES = 30
export const MAX_LINE = 200
const MAX_HISTORY = 3
const MAX_OPEN = 5

const str = (x) => (typeof x === 'string' ? x : '')
const one = (s) => String(s).replace(/\s+/g, ' ').trim()
const cut = (s) => (s.length > MAX_LINE ? s.slice(0, MAX_LINE - 1) + '…' : s)
const list = (ns) => (ns.length > 0 ? ns.join(', ') : 'none')
const byNumber = (a, b) => a - b

// Task numbers on "Task N: complete" lines of progress.md.
function completeTasks(progress) {
  const out = new Set()
  for (const line of progress.split(/\r?\n/)) {
    const m = /^(?:[-*]\s+)?Task (\d+): complete\b/.exec(line)
    if (m) out.add(Number(m[1]))
  }
  return out
}

function nextLine(tasks, done, superseded, rows, branchReview) {
  if (tasks.length === 0) return '- next: unknown (the plan names no tasks)'
  const live = tasks.filter((t) => !superseded.has(t.n) && !done.has(t.n)).sort((a, b) => a.n - b.n)
  if (live.length === 0) return branchReview !== null && branchReview !== undefined && str(branchReview) !== ''
    ? '- next: close-out'
    : '- next: branch review'
  const t = live[0]
  const mine = rows.filter((r) => r.task === t.n)
  let line = '- next: Task ' + t.n + ' (' + one(t.title) + '), tries so far ' + mine.length
  if (mine.length > 0) {
    const last = mine[mine.length - 1]
    line += '; last: ' + last.kind + ' ' + (last.fault ?? '—')
  }
  return line
}

function markersLine(markers, done) {
  const parts = []
  for (const mk of Array.isArray(markers) ? markers : []) {
    const name = mk && typeof mk.name === 'string' ? mk.name : ''
    const m = /-T(\d+)-/.exec(name)
    if (!m || done.has(Number(m[1]))) continue
    parts.push({ name, word: str(mk.text).trim().split(/\s+/)[0] || '—' })
  }
  parts.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  return '- markers: ' + (parts.length > 0 ? parts.map((p) => p.name + '=' + p.word).join(', ') : 'none')
}

// planPath, planText, progress: strings. reviews: { <task number>: review text }. branchReview: text or
// null. markers: [{ name, text }]. → at most MAX_LINES lines of at most MAX_LINE characters; never a
// whole block, report or diff.
export function resumeDigest({ planPath, planText, progress, reviews, branchReview, markers } = {}) {
  const prog = str(progress)
  const tasks = planTasks(str(planText))
  const done = completeTasks(prog)
  const superseded = new Set(readSuperseded(prog).keys())
  const { rows } = readAttempts(prog)
  const out = [
    '## Resume',
    '- plan: ' + one(str(planPath) || 'unknown') + '; tasks ' + tasks.length + '; complete ' +
      list([...done].sort(byNumber)) + '; superseded ' + list([...superseded].sort(byNumber)),
    nextLine(tasks, done, superseded, rows, branchReview),
    markersLine(markers, done),
  ]
  for (const h of readHistory(prog).lines.slice(-MAX_HISTORY)) {
    out.push('- history: ' + one([h.date, h.time, h.text].filter((p) => p !== null).join(' ')))
  }
  const revs = reviews && typeof reviews === 'object' ? reviews : {}
  let opens = 0
  for (const n of [...done].sort(byNumber)) {
    if (opens >= MAX_OPEN) break
    const open = readSummary(str(revs[n]))?.open
    if (open === null || open === undefined || one(open) === '' || /^none\.?$/i.test(one(open))) continue
    out.push('- open: T' + n + ' ' + one(open))
    opens++
  }
  return out.slice(0, MAX_LINES).map(cut)
}
