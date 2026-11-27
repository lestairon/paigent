import { posix } from 'node:path'
import {
  blockSections, readSummary, readAttempts, readHistory, lastHistory, readSuperseded, ATTEMPTS_HEADER, COST_HEADER,
} from './ledger-blocks.mjs'

const { basename } = posix

export { blockSections, readSummary, readAttempts, readHistory, lastHistory, readSuperseded }

// Pure readers for a step's ledger. No IO. Four formats are documented here; the first (completion
// and cost) is the old format and reads exactly as it always did.
// Completion: a line matching /^(?:[-*]\s+)?Task (\d+): complete\b/ marks that task done.
//   Nothing else counts (DONE_WITH_CONCERNS, "Task 1+2", "Task 6a").
// Cost: table rows after a "| step | agent | model | tokens | duration |" header, up to the next
//   line starting with "#". Prose lines between rows and the separator row are skipped. A step cell
//   T<n> alone or followed by a space and more text ("T1 review", "T1 fix 2") attributes the row to
//   task n; other step cells ("T7,T9", "Task 1") are ignored. Tokens are a comma-grouped integer,
//   seconds read as "<n> s" at the start of the duration cell. Rows sum per task; a row whose tokens
//   and duration cells are both a dash is skipped; any other unreadable row makes that task's entry
//   null (unknown). unreadable.cost counts the T<n> rows not summed: dash rows, unreadable rows and
//   later rows of a task already null. An Attempts header also ends a cost table, so an Attempts
//   row can never count as cost.
// Summary: a "## Summary" block, ended by the next line starting with "#". The last block in the
//   file wins; the first line per key did, found, differs, open, safe (optional "- " or "* "
//   bullet, then "key: value") gives its value; a missing key is null; no block gives null.
// Attempts: after a header "| task | try | kind | fault | prep | why |" (case-insensitive), rows
//   up to the next "#" line. Task cell T<n>; try a positive integer; kind one of first, fix,
//   escalate, re-specify, split; fault input, context, unit or empty/-/em dash; prep used, stale,
//   discarded or empty/-/em dash; why the rest of the row. Other rows are counted unreadable.
// History: a "## History" block of lines "- YYYY-MM-DD HH:MM <text>" (the time is optional:
//   "- YYYY-MM-DD <text>" also reads); the last readable line is the step's latest event.
// Superseded: a line "Task N: superseded by M, K" marks task N replaced by tasks M and K; it is
//   done-like and never also counts as live. When a task is superseded twice, the later line wins.

const DONE = /^(?:[-*]\s+)?Task (\d+): complete\b/
const SECONDS = /^(\d+(?:\.\d+)?)\s*s\b/
const STEP = /^T(\d+)(?:\s|$)/
const DASH = /^[—–-]$/

export function readLedger(text) {
  const done = new Set()
  const cost = new Map()
  let costUnreadable = 0
  let inTable = false
  for (const line of String(text).split(/\r?\n/)) {
    const m = DONE.exec(line)
    if (m) done.add(Number(m[1]))
    if (COST_HEADER.test(line)) {
      inTable = true
      continue
    }
    if (line.startsWith('#') || ATTEMPTS_HEADER.test(line)) {
      inTable = false
      continue
    }
    if (!inTable || !line.startsWith('|')) continue
    const cells = line.split('|').slice(1, -1).map((c) => c.trim())
    const t = STEP.exec(cells[0])
    if (!t) continue
    const n = Number(t[1])
    if (cost.get(n) === null) {
      costUnreadable++
      continue
    }
    if (cells.length < 5) {
      cost.set(n, null)
      costUnreadable++
      continue
    }
    if (DASH.test(cells[3]) && DASH.test(cells[4])) {
      costUnreadable++
      continue
    }
    const tokenText = cells[3].replace(/,/g, '')
    const s = SECONDS.exec(cells[4])
    if (!/^\d+$/.test(tokenText) || !s) {
      cost.set(n, null)
      costUnreadable++
      continue
    }
    const prev = cost.get(n) ?? { tokens: 0, seconds: 0 }
    cost.set(n, { tokens: prev.tokens + Number(tokenText), seconds: prev.seconds + Number(s[1]) })
  }
  const a = readAttempts(text)
  const h = readHistory(text)
  return {
    done, cost, summary: readSummary(text), attempts: a.rows, history: h.lines, superseded: readSuperseded(text),
    unreadable: { attempts: a.unreadable, history: h.unreadable, cost: costUnreadable },
  }
}

export function ledgerCandidates(planPath, dirs) {
  const base = basename(String(planPath))
  const stem = base.replace(/\.md$/, '')
  const candidates = []
  if (dirs.some((d) => d.name === stem)) candidates.push(stem)
  const others = dirs
    .filter((d) => d.name !== stem && d.planPath !== null && basename(d.planPath) === base)
    .map((d) => d.name)
    .sort()
  candidates.push(...others)
  const progress = candidates.find((c) => dirs.find((d) => d.name === c)?.hasProgress) ?? null
  return { candidates, progress }
}
