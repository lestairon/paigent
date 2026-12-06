// Deferred-record edits of item files for backlog-write: add a record, dismiss
// one, and apply a plan's `## Deferred records` lines (taken and left).
// Forms: .claude/skills/step/SKILL.md section 6, **Deferred records.**; grammar
// in lib/deferred-records.mjs. No IO, never throws: each edit returns
// { text } (applyPlanLines { texts }) or { error }. Lines are split and joined
// on \n only, so every other byte stays.
import { parseItem } from './backlog-parse.mjs'
import { parseDeferred } from './deferred-records.mjs'
import { planDeferred } from './plan-deferred.mjs'

const DATE = /^\d{4}-\d{2}-\d{2}$/
const ITEM_ID = /^[A-Za-z][A-Za-z0-9]*$/
const RECORD_ID = /^([A-Za-z][A-Za-z0-9]*)-D([1-9]\d*)$/
const RECORD = /^- ([A-Za-z][A-Za-z0-9]*)-D([1-9]\d*) — /
const FIELD = /^  - /
const SECTION_TOKEN = /^§\d+(?:\.\d+)*$/

const oneLine = (s) => typeof s === 'string' && s.trim() !== '' && !/[\r\n]/.test(s)

export const stateLine = (date, state) => `  - state: ${date} — ${state}`
export const leftByLine = (date, step, reason) => `  - left by: ${date} — ${step} — ${reason}`

// → { start, end } of the "## Deferred" section (end: the next "## " line or
// the line count), or null.
function deferredSection(lines) {
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith('## ') && lines[i].trimEnd() === '## Deferred') {
      let end = i + 1
      while (end < lines.length && !lines[end].startsWith('## ')) end++
      return { start: i, end }
    }
  }
  return null
}

// The index of the last non-blank line in [from, to), or from - 1.
function lastFilled(lines, from, to) {
  let at = from - 1
  for (let i = from; i < to; i++) if (lines[i].trim() !== '') at = i
  return at
}

// The record line of id and the index of its last field line, or null.
function recordSpan(lines, id) {
  const s = deferredSection(lines)
  if (!s) return null
  for (let i = s.start + 1; i < s.end; i++) {
    const m = RECORD.exec(lines[i])
    if (m && `${m[1]}-D${m[2]}` === id) {
      let last = i
      while (last + 1 < s.end && FIELD.test(lines[last + 1])) last++
      return { line: i, last }
    }
  }
  return null
}

const stateIndex = (lines, span) => {
  for (let i = span.line + 1; i <= span.last; i++) if (lines[i].startsWith('  - state:')) return i
  return -1
}

// A touches token: "§N.M" as given, else a path, backticked once.
function touchToken(t) {
  const s = String(t).trim()
  if (SECTION_TOKEN.test(s)) return s
  const bare = /^`([^`]*)`$/.exec(s)
  return `\`${bare ? bare[1] : s}\``
}

// fields: { item, what, from, line?, touches (array or "a, b"), rule?, date }.
// Adds "- <item>-D<n> — <what>" with its from, touches, rule (when given) and
// open state lines under the last line of ## Deferred (n: the item's highest
// record number + 1, from 1); the heading is added at the end when missing.
export function addRecord(text, fields = {}) {
  const { item, what, from, line, touches, rule, date } = fields ?? {}
  if (typeof item !== 'string' || !ITEM_ID.test(item)) return { error: `item id "${item}" is not an id` }
  if (!oneLine(what)) return { error: 'what must be one non-empty line' }
  if (!oneLine(from) || /\s|`/.test(from)) return { error: 'from must be one repo-relative path' }
  if (line !== undefined && line !== null && !/^[1-9]\d*$/.test(String(line))) return { error: `from line "${line}" must be a positive number` }
  if (typeof date !== 'string' || !DATE.test(date)) return { error: `date "${date}" must be YYYY-MM-DD` }
  const tokens = (Array.isArray(touches) ? touches : typeof touches === 'string' ? touches.split(',') : []).map((t) => String(t).trim()).filter((t) => t !== '')
  if (tokens.length === 0) return { error: 'touches names no path or section' }
  if (tokens.some((t) => /\s/.test(t))) return { error: 'a touches token has whitespace in it' }
  if (rule !== undefined && rule !== null && !oneLine(rule)) return { error: 'rule must be one line' }

  const lines = String(text).split('\n')
  let n = 0
  for (const l of lines) {
    const m = RECORD.exec(l)
    if (m && m[1] === item) n = Math.max(n, Number(m[2]))
  }
  const record = [
    `- ${item}-D${n + 1} — ${what}`,
    `  - from: \`${from}\`${line === undefined || line === null ? '' : `:${line}`}`,
    `  - touches: ${tokens.map(touchToken).join(', ')}`,
    ...(rule === undefined || rule === null ? [] : [`  - rule: ${rule}`]),
    stateLine(date, 'open'),
  ]
  const s = deferredSection(lines)
  const out = [...lines]
  if (s) {
    out.splice(lastFilled(lines, s.start + 1, s.end) + 1, 0, ...record)
  } else {
    const at = lastFilled(lines, 0, lines.length) + 1
    out.splice(at, 0, ...(at === 0 ? [] : ['']), '## Deferred', ...record)
    if (out[out.length - 1] !== '') out.push('')
  }
  return { text: out.join('\n') }
}

// The open record id's state line set to "dismissed (<reason>)".
export function dismissRecord(text, id, reason, date) {
  if (typeof id !== 'string' || !RECORD_ID.test(id)) return { error: `"${id}" is not a record id` }
  if (!oneLine(reason) || /[()]/.test(reason)) return { error: 'the reason must be one line without parentheses' }
  if (typeof date !== 'string' || !DATE.test(date)) return { error: `date "${date}" must be YYYY-MM-DD` }
  const lines = String(text).split('\n')
  const span = recordSpan(lines, id)
  if (!span) return { error: `no record ${id}` }
  const meta = parseItem(text, '').meta
  const rec = parseDeferred(text, { spec: meta.spec }).records.find((r) => r.id === id)
  if (!rec) return { error: `${id} does not parse; fix it first` }
  if (rec.state?.kind !== 'open') return { error: `${id} is not open` }
  const at = stateIndex(lines, span)
  const out = [...lines]
  out[at] = stateLine(date, `dismissed (${reason})`)
  return { text: out.join('\n') }
}

// texts: Map file → item text. For each line of the plan's ## Deferred
// records: taken sets the record's state to "taken by <stepId>"; left adds a
// "left by" line under the record's last field line. Every listed record must
// exist and be open; otherwise nothing changes. → { texts } (a new Map) or
// { error }.
export function applyPlanLines(texts, planText, stepId, date) {
  if (typeof stepId !== 'string' || !ITEM_ID.test(stepId)) return { error: `step id "${stepId}" is not an id` }
  if (typeof date !== 'string' || !DATE.test(date)) return { error: `date "${date}" must be YYYY-MM-DD` }
  const d = planDeferred(planText)
  if (!d.present) return { error: 'the plan has no ## Deferred records section' }
  if (d.problems.length > 0) return { error: `the plan's ## Deferred records: line ${d.problems[0].line}: ${d.problems[0].message}` }
  const out = new Map(texts)
  if (d.none || d.lines.length === 0) return { texts: out }

  const owner = new Map()
  for (const [file, text] of out) {
    const meta = parseItem(text, file).meta
    for (const r of parseDeferred(text, { spec: meta.spec }).records) if (!owner.has(r.id)) owner.set(r.id, { file, record: r })
  }
  for (const l of d.lines) {
    const o = owner.get(l.id)
    if (!o) return { error: `${l.id} (plan line ${l.line}) names no record` }
    if (o.record.state?.kind !== 'open') return { error: `${l.id} (plan line ${l.line}) is not open` }
  }
  for (const l of d.lines) {
    const { file } = owner.get(l.id)
    const lines = out.get(file).split('\n')
    const span = recordSpan(lines, l.id)
    if (!span) return { error: `${l.id}: record line not found in ${file}` }
    if (l.verdict === 'taken') {
      lines[stateIndex(lines, span)] = stateLine(date, `taken by ${stepId}`)
    } else {
      if (/[\r\n]/.test(l.reason)) return { error: `${l.id}: the reason must be one line` }
      lines.splice(span.last + 1, 0, leftByLine(date, stepId, l.reason))
    }
    out.set(file, lines.join('\n'))
  }
  return { texts: out }
}
