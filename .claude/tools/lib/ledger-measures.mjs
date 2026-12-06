// Counts over a step ledger's progress file, review files and reports. Pure, never throws.
// summaries: errors are the "- summary <key>:" list lines of reviews; tokens are the characters of
// every "## Summary" block (heading and lines, joined by newlines) in all three, / 3.6, rounded once;
// stepTokens sums the tokens cells of the cost tables in progress (each a spawn's final context size as the
// harness reports it, not usage: cache reads are not in it), null when there is none; prose lines
// (not starting with "|") inside a table are skipped, and a blank line, a "#" line or the Attempts header ends it.
// costUnreadable is readLedger(progress).unreadable.cost: the T<n> cost rows the view could not sum.
// history: counts over the "## History" lines of progress.
import { blockSections, readAttempts, readHistory, readSummary, ATTEMPTS_HEADER, COST_HEADER } from '../../core/lib/ledger-blocks.mjs'
import { readLedger } from '../../core/lib/view-ledger.mjs'

const RULE = /\brule:\s*(R\d+|none)\b/
const CHECK = /\bcheck:\s*(hard|soft)\b/
const SUMMARY_ERROR = /^\s*[-*]\s+summary (did|found|differs|open|safe):/
const TASK_FIX = /^T\d+ fix(?: round| \d+)?\b/
const BRANCH_FIX_WAVE = /^branch fix wave \d+:/
const REPORT_LOST = /^(?:T\d+|plan rev \d+|branch(?: fix wave \d+)?) report lost\b/
const CHARS_PER_TOKEN = 3.6

const strs = (v) => (Array.isArray(v) ? v.map((x) => String(x ?? '')) : [])

function attemptsOf(progress) {
  if (!progress.split(/\r?\n/).some((l) => ATTEMPTS_HEADER.test(l))) return null
  const { rows, unreadable } = readAttempts(progress)
  const byKind = { first: 0, fix: 0, escalate: 0, 're-specify': 0, split: 0 }
  const faults = { input: 0, context: 0, unit: 0 }
  const prep = { used: 0, stale: 0, discarded: 0 }
  const perTask = new Map()
  for (const r of rows) {
    byKind[r.kind]++
    if (r.fault) faults[r.fault]++
    if (r.prep) prep[r.prep]++
    perTask.set(r.task, [...(perTask.get(r.task) ?? []), r.kind])
  }
  const firstPassClean = [...perTask.values()].filter((k) => k.length === 1 && k[0] === 'first').length
  return { rows: rows.length, unreadable, tasks: perTask.size, byKind, faults, firstPassClean, prep }
}

function findingsOf(reviews) {
  const f = { tagged: 0, withRuleId: 0, ruleNone: 0, checkHard: 0, checkSoft: 0 }
  let any = false
  for (const text of reviews) {
    for (const line of text.split(/\r?\n/)) {
      const r = RULE.exec(line)
      if (!r) continue
      any = true
      f.tagged++
      if (r[1] === 'none') f.ruleNone++
      else f.withRuleId++
      const c = CHECK.exec(line)
      if (c) c[1] === 'hard' ? f.checkHard++ : f.checkSoft++
    }
  }
  return any ? f : null
}

function summaryErrorsOf(reviews) {
  const keys = reviews.flatMap((t) => t.split(/\r?\n/)).flatMap((l) => SUMMARY_ERROR.exec(l)?.[1] ?? [])
  return { errors: keys.length, safeErrors: keys.filter((k) => k === 'safe').length }
}

function summaryTokensOf(texts) {
  const blocks = texts.flatMap((t) => blockSections(t, 'Summary'))
  const chars = blocks.reduce((n, lines) => n + ['## Summary', ...lines].join('\n').length, 0)
  return Math.round(chars / CHARS_PER_TOKEN)
}

function stepTokensOf(progress) {
  let total = null
  let inTable = false
  for (const line of progress.split(/\r?\n/)) {
    if (COST_HEADER.test(line)) {
      total ??= 0
      inTable = true
      continue
    }
    if (!inTable) continue
    if (line.trim() === '' || line.startsWith('#') || ATTEMPTS_HEADER.test(line)) {
      inTable = false
      continue
    }
    if (!line.startsWith('|')) continue
    const cell = (line.split('|')[4] ?? '').trim().replaceAll(',', '')
    if (/^\d+$/.test(cell)) total += Number(cell)
  }
  return total
}

function historyOf(progress) {
  const { lines, unreadable } = readHistory(progress)
  const count = (re) => lines.filter((l) => re.test(l.text)).length
  return {
    taskFixRounds: count(TASK_FIX),
    branchFixWaves: count(BRANCH_FIX_WAVE),
    reportsLost: count(REPORT_LOST),
    unreadable,
  }
}

export function ledgerMeasures(input) {
  try {
    const progress = String(input?.progress ?? '')
    const reviews = strs(input?.reviews)
    const reports = strs(input?.reports)
    return {
      attempts: attemptsOf(progress),
      findings: findingsOf(reviews),
      concerns: { reports: reports.length, withConcerns: reports.filter((r) => r.includes('DONE_WITH_CONCERNS')).length },
      summary: { present: readSummary(progress) !== null },
      summaries: {
        ...summaryErrorsOf(reviews),
        tokens: summaryTokensOf([progress, ...reports, ...reviews]),
        stepTokens: stepTokensOf(progress),
        costUnreadable: readLedger(progress).unreadable.cost,
      },
      history: historyOf(progress),
    }
  } catch {
    return {
      attempts: null,
      findings: null,
      concerns: { reports: 0, withConcerns: 0 },
      summary: { present: false },
      summaries: { errors: 0, safeErrors: 0, tokens: 0, stepTokens: null, costUnreadable: 0 },
      history: { taskFixRounds: 0, branchFixWaves: 0, reportsLost: 0, unreadable: 0 },
    }
  }
}
