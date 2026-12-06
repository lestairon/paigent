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
// Safe? (safeOf): hard is the review's fullCheck, one of 'pass', 'fail', 'not run' or
//   'not recorded' (a mention the review reader cannot read, or a review that never mentions the
//   full check), and 'not run' without a review, for a review that says it was not run, or for any
//   other value (S44-D1); findings counts the findings by severity (critical, important, minor; a
//   null severity is unrated), taken from the findings argument when it is a list, else from the
//   review; findings is null when there is no review, or when the review has read: false and
//   yields none; a read: false review that yields some keeps the counts and the result gains
//   unread: true. worldFiles is the number of changed paths under the worldPrefixes argument, [] by default (null when changed is
//   null); pinned is the review's pinned or 'not recorded'.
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
//   whose task is n; else all. A carried minor is settled, and left out of findings, when it is
//   closed (some record of records, the step item's parsed deferred records, has from.path equal to
//   progressPath, from.line equal to the minor's line, and state.kind 'dismissed' or 'taken') or
//   fixed later (its task is an integer and fixesByTask, a Map n → [{ n: wave, review, report }],
//   holds a non-empty list for it; review and report are ledger file names or null). settled lists
//   those as { text, task, line, closedBy: { id, state } | null, fixWaves: [{ n, review, report }] }
//   in file order (S31-D20); a task: null minor is settled only by its record. records,
//   progressPath and fixesByTask are optional: without them nothing is settled.
//   open and safe are overridden when that findings list is non-empty;
//   the original text stays. decisions is decisionsFor(decisions, { kind, n }). children, for an
//   idea, a criterion or a step with child summaries, is [{ id, did }] from each child's summary
//   did line ('not recorded' when absent). questions passes the item's open questions through as
//   { text, sections }. A missing review (null) adds nothing.

import { TASK_RUNGS, STEP_RUNGS, rollUp, taskRung, stepRung } from './unit-ladder.mjs'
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
    const { review = null, findings = null, changed = null, worldPrefixes = [] } = isObj(arg) ? arg : {}
    const prefixes = Array.isArray(worldPrefixes) ? worldPrefixes.filter((p) => typeof p === 'string') : []
    const rev = isObj(review) ? review : null
    const out = NOT_RUN()
    if (isObj(changed) && Array.isArray(changed.files)) {
      out.worldFiles = changed.files.filter((f) => isObj(f) && typeof f.path === 'string' && prefixes.some((p) => f.path.startsWith(p))).length
    }
    if (rev === null) return out
    out.hard = ['pass', 'fail', 'not run', 'not recorded'].includes(rev.fullCheck) ? rev.fullCheck : 'not run'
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
      ; (Array.isArray(fixes) ? fixes : []).forEach((f, i) => {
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
const HIDDEN = () => ({ hidden: true, reviewed: null, five: [], children: [], decisions: [], findings: [], settled: [], questions: [] })
const FALLBACK = () => ({
  hidden: false, reviewed: null, children: [], decisions: [], findings: [], settled: [], questions: [],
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

// The record that closed a carried minor: same ledger path and line, dismissed or taken; else null.
function closingRecord(records, progressPath, line) {
  if (typeof progressPath !== 'string' || progressPath === '' || !Number.isInteger(line) || !Array.isArray(records)) return null
  const r = records.find((x) => isObj(x) && isObj(x.from) && x.from.path === progressPath && x.from.line === line &&
    isObj(x.state) && (x.state.kind === 'dismissed' || x.state.kind === 'taken'))
  return r === undefined ? null : { id: str(r.id) ?? NOT_RECORDED, state: r.state }
}

// The fix waves whose commits are attributed to a task (fixesByTask's list for it), well-formed only.
function wavesFor(fixesByTask, task) {
  if (!Number.isInteger(task) || !(fixesByTask instanceof Map)) return []
  const list = fixesByTask.get(task)
  return (Array.isArray(list) ? list : [])
    .filter((w) => isObj(w) && Number.isInteger(w.n))
    .map((w) => ({ n: w.n, review: str(w.review), report: str(w.report) }))
}

function settle(minors, records, progressPath, fixesByTask) {
  const open = []
  const settled = []
  for (const m of minors) {
    const closedBy = closingRecord(records, progressPath, m.line)
    const fixWaves = wavesFor(fixesByTask, m.task)
    if (closedBy === null && fixWaves.length === 0) open.push(m)
    else settled.push({ text: m.text, task: m.task, line: m.line, closedBy, fixWaves })
  }
  return { open, settled }
}

export function summaryOf(arg, opts) {
  try {
    const show = isObj(opts) && Object.hasOwn(opts, 'show') && opts.show !== undefined ? opts.show : SUMMARY_ROW
    if (!show) return HIDDEN()
    const { kind, n, summary, childSummaries, decisions, findings, carried, questions, records, progressPath, fixesByTask } = isObj(arg) ? arg : {}
    const fromTask = isObj(summary) && isObj(summary.lines)
    const lines = fromTask ? summary.lines : isObj(summary) ? summary : {}
    const reviewed = fromTask && typeof summary.reviewed === 'boolean' ? summary.reviewed : null
    const minors = settle(carriedFor(carried, kind, n), records, progressPath, fixesByTask)
    const open = [...openFindings(findings), ...minors.open]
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
      decisions: decisionsFor(decisions, { kind, n }), findings: open, settled: minors.settled, questions: qs,
    }
  } catch {
    return FALLBACK()
  }
}

// Whether a unit has a written summary (S48, spec 7.2), by kind: a task's own summary.lines; a step's own
// summary, else a child's; an idea or criterion, a child's only (a child: c.summary.lines, else c.summary).
export function hasWrittenSummary(input) {
  try {
    const hasLine = (o) => isObj(o) && FIVE.some((k) => typeof o[k] === 'string' && o[k].trim() !== '')
    const { kind, summary, childSummaries } = isObj(input) ? input : {}
    if (kind === 'task') return isObj(summary) && hasLine(summary.lines)
    if (kind !== 'step' && kind !== 'idea' && kind !== 'criterion') return false
    if (kind === 'step' && hasLine(summary)) return true
    return (Array.isArray(childSummaries) ? childSummaries : [])
      .some((c) => isObj(c) && hasLine(isObj(c.summary) && isObj(c.summary.lines) ? c.summary.lines : c.summary))
  } catch {
    return false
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


// The pane's rows (S31 Task 7, spec 7.2): paneRows turns one unit's record into the rows of 7.2,
// in order: name, summary, ladder, changed, safe, history, deferred, links. Each row is
// { row, label, lines: [{ text, muted, link, files }] }; link is { root, path } or null, files a
// list of strings or null. A row with nothing to show has the one line 'not recorded' (deferred
// lists the unit's own deferred records, and is empty when it has none; a hidden summary row is
// empty on every kind but step; a shown summary row has no lines when the unit has no written
// summary (hasWrittenSummary: a task's own block, a step's own block or a child's, an idea's or
// criterion's child's)). The record (assembled by routes.mjs's unitOf) is
// { id, kind, key, alias, title, why, root, itemPath, ledgerDir, summary (summaryOf's input),
// ladder (ladderOf's result), safe (safeOf's result), changed (changedOf's result or null),
// history (historyOf's result, source paths repo-relative), links (repo-relative paths that
// exist), deferred (the item's own parsed deferred records, every state; absent for tasks and
// parts) }. deferred: one line per record "<id> — <state> — <what>", state 'open', 'taken by <id>'
// or 'dismissed (<reason>)', linked to the item file. show is passed to summaryOf; hidden gives, on
// a unit of kind step, the one line naming the re-run results, and no lines on every other kind.
// summary: the five lines (overridden ones muted), children, decisions, findings ("minor (carried): "
//   for an unsettled carried minor), then each settled minor, muted: "minor (carried, closed: <id>
//   <state>): <text>" linked to the item, or "minor (carried; fix wave <w> later changed T<n>'s
//   files): <text>" linked to the wave's review, else its report; then questions.
// name: the label is "<id> · <key>" (just "<id>" when the unit has no key), then the title, the
//   why line and, for a part alias, "also <partId>".
// safe: "hard: … · findings: <c> critical, <i> important, <m> minor[, <u> unrated][ (not all
//   read)] · world code: <n> files|none|not recorded · pinned: …"; findings: not recorded when
//   safeOf's findings is null.
// changed: "<files> files, +<a> −<d>" (with "(<b> binary)" when some file has no line counts),
//   then a line per file, or for a task a line per commit "<sha7> <subject>" with its files.
// paneText(rows): plain text, each label on its own line, its lines indented two spaces, muted
//   lines prefixed "~ ", a commit's files indented four spaces. Both are pure and never throw.
// Added fields (S49, spec §3.2): some lines carry fields beside { text, muted, link, files } for the
//   page. The why line, when a why is recorded, has sentence (the why without "why: "). Each ladder
//   rung line has rung, plain (plainOf(rung)) and reached (the marked rung), plus count { n, of }
//   when the count text is shown; the part line "▶ proposed" has rung, plain and reached true; the
//   "own: X" line has own true, rung X and plain. The safe line has facts (plainFacts of the safe).
//   A History line from a ledger History line or an Attempts row whose text leads with a task
//   token T<n> has unit 'T<n>'. paneText ignores them all, and a line they do not apply to does
//   not have them as keys. PLAIN and plainFacts hold the plain words of spec §6.4.
export const HIDDEN_RESULTS = 'docs/studies/2026-11-24-recursive-decomposition/retrial-s19/results.md'

const lineOf = (text, extra) => ({ text: String(text), muted: false, link: null, files: null, ...(extra ?? {}) })

export const PLAIN = Object.freeze({
  briefed: 'brief written',
  committed: 'built',
  'check passes': 'checks pass',
  'review clean': 'reviewed, clean',
  merged: 'merged',
  planned: 'planned',
  built: 'built',
  'branch review clean': 'branch reviewed, clean',
  proposed: 'proposed',
})
export function plainOf(phrase) {
  if (typeof phrase !== 'string') return NOT_RECORDED
  return Object.hasOwn(PLAIN, phrase) ? PLAIN[phrase] : phrase
}

// Now (S49, spec §6.1): nowOf(steps) gives { steps: [block] }, one block per step in flight, from
//   each step's { id, title, status, split, tasks, ledger, names }: tasks the plan's [{ n, title }]
//   (null for no or an unreadable plan), ledger readLedger's result, names the ledger file names.
//   A block is { id, title, task, state, progress, waiting, spent, last }; task and progress count
//   the live tasks (superseded ones dropped), state is taskRung's rung of the first live task not
//   done in NOW_STATE or PLAIN words, or stepRung's when every live task is done; waiting is an
//   owner stop as the last History line, else a split under review; spent sums the readable cost
//   entries; last is the newest History line's date and time. Every missing value is null, never a
//   default (R4); a malformed step gives a block with every field but id and title null.
export const NOW_STATE = Object.freeze({ briefed: 'brief written', committed: 'built, not yet review clean' })
const OWNER_STOP = /(?<![A-Za-z0-9_])owner stop(?![A-Za-z0-9_])/
const SPLIT_WAITS = 'a split proposal waits for your review'
const hasIn = (set, n) => {
  try {
    return typeof set?.has === 'function' && set.has(n) === true
  } catch {
    return false
  }
}
function emptyNow(s) {
  let id = NOT_RECORDED
  let title = NOT_RECORDED
  try {
    id = str(s?.id) ?? NOT_RECORDED
    title = str(s?.title) ?? NOT_RECORDED
  } catch { }
  return { id, title, task: null, state: null, progress: null, waiting: null, spent: null, last: null }
}
const stateOf = (rung, words) => (typeof rung === 'string' ? { rung, plain: words(rung) } : null)
function spentOf(ledger) {
  if (ledger === null) return null
  const entries = ledger.cost instanceof Map ? [...ledger.cost.values()] : []
  const unreadable = Number.isInteger(ledger.unreadable?.cost) ? ledger.unreadable.cost : 0
  if (entries.length === 0 && unreadable === 0) return null
  const readable = entries.filter((e) => isObj(e) && Number.isFinite(e.tokens) && Number.isFinite(e.seconds))
  if (readable.length === 0) return { tokens: null, seconds: null, unreadable }
  let tokens = 0
  let seconds = 0
  for (const e of readable) {
    tokens += e.tokens
    seconds += e.seconds
  }
  return { tokens, seconds, unreadable }
}
function nowBlock(s) {
  const block = emptyNow(s)
  if (!isObj(s)) return block
  const ledger = isObj(s.ledger) ? s.ledger : null
  const names = Array.isArray(s.names) ? s.names : []
  const live = (Array.isArray(s.tasks) ? s.tasks : []).filter((t) => isObj(t) && Number.isInteger(t.n) && !hasIn(ledger?.superseded, t.n))
  if (live.length > 0) {
    const of = live.length
    const k = live.findIndex((t) => !hasIn(ledger?.done, t.n))
    block.progress = live.map((t, i) => ({ n: t.n, state: hasIn(ledger?.done, t.n) ? 'done' : i === k ? 'current' : 'todo' }))
    if (k < 0) {
      block.task = { allDone: true, of }
      block.state = stateOf(stepRung({ status: s.status, tasks: { live: of, counts: { 'review clean': of } } }).rung, plainOf)
    } else {
      const t = live[k]
      block.task = { k: k + 1, of, n: t.n, title: str(t.title) }
      const words = (r) => (Object.hasOwn(NOW_STATE, r) ? NOW_STATE[r] : plainOf(r))
      block.state = stateOf(taskRung(t.n, { ledger, files: names, stepStatus: s.status }).rung, words)
    }
  }
  const history = (Array.isArray(ledger?.history) ? ledger.history : []).filter(isObj)
  const lastLine = history.length > 0 ? history[history.length - 1] : null
  if (lastLine !== null && typeof lastLine.text === 'string' && OWNER_STOP.test(lastLine.text)) {
    block.waiting = { kind: 'owner stop', text: lastLine.text, date: str(lastLine.date), time: str(lastLine.time) }
  } else if (typeof s.split === 'string' && s.split !== '' && s.status === 'planned') {
    block.waiting = { kind: 'split', text: SPLIT_WAITS }
  }
  block.spent = spentOf(ledger)
  block.last = lastLine === null ? null : { date: str(lastLine.date), time: str(lastLine.time) }
  return block
}
export function nowOf(steps) {
  if (!Array.isArray(steps)) return { steps: [] }
  return {
    steps: steps.map((s) => {
      try {
        return nowBlock(s)
      } catch {
        return emptyNow(s)
      }
    }),
  }
}

const HARD_PLAIN = Object.freeze({ pass: 'checks passed', fail: 'checks failed', 'not run': 'checks not run', 'not recorded': 'checks: not recorded' })
const FINDING_KEYS = ['critical', 'important', 'minor', 'unrated']

function findingsPlain(f) {
  if (!isObj(f)) return 'findings: ' + NOT_RECORDED
  const parts = []
  let total = 0
  for (const k of FINDING_KEYS) {
    const n = Number.isInteger(f[k]) ? f[k] : 0
    if (n > 0) parts.push(n + ' ' + k)
    total += n
  }
  if (parts.length === 0) return 'no findings'
  const list = parts.length === 1 ? parts[0] : parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1]
  return list + (total === 1 ? ' finding' : ' findings')
}

export function plainFacts(safe) {
  const s = isObj(safe) ? safe : {}
  const hard = str(s.hard) ?? NOT_RECORDED
  const f = isObj(s.findings) ? s.findings : null
  const unread = f !== null && s.unread === true
  const world = Number.isInteger(s.worldFiles) ? s.worldFiles : null
  const pinned = str(s.pinned) ?? NOT_RECORDED
  const findings = { key: 'findings', value: f, plain: findingsPlain(f) + (unread ? ' (not all read)' : '') }
  if (unread) findings.unread = true
  return [
    { key: 'hard', value: hard, plain: Object.hasOwn(HARD_PLAIN, hard) ? HARD_PLAIN[hard] : 'checks: ' + hard },
    findings,
    { key: 'world', value: world, plain: world === null ? 'world code: ' + NOT_RECORDED : world === 0 ? 'no world code touched' : world === 1 ? '1 world-code file touched' : world + ' world-code files touched' },
    { key: 'pinned', value: pinned, plain: pinned === 'none' ? 'no pinned value changed' : 'pinned: ' + pinned },
  ]
}

const TASK_TOKEN = /^T(\d+)(?![A-Za-z0-9_])/
const linkTo = (root, path) => (typeof path === 'string' && path !== '' ? { root: typeof root === 'string' ? root : 'main', path } : null)
const inDir = (dir, name) => (typeof name === 'string' && name !== '' ? (typeof dir === 'string' && dir !== '' ? dir + '/' + name : null) : null)
const orNot = (lines) => (lines.length > 0 ? lines : [lineOf(NOT_RECORDED)])

function fileText(f) {
  if (!isObj(f) || typeof f.path !== 'string') return NOT_RECORDED
  return Number.isInteger(f.added) && Number.isInteger(f.deleted) ? f.path + ' +' + f.added + ' −' + f.deleted : f.path + ' binary'
}

function nameRow(r) {
  const label = typeof r.key === 'string' && r.key !== '' ? r.id + ' · ' + r.key : String(r.id ?? NOT_RECORDED)
  const lines = [lineOf(str(r.title) ?? NOT_RECORDED), lineOf('why: ' + (str(r.why) ?? NOT_RECORDED), str(r.why) === null ? undefined : { sentence: r.why })]
  if (typeof r.alias === 'string' && r.alias !== '') lines.push(lineOf('also ' + r.alias))
  return { row: 'name', label, lines }
}

function summaryRow(r, show) {
  const s = summaryOf(r.summary, { show })
  if (s.hidden) {
    // The notice shows once, on the step pane (S20-D8); the row object stays on every kind.
    const notice = () => lineOf('summary row hidden: acceptance re-run failed', { link: linkTo('main', HIDDEN_RESULTS) })
    return { row: 'summary', label: 'summary', lines: r.kind === 'step' ? [notice()] : [] }
  }
  if (!hasWrittenSummary(r.summary)) return { row: 'summary', label: 'summary', lines: [] }
  const lines = []
  for (const f of s.five) {
    let text = f.key + ': ' + f.text
    if (f.reviewed === false) text += ' (not reviewed)'
    if (f.overridden) text += ' (overridden by the findings below)'
    lines.push(lineOf(text, { muted: f.overridden === true }))
  }
  for (const c of s.children) lines.push(lineOf('child ' + c.id + ': ' + c.did))
  for (const d of s.decisions) lines.push(lineOf('decision ' + d.date + ': ' + d.text, { link: linkTo(r.root, str(r.itemPath)) }))
  for (const f of s.findings) {
    const head = f.kind === 'unread' ? '' : f.kind === 'carried' ? 'minor (carried): ' : (f.severity ?? 'unrated') + ': '
    lines.push(lineOf(head + f.text, { link: linkTo(r.root, inDir(r.ledgerDir, f.file)) }))
  }
  for (const m of Array.isArray(s.settled) ? s.settled : []) lines.push(settledLine(r, m))
  for (const q of s.questions) lines.push(lineOf('question: ' + q.text + (q.sections.length > 0 ? ' (' + q.sections.join(', ') + ')' : '')))
  return { row: 'summary', label: 'summary', lines: orNot(lines) }
}

// A settled carried minor (S31-D20), muted: closed by its record (linked to the item), else changed
// by a later fix wave (the first wave listed, lowest first as routes.mjs builds them; linked to its
// review, else its report, else no link).
function settledLine(r, m) {
  if (isObj(m.closedBy)) {
    return lineOf('minor (carried, closed: ' + m.closedBy.id + ' ' + stateText(m.closedBy.state) + '): ' + m.text,
      { muted: true, link: linkTo(r.root, str(r.itemPath)) })
  }
  const first = (Array.isArray(m.fixWaves) ? m.fixWaves : [])[0] ?? {}
  return lineOf('minor (carried; fix wave ' + first.n + ' later changed T' + m.task + "'s files): " + m.text,
    { muted: true, link: linkTo(r.root, inDir(r.ledgerDir, first.review ?? first.report ?? null)) })
}

function ladderRow(r) {
  const l = isObj(r.ladder) ? r.ladder : null
  const lines = []
  if (l !== null) {
    const rungs = Array.isArray(l.rungs) ? l.rungs : []
    if (rungs.length === 0 && typeof l.current === 'string') lines.push(lineOf('▶ ' + l.current, { rung: l.current, plain: plainOf(l.current), reached: true }))
    for (const rung of rungs) {
      const mark = rung === l.current ? '▶ ' : '  '
      const count = isObj(l.counts) && Number.isInteger(l.counts[rung]) && Number.isInteger(l.live) ? ' ' + l.counts[rung] + ' of ' + l.live : ''
      const extra = { rung, plain: plainOf(rung), reached: rung === l.current }
      if (count !== '') extra.count = { n: l.counts[rung], of: l.live }
      lines.push(lineOf(mark + rung + count, extra))
    }
    if (rungs.length > 0 && l.current === null) lines.push(lineOf('current rung: not recorded'))
    if (Number.isInteger(l.notRecorded) && l.notRecorded > 0) lines.push(lineOf(l.notRecorded + ' of ' + l.live + ' not recorded'))
    if (typeof l.own === 'string') lines.push(lineOf('own: ' + l.own, { own: true, rung: l.own, plain: plainOf(l.own) }))
  }
  return { row: 'ladder', label: 'ladder', lines: orNot(lines) }
}

function safeRow(r) {
  const s = isObj(r.safe) ? r.safe : safeOf(null)
  const f = s.findings
  let findings = NOT_RECORDED
  if (isObj(f)) {
    findings = f.critical + ' critical, ' + f.important + ' important, ' + f.minor + ' minor'
    if (Number.isInteger(f.unrated) && f.unrated > 0) findings += ', ' + f.unrated + ' unrated'
    if (s.unread === true) findings += ' (not all read)'
  }
  const world = Number.isInteger(s.worldFiles) ? (s.worldFiles === 0 ? 'none' : s.worldFiles + ' files') : NOT_RECORDED
  const text = 'hard: ' + s.hard + ' · findings: ' + findings + ' · world code: ' + world + ' · pinned: ' + (str(s.pinned) ?? NOT_RECORDED)
  return { row: 'safe', label: 'safe', lines: [lineOf(text, { facts: plainFacts(s) })] }
}

function changedRow(r) {
  const c = isObj(r.changed) ? r.changed : null
  if (c === null || !Array.isArray(c.files)) return { row: 'changed', label: 'changed', lines: [lineOf(NOT_RECORDED)] }
  const binary = c.files.filter((f) => isObj(f) && !(Number.isInteger(f.added) && Number.isInteger(f.deleted))).length
  const lines = [lineOf(c.files.length + ' files, +' + c.added + ' −' + c.deleted + (binary > 0 ? ' (' + binary + ' binary)' : ''))]
  if (r.kind === 'task') {
    for (const k of Array.isArray(c.commits) ? c.commits : []) {
      if (!isObj(k)) continue
      lines.push(lineOf(String(k.sha ?? '').slice(0, 7) + ' ' + String(k.subject ?? ''), { files: (Array.isArray(k.files) ? k.files : []).map(fileText) }))
    }
  } else {
    for (const f of c.files) lines.push(lineOf(fileText(f)))
  }
  return { row: 'changed', label: 'changed', lines }
}

function historyRow(r) {
  const lines = (Array.isArray(r.history) ? r.history : []).filter(isObj).map((h) => {
    const extra = { link: linkTo(r.root, isObj(h.source) ? str(h.source.path) : null) }
    const kind = isObj(h.source) ? h.source.kind : null
    const m = (kind === 'history' || kind === 'attempt') && typeof h.text === 'string' ? TASK_TOKEN.exec(h.text) : null
    if (m !== null) extra.unit = 'T' + m[1]
    return lineOf(
      (typeof h.date === 'string' ? h.date : 'undated') + (typeof h.time === 'string' ? ' ' + h.time : '') + ' ' + String(h.text ?? ''),
      extra,
    )
  })
  return { row: 'history', label: 'history', lines: orNot(lines) }
}

function stateText(s) {
  if (!isObj(s)) return NOT_RECORDED
  if (s.kind === 'open') return 'open'
  if (s.kind === 'taken') return 'taken by ' + (str(s.by) ?? NOT_RECORDED)
  if (s.kind === 'dismissed') return 'dismissed (' + (str(s.reason) ?? NOT_RECORDED) + ')'
  return NOT_RECORDED
}

function deferredRow(r) {
  const lines = (Array.isArray(r.deferred) ? r.deferred : []).filter(isObj).map((d) => lineOf(
    (str(d.id) ?? NOT_RECORDED) + ' — ' + stateText(d.state) + ' — ' + (str(d.what) ?? NOT_RECORDED),
    { link: linkTo(r.root, str(r.itemPath)) },
  ))
  return { row: 'deferred', label: 'deferred', lines }
}

function linksRow(r) {
  const lines = (Array.isArray(r.links) ? r.links : []).filter((p) => typeof p === 'string' && p !== '').map((p) => lineOf(p, { link: linkTo(r.root, p) }))
  return { row: 'links', label: 'links', lines: orNot(lines) }
}

export function paneRows(record, opts) {
  const show = isObj(opts) && Object.hasOwn(opts, 'show') && opts.show !== undefined ? opts.show : SUMMARY_ROW
  const r = isObj(record) ? record : {}
  const rows = []
  const add = (fn, row) => {
    try {
      rows.push(fn())
    } catch {
      rows.push({ row, label: row, lines: [lineOf(NOT_RECORDED)] })
    }
  }
  add(() => nameRow(r), 'name')
  add(() => summaryRow(r, show), 'summary')
  add(() => ladderRow(r), 'ladder')
  add(() => changedRow(r), 'changed')
  add(() => safeRow(r), 'safe')
  add(() => historyRow(r), 'history')
  add(() => deferredRow(r), 'deferred')
  add(() => linksRow(r), 'links')
  return rows
}

export function paneText(rows) {
  try {
    const out = []
    for (const row of Array.isArray(rows) ? rows : []) {
      if (!isObj(row)) continue
      out.push(String(row.label ?? row.row ?? ''))
      for (const l of Array.isArray(row.lines) ? row.lines : []) {
        if (!isObj(l)) continue
        out.push('  ' + (l.muted === true ? '~ ' : '') + String(l.text ?? ''))
        for (const f of Array.isArray(l.files) ? l.files : []) out.push('    ' + String(f))
      }
    }
    return out.length > 0 ? out.join('\n') + '\n' : ''
  } catch {
    return ''
  }
}
