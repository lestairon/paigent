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
//   text its subject), fixLines entries (fix, with links; an undated one is listed after all dated
//   lines and before undated attempts), and Attempts rows (attempt, text "T<n> try <k> <kind>: <why>").
//   Attempts rows carry no date: each takes the date and time of the first History line naming the same `T<n>`, else it is undated and listed after all dated lines in file order.
//   Order: date descending, then time descending with an untimed line after timed ones of its date, then source rank (history, fix, decision, evidence, plan commit, attempt), then later-in-file first.
//   "File order" is each source's input order, except for commits: they arrive newest first, as git
//   lists them, so a plan commit's place is counted from the end and the newer of one date lists
//   first. Inputs are lists or wrappers ({ lines } from readHistory, { rows } from readAttempts) that may carry a
//   path; decisions and evidence take itemPath, History lines and attempts take ledgerPath (or the
//   wrapper's path). source.line is the item line number where the reader gives one, else null.
//
// Summary row (summaryOf, spec 7.2): SUMMARY_ROW is the one switch, read only as the default of
//   summaryOf's show option; show false gives hidden true and every other field empty. five lists
//   did, found, differs, open, safe from summary (a step's readSummary object, or a task's
//   taskSummary result { lines, reviewed, file }), 'not recorded' for a missing or empty key; each
//   entry carries reviewed (the taskSummary flag; null for a step summary or none), as does the
//   result. findings is, in order: for each { file, review } in findings whose review exists and
//   whose verdict is not 'approved' (null counts), its review findings (kind 'review', with file),
//   then, when that review has read false, one entry "findings not read: <file>" (kind 'unread',
//   severity null); then the carried minors (kind 'carried', severity 'minor'): for a task, those
//   whose task is n; else all. open and safe are overridden when that findings list is non-empty;
//   the original text stays. decisions is decisionsFor(decisions, { kind, n }). children, for an
//   idea, a criterion or a step with child summaries, is [{ id, did }] from each child's summary
//   did line ('not recorded' when absent). questions passes the item's open questions through as
//   { text, sections }. A missing review (null) adds nothing.

import { TASK_RUNGS, STEP_RUNGS, rollUp } from './unit-ladder.mjs'
import { decisionsFor, readSummary } from './unit-record.mjs'
import { commitsBetween } from './unit-changed.mjs'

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

const RANK = Object.freeze({ history: 0, fix: 1, decision: 2, evidence: 3, 'plan commit': 4, attempt: 5 })
const DATE = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^\d{2}:\d{2}$/

const namesTask = (text, n) => typeof text === 'string' && new RegExp('(?<![A-Za-z0-9_])T' + n + '(?![A-Za-z0-9_])').test(text)

export function historyOf(arg) {
  try {
    const { ledgerHistory, attempts, decisions, evidence, commits, planPath, fixes, itemPath = null, ledgerPath = null } = isObj(arg) ? arg : {}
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
    const undated = []
    ;(Array.isArray(fixes) ? fixes : []).forEach((f, i) => {
      if (!isObj(f) || typeof f.text !== 'string' || !(f.date === null || DATE.test(f.date ?? ''))) return
      const src = isObj(f.source) ? f.source : {}
      const e = {
        date: f.date, time: f.date !== null && TIME.test(f.time ?? '') ? f.time : null, text: f.text,
        source: { kind: 'fix', path: str(src.path) },
        links: Array.isArray(f.links) ? f.links.filter((l) => typeof l === 'string') : [],
      }
      if (e.date === null) undated.push(e)
      else entries.push({ ...e, at: i })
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

export const SUMMARY_ROW = true

const FIVE = ['did', 'found', 'differs', 'open', 'safe']
const NOT_RECORDED = 'not recorded'
const textOf = (x) => (typeof x === 'string' && x.trim() !== '' ? x : NOT_RECORDED)
const HIDDEN = () => ({ hidden: true, reviewed: null, five: [], children: [], decisions: [], findings: [], questions: [] })
const FALLBACK = () => ({
  hidden: false, reviewed: null, children: [], decisions: [], findings: [], questions: [],
  five: ['did', 'found', 'differs', 'open', 'safe'].map((key) => ({ key, text: 'not recorded', overridden: false, reviewed: null })),
})

function openFindings(reviews) {
  const out = []
  for (const r of Array.isArray(reviews) ? reviews : []) {
    if (!isObj(r) || !isObj(r.review)) continue
    const { review } = r
    if (review.verdict === 'approved') continue
    const file = str(r.file)
    for (const f of Array.isArray(review.findings) ? review.findings : []) {
      if (!isObj(f) || typeof f.text !== 'string') continue
      out.push({ kind: 'review', severity: SEVERITIES.includes(f.severity) ? f.severity : null, text: f.text, check: str(f.check), file })
    }
    if (review.read === false) {
      out.push({ kind: 'unread', severity: null, text: 'findings not read: ' + (file ?? NOT_RECORDED), check: null, file })
    }
  }
  return out
}

function carriedFor(carried, kind, n) {
  const list = (Array.isArray(carried) ? carried : []).filter((c) => isObj(c) && typeof c.text === 'string')
  const mine = kind === 'task' ? list.filter((c) => Number.isInteger(n) && c.task === n) : list
  return mine.map((c) => ({
    kind: 'carried', severity: 'minor', text: c.text, check: null, file: null,
    task: Number.isInteger(c.task) ? c.task : null, line: Number.isInteger(c.line) ? c.line : null,
  }))
}

export function summaryOf(arg, opts) {
  try {
    const show = isObj(opts) && Object.hasOwn(opts, 'show') && opts.show !== undefined ? opts.show : SUMMARY_ROW
    if (!show) return HIDDEN()
    const { kind, n, summary, childSummaries, decisions, findings, carried, questions } = isObj(arg) ? arg : {}
    const fromTask = isObj(summary) && isObj(summary.lines)
    const lines = fromTask ? summary.lines : isObj(summary) ? summary : {}
    const reviewed = fromTask && typeof summary.reviewed === 'boolean' ? summary.reviewed : null
    const open = [...openFindings(findings), ...carriedFor(carried, kind, n)]
    const five = FIVE.map((key) => ({
      key, text: textOf(lines[key]), overridden: (key === 'open' || key === 'safe') && open.length > 0, reviewed,
    }))
    const kids = Array.isArray(childSummaries) ? childSummaries.filter(isObj) : []
    const parentKind = kind === 'idea' || kind === 'criterion' || (kind === 'step' && kids.length > 0)
    const children = parentKind
      ? kids.map((c) => {
        const s = isObj(c.summary) ? (isObj(c.summary.lines) ? c.summary.lines : c.summary) : {}
        return { id: str(c.id) ?? NOT_RECORDED, did: textOf(s.did) }
      })
      : []
    const qs = (Array.isArray(questions) ? questions : [])
      .filter((q) => isObj(q) && typeof q.text === 'string')
      .map((q) => ({ text: q.text, sections: Array.isArray(q.sections) ? q.sections.filter((s) => typeof s === 'string') : [] }))
    return {
      hidden: false, reviewed, five, children,
      decisions: decisionsFor(decisions, { kind, n }), findings: open, questions: qs,
    }
  } catch {
    return FALLBACK()
  }
}

// One History entry per fix wave (S31 Task 6, spec §5.11): fixes is fixRanges's list, files a Map
// of ledger file name → text (as taskSummary reads), commits the step log newest first (optional).
// text is "corrected after branch review: <what>", <what> the did line of the report's last
// ## Summary, else the brief's first heading without its #s, else 'not recorded'. date is the date
// of the fix range's tip commit, else null. links lists fix-wave-<n>-{brief,report,review}.md that
// are present in files. One entry per wave number (the first wins). historyOf takes these as fixes.
export function fixLines(arg) {
  try {
    const { fixes, files, commits } = isObj(arg) ? arg : {}
    const get = typeof files?.get === 'function'
      ? (k) => { const t = files.get(k); return typeof t === 'string' ? t : null }
      : () => null
    const seen = new Set()
    const out = []
    for (const f of Array.isArray(fixes) ? fixes : []) {
      if (!isObj(f) || !Number.isInteger(f.n) || seen.has(f.n)) continue
      seen.add(f.n)
      const name = (k) => 'fix-wave-' + f.n + '-' + k + '.md'
      const report = get(name('report'))
      const brief = get(name('brief'))
      const did = report === null ? null : readSummary(report)?.did
      const heading = brief === null ? undefined : brief.split(/\r?\n/).find((l) => /^#{1,6}\s+\S/.test(l))
      const what = typeof did === 'string' && did.trim() !== ''
        ? did.trim()
        : typeof heading === 'string' ? heading.replace(/^#{1,6}\s+/, '').trim() : NOT_RECORDED
      const range = Array.isArray(commits) ? commitsBetween(commits, f.base, f.tip) : null
      const tip = Array.isArray(range) && range.length > 0 ? range[0] : null
      out.push({
        date: isObj(tip) && DATE.test(tip.date ?? '') ? tip.date : null,
        time: null,
        text: 'corrected after branch review: ' + what,
        source: { kind: 'fix', path: name('report') },
        links: ['brief', 'report', 'review'].map(name).filter((k) => get(k) !== null),
      })
    }
    return out
  } catch {
    return []
  }
}
