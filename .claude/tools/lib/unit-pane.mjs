// Pane data for the unit pane (S31 Task 4, spec §7.2, §7.4): the ladder, the safe? line and the
// merged History. Pure: no IO, never throws. Missing data is null or 'not recorded', never a pass.
//
// Ladder (ladderOf): a task lists TASK_RUNGS and a childless step STEP_RUNGS, with current its own
//   rung (null when unknown) and counts, live, notRecorded and lowest null. A parent rolls up its
//   children with rollUp over the children's ladder: a step's children are its tasks (TASK_RUNGS),
//   or its child steps when it has no plan (STEP_RUNGS, told by a child's kind 'step'); an idea's
//   and a criterion's children are steps (STEP_RUNGS). For a parent, rungs is the children's ladder,
//   current and lowest are rollUp's lowest (null when any live child has no known rung), own is the
//   parent's own rung, and counts, live and notRecorded are rollUp's. A proposed part gives
//   { rungs: [], current: 'proposed', counts: null }; an outline task gives null.
//
// Safe? (safeOf): hard is the review's fullCheck ('not run' without a review); findings counts the
//   findings by severity (critical, important, minor; a null severity is unrated), taken from the
//   findings argument when it is a list, else from the review; findings is null when there is no
//   review, or when the review has read: false and yields none; a read: false review that yields
//   some keeps the counts and the result gains unread: true. worldFiles is the number of changed
//   paths under crates/ (null when changed is null); pinned is the review's pinned or
//   'not recorded'.
//
// History (historyOf): ledger "## History" lines (kind history), item Decisions (decision) and
//   Evidence (evidence), commits whose files include planPath (plan commit, date from the commit,
//   text its subject), and Attempts rows (attempt, text "T<n> try <k> <kind>: <why>").
//   Attempts rows carry no date: each takes the date and time of the first History line naming the same `T<n>`, else it is undated and listed after all dated lines in file order.
//   Order: date descending, then time descending with an untimed line after timed ones of its date, then source rank (history, decision, evidence, plan commit, attempt), then later-in-file first.
//   "File order" is each source's input order, except for commits: they arrive newest first, as git
//   lists them, so a plan commit's place is counted from the end and the newer of one date lists
//   first. Inputs are lists or wrappers ({ lines } from readHistory, { rows } from readAttempts) that may carry a
//   path; decisions and evidence take itemPath, History lines and attempts take ledgerPath (or the
//   wrapper's path). source.line is the item line number where the reader gives one, else null.

import { TASK_RUNGS, STEP_RUNGS, rollUp } from './unit-ladder.mjs'

const isObj = (x) => x !== null && typeof x === 'object'
const str = (x) => (typeof x === 'string' ? x : null)
const listOf = (x, key) => (Array.isArray(x) ? x : isObj(x) && Array.isArray(x[key]) ? x[key] : [])
const pathOf = (x, fallback) => (isObj(x) && !Array.isArray(x) && typeof x.path === 'string' ? x.path : fallback)

function leaf(rungs, rung) {
  return {
    rungs,
    current: typeof rung === 'string' && rungs.includes(rung) ? rung : null,
    counts: null,
    live: null,
    notRecorded: null,
    lowest: null,
  }
}

function parent(rungs, rung, children) {
  const r = rollUp(children, rungs)
  return {
    rungs,
    current: r.lowest ?? null,
    counts: r.counts,
    live: r.live,
    notRecorded: r.notRecorded,
    lowest: r.lowest ?? null,
    own: typeof rung === 'string' ? rung : null,
  }
}

export function ladderOf(unit) {
  try {
    if (!isObj(unit)) return null
    const { kind, rung, children } = unit
    const kids = Array.isArray(children) ? children : []
    if (kind === 'task') return leaf(TASK_RUNGS, rung)
    if (kind === 'part') return { rungs: [], current: 'proposed', counts: null }
    if (kind === 'outline') return null
    if (kind === 'step') {
      if (kids.length === 0) return leaf(STEP_RUNGS, rung)
      const steps = kids.some((c) => isObj(c) && c.kind === 'step')
      return parent(steps ? STEP_RUNGS : TASK_RUNGS, rung, kids)
    }
    if (kind === 'idea' || kind === 'criterion') return parent(STEP_RUNGS, rung, kids)
    return null
  } catch {
    return null
  }
}

const SEVERITIES = ['critical', 'important', 'minor']

function countFindings(list) {
  const out = { critical: 0, important: 0, minor: 0, unrated: 0 }
  for (const f of list) {
    const s = isObj(f) ? f.severity : null
    if (SEVERITIES.includes(s)) out[s]++
    else out.unrated++
  }
  return out
}

const NOT_RUN = () => ({ hard: 'not run', findings: null, worldFiles: null, pinned: 'not recorded' })

export function safeOf(arg) {
  try {
    const { review = null, findings = null, changed = null } = isObj(arg) ? arg : {}
    const rev = isObj(review) ? review : null
    const out = NOT_RUN()
    if (isObj(changed) && Array.isArray(changed.files)) {
      out.worldFiles = changed.files.filter((f) => isObj(f) && typeof f.path === 'string' && f.path.startsWith('crates/')).length
    }
    if (rev === null) return out
    out.hard = rev.fullCheck === 'pass' || rev.fullCheck === 'fail' || rev.fullCheck === 'not run' ? rev.fullCheck : 'not run'
    out.pinned = rev.pinned === null || rev.pinned === undefined ? 'not recorded' : rev.pinned
    const list = Array.isArray(findings) ? findings : Array.isArray(rev.findings) ? rev.findings : []
    if (rev.read === false) {
      if (list.length === 0) return out
      out.findings = countFindings(list)
      out.unread = true
      return out
    }
    out.findings = countFindings(list)
    return out
  } catch {
    return NOT_RUN()
  }
}

const RANK = Object.freeze({ history: 0, decision: 1, evidence: 2, 'plan commit': 3, attempt: 4 })
const DATE = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^\d{2}:\d{2}$/

const namesTask = (text, n) => typeof text === 'string' && new RegExp('(?<![A-Za-z0-9_])T' + n + '(?![A-Za-z0-9_])').test(text)

export function historyOf(arg) {
  try {
    const { ledgerHistory, attempts, decisions, evidence, commits, planPath, itemPath = null, ledgerPath = null } = isObj(arg) ? arg : {}
    const entries = []
    const history = listOf(ledgerHistory, 'lines').filter((h) => isObj(h) && DATE.test(h.date ?? ''))
    const hPath = pathOf(ledgerHistory, str(ledgerPath))
    history.forEach((h, i) => entries.push({
      date: h.date, time: TIME.test(h.time ?? '') ? h.time : null, text: String(h.text ?? ''),
      source: { kind: 'history', path: hPath, line: null }, at: i,
    }))
    const item = (list, kind) => listOf(list, kind).forEach((d, i) => {
      if (!isObj(d) || !DATE.test(d.date ?? '')) return
      entries.push({
        date: d.date, time: null, text: String(d.text ?? ''),
        source: { kind: kind === 'decisions' ? 'decision' : 'evidence', path: pathOf(list, str(itemPath)), line: Number.isInteger(d.line) ? d.line : null },
        at: i,
      })
    })
    item(decisions, 'decisions')
    item(evidence, 'evidence')
    const plan = str(planPath)
    if (plan !== null) {
      const log = listOf(commits, 'commits')
      log.forEach((c, i) => {
        if (!isObj(c) || !DATE.test(c.date ?? '') || !Array.isArray(c.files)) return
        if (!c.files.some((f) => isObj(f) && f.path === plan)) return
        entries.push({
          date: c.date, time: null, text: String(c.subject ?? ''),
          source: { kind: 'plan commit', path: plan, line: null, sha: str(c.sha) }, at: log.length - 1 - i,
        })
      })
    }
    const undated = []
    const aPath = pathOf(attempts, str(ledgerPath))
    listOf(attempts, 'rows').forEach((a, i) => {
      if (!isObj(a) || !Number.isInteger(a.task)) return
      const text = 'T' + a.task + ' try ' + a.try + ' ' + a.kind + ': ' + a.why
      const source = { kind: 'attempt', path: aPath, line: null }
      const h = history.find((x) => namesTask(x.text, a.task))
      if (h) entries.push({ date: h.date, time: TIME.test(h.time ?? '') ? h.time : null, text, source, at: i })
      else undated.push({ date: null, time: null, text, source })
    })
    entries.sort((x, y) =>
      (x.date < y.date ? 1 : x.date > y.date ? -1 : 0) ||
      (x.time === y.time ? 0 : x.time === null ? 1 : y.time === null ? -1 : x.time < y.time ? 1 : -1) ||
      RANK[x.source.kind] - RANK[y.source.kind] ||
      y.at - x.at)
    return [...entries.map(({ at, ...e }) => e), ...undated]
  } catch {
    return []
  }
}
