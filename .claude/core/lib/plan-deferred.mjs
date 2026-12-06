// A plan's `## Deferred records` section and its check against the open
// deferred records (S25, spec §5.12). The section sits after `## Review Focus`
// and before `### Context`, outside fences, and runs to the next level 1-3
// heading. Its lines are `- <id> — taken — Task <n>`, `- <id> — left — <reason>`,
// or the single line `- none`; lines not starting `- ` are prose.
// The check applies only while the plan's item is not closed, so old plans
// validate unchanged. No IO, never throws.

import { backtickPaths } from './backlog-parse.mjs'
import { recordMeets } from './deferred-match.mjs'
import { outsideFences, planTasks } from './plan-rules.mjs'

const ID = '[A-Za-z][A-Za-z0-9]*-D[1-9]\\d*'
const TAKEN = new RegExp(`^- (${ID}) — taken — Task ([1-9]\\d*)$`)
const LEFT = new RegExp(`^- (${ID}) — left — (\\S.*)$`)
const BOUNDARY = /^#{1,3}\s/
const SECTION = /§\d+(?:\.\d+)*/g

const safeLines = (text) => {
  try {
    return outsideFences(String(text ?? ''))
  } catch {
    return []
  }
}

export function planDeferred(text) {
  const out = { present: false, none: false, lines: [], problems: [] }
  let inside = false
  let noneLine = null
  for (const { text: raw, line } of safeLines(text)) {
    const t = raw.trimEnd()
    if (!inside) {
      if (!out.present && t === '## Deferred records') inside = out.present = true
      continue
    }
    if (BOUNDARY.test(t)) break
    if (!t.startsWith('- ')) continue
    if (t === '- none') {
      if (noneLine === null) noneLine = line
      else out.problems.push({ line, message: '- none is listed twice' })
      continue
    }
    const taken = TAKEN.exec(t)
    const left = taken ? null : LEFT.exec(t)
    if (!taken && !left) {
      out.problems.push({ line, message: `"${t}" is not "- <id> — taken — Task <n>", "- <id> — left — <reason>" or "- none"` })
      continue
    }
    const id = (taken ?? left)[1]
    if (out.lines.some((l) => l.id === id)) {
      out.problems.push({ line, message: `${id} is listed twice` })
      continue
    }
    out.lines.push(
      taken
        ? { id, verdict: 'taken', task: Number(taken[2]), reason: null, line }
        : { id, verdict: 'left', task: null, reason: left[2].trim(), line },
    )
  }
  if (noneLine !== null) {
    if (out.lines.length > 0) out.problems.push({ line: noneLine, message: '- none must be the only line' })
    else out.none = true
  }
  return out
}

// Unique paths from the code spans of each task's **Files:** block: from the
// **Files:** line to the next line starting ** in that task.
export function planFiles(text) {
  const paths = []
  try {
    const lines = safeLines(text)
    for (const task of planTasks(String(text ?? ''))) {
      let inFiles = false
      for (const { text: t, line } of lines) {
        if (line <= task.line || line >= task.end) continue
        if (t.startsWith('**Files:**')) inFiles = true
        else if (t.startsWith('**')) inFiles = false
        if (!inFiles) continue
        for (const p of backtickPaths(t)) if (!paths.includes(p)) paths.push(p)
      }
    }
  } catch {
    return paths
  }
  return paths
}

// { spec, section } for each §N.M on the header's **Spec:** line (the header
// ends at the first `## ` line), when spec is given.
export function planSections(text, spec) {
  if (typeof spec !== 'string' || spec === '') return []
  const out = []
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    if (raw.startsWith('## ')) break
    if (!raw.startsWith('**Spec:**')) continue
    for (const m of raw.matchAll(SECTION)) if (!out.some((s) => s.section === m[0])) out.push({ spec, section: m[0] })
  }
  return out
}

const isOpen = (r) => r.state?.kind === 'open'

// item: { id, status, spec } or null; records: every well-formed record.
export function checkPlanDeferred(text, { item, records = [] } = {}) {
  if (!item || item.status === 'closed') return []
  const findings = []
  const add = (rule, message) => findings.push({ rule, message })
  const d = planDeferred(text)
  const all = Array.isArray(records) ? records : []
  const meet = { paths: planFiles(text), sections: planSections(text, item.spec) }
  const meeting = all.filter((r) => isOpen(r) && recordMeets(r, meet))

  for (const p of d.problems) add('deferred-section', `line ${p.line}: ${p.message}`)
  if (!d.present) {
    if (meeting.length > 0) {
      add('deferred-section', `no "## Deferred records" section, but open records meet the plan's files or sections: ${meeting.map((r) => r.id).join(', ')}`)
    }
    return findings
  }
  const listed = new Set(d.lines.map((l) => l.id))
  for (const r of meeting) {
    if (!listed.has(r.id)) add('deferred-unrecorded', `${r.id} is open and meets the plan's files or sections; say taken (with the task) or left (with a reason)`)
  }
  const tasks = new Set(planTasks(String(text ?? '')).map((t) => t.n))
  for (const l of d.lines) {
    const r = all.find((x) => x.id === l.id)
    if (!r) add('deferred-unknown', `line ${l.line}: ${l.id} names no record`)
    else if (!isOpen(r) && !(r.state?.kind === 'taken' && r.state.by === item.id) && !(r.leftBy ?? []).some((x) => x.by === item.id)) {
      add('deferred-unknown', `line ${l.line}: ${l.id} is neither open nor taken by or left by ${item.id}`)
    }
    if (l.verdict === 'taken' && !tasks.has(l.task)) add('deferred-task', `line ${l.line}: ${l.id} is taken by Task ${l.task}, which the plan does not have`)
  }
  return findings
}
