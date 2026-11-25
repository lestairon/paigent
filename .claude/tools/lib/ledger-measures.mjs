// Counts over a step ledger's progress file, review files and reports. Pure, never throws.
import { readAttempts, readSummary, ATTEMPTS_HEADER } from './ledger-blocks.mjs'

const RULE = /\brule:\s*(R\d+|none)\b/
const CHECK = /\bcheck:\s*(hard|soft)\b/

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
    }
  } catch {
    return { attempts: null, findings: null, concerns: { reports: 0, withConcerns: 0 }, summary: { present: false } }
  }
}
