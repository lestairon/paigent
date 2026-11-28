// Ledger (progress.md) edits for backlog-write: cost rows, Task lines,
// Attempts rows, History lines, the Measures block and its owner line. Forms:
// .claude/skills/step/SKILL.md (section 4 item 4, **Attempts.**, **History.**,
// **Measures.**). Each edit places its line under the last line of its own
// block, creates a missing ## Attempts or ## History heading where the block
// order puts it, then reads the result back with the ledger readers and fails
// when the new line does not read. No IO, never throws: (progress, fields) →
// { text } | { error }. Lines are split and joined on \n only.
import { ATTEMPTS_HEADER, COST_HEADER, blockSections, readAttempts, readHistory, readSuperseded } from './ledger-blocks.mjs'

// The ledger's block order (S35's progress.md); the task lines sit in the
// Cost block, after the table.
const ORDER = ['Cost', 'Pre-flight scan', 'Attempts', 'Summary', 'History', 'Measures', 'Carried minors (deferred)']
const TASK = /^(?:[-*]\s+)?Task \d+: /
const RANGE = /^(?:[-*]\s+)?Task (\d+): complete \(commits ([0-9a-f]{7,40})\.\.([0-9a-f]{7,40})/
const HEX_RANGE = /^[0-9a-f]{7,40}\.\.[0-9a-f]{7,40}$/
const SEPARATOR = /^\|[\s:|-]*$/
const DATE = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^\d{2}:\d{2}$/
const ATTEMPTS_HEAD = ['| task | try | kind | fault | prep | why |', '|---|---|---|---|---|---|']

export const oneLine = (s) => typeof s === 'string' && !/[\r\n]/.test(s)
export const filled = (s) => oneLine(s) && s.trim() !== ''
export const cell = (s) => filled(s) && !s.includes('|')
const num = (s) => /^\d+$/.test(String(s ?? ''))

export const split = (text) => String(text ?? '').split('\n')
export const heading = (line, name) => line.startsWith('## ') && line.trimEnd() === `## ${name}`
export const headingAt = (lines, name) => lines.findIndex((l) => heading(l, name))

// The end (exclusive) of the block whose heading is at h: the next "#" line.
export function blockEnd(lines, h) {
  let end = h + 1
  while (end < lines.length && !lines[end].startsWith('#')) end++
  return end
}

export function lastFilled(lines, from, to) {
  let at = from - 1
  for (let i = from; i < to; i++) if (lines[i].trim() !== '') at = i
  return at
}

// Inserts a new block (its heading and lines) where ORDER puts it: before the
// first heading of a later block, else at the end; one blank line on each side.
export function insertBlock(lines, name, body) {
  const later = ORDER.slice(ORDER.indexOf(name) + 1)
  const h = lines.findIndex((l) => later.some((n) => heading(l, n)))
  const out = [...lines]
  const block = [`## ${name}`, ...body]
  if (h === -1) {
    const at = lastFilled(out, 0, out.length) + 1
    out.splice(at, out.length - at, ...(at === 0 ? [] : ['']), ...block, '')
    return out
  }
  const at = lastFilled(out, 0, h) + 1
  out.splice(at, h - at, ...(at === 0 ? [] : ['']), ...block, '')
  return out
}

// The index of the cost table's header and of its last line (a row, or the
// separator when it has none), or null.
function costTable(lines) {
  const h = lines.findIndex((l) => COST_HEADER.test(l))
  if (h === -1) return null
  let last = h
  while (last + 1 < lines.length && lines[last + 1].startsWith('|')) last++
  return { header: h, last }
}

const costRows = (text) => {
  const lines = split(text)
  const t = costTable(lines)
  if (!t) return 0
  return lines.slice(t.header + 1, t.last + 1).filter((l) => !SEPARATOR.test(l)).length
}

const done = (before, text, ok, what) => (ok(before, text) ? { text } : { error: `read-back: ${what}` })

export function addCost(progress, fields = {}) {
  const { step, agent, model, tokens, seconds } = fields ?? {}
  if (![step, agent, model].every(cell)) return { error: 'step, agent and model must be one line each, without |' }
  if (!num(tokens) || !num(seconds)) return { error: 'tokens and seconds must be whole numbers' }
  const lines = split(progress)
  const t = costTable(lines)
  if (!t) return { error: 'no cost table (| step | agent | model | tokens | duration |)' }
  const out = [...lines]
  out.splice(t.last + 1, 0, `| ${step} | ${agent} | ${model} | ${tokens} | ${seconds} s |`)
  const text = out.join('\n')
  return done(progress, text, (a, b) => costRows(b) === costRows(a) + 1, 'the cost table did not gain one row')
}

// A Task line under the last Task line, else after the cost table and one
// blank line.
function placeTaskLine(progress, line) {
  const lines = split(progress)
  let last = -1
  for (let i = 0; i < lines.length; i++) if (TASK.test(lines[i])) last = i
  const out = [...lines]
  if (last !== -1) {
    out.splice(last + 1, 0, line)
    return { text: out.join('\n') }
  }
  const t = costTable(lines)
  if (!t) return { error: 'no Task line and no cost table to place one after' }
  const next = lines[t.last + 1]
  out.splice(t.last + 1, 0, '', line, ...(next === undefined || next.trim() === '' ? [] : ['']))
  return { text: out.join('\n') }
}

export function addTaskLine(progress, fields = {}) {
  const { n, range, review } = fields ?? {}
  if (!/^[1-9]\d*$/.test(String(n ?? ''))) return { error: `task number "${n}" must be a positive number` }
  if (typeof range !== 'string' || !HEX_RANGE.test(range)) return { error: `range "${range}" must be <a>..<b>, hex commit ids of 7 to 40 characters` }
  const file = review === undefined || review === null ? `task-${n}-review.md` : review
  if (!cell(file) || /[()]/.test(file)) return { error: 'review must be one file name' }
  const line = `Task ${n}: complete (commits ${range}, review approved: ${file})`
  const r = placeTaskLine(progress, line)
  if (r.error) return r
  return done(progress, r.text, (_, b) => split(b).some((l) => l === line && RANGE.test(l) && RANGE.exec(l)[1] === String(n)), 'the Task line does not read as a commit range')
}

export function addSuperseded(progress, fields = {}) {
  const { n, by } = fields ?? {}
  if (!/^[1-9]\d*$/.test(String(n ?? ''))) return { error: `task number "${n}" must be a positive number` }
  const ids = (Array.isArray(by) ? by : String(by ?? '').split(',')).map((x) => String(x).trim())
  if (ids.length === 0 || !ids.every((x) => /^[1-9]\d*$/.test(x))) return { error: 'by must be task numbers, comma-separated' }
  const r = placeTaskLine(progress, `Task ${n}: superseded by ${ids.join(', ')}`)
  if (r.error) return r
  return done(progress, r.text, (_, b) => (readSuperseded(b).get(Number(n)) ?? []).join(',') === ids.join(','), 'readSuperseded does not read the entry')
}

export function addAttempt(progress, fields = {}) {
  const { fault = '—', prep = '', why, review } = fields ?? {}
  const task = typeof fields?.task === 'string' ? fields.task.replace(/^T(?=\d)/, '') : fields?.task
  const tryN = fields?.try
  const kind = fields?.kind
  if (!/^[1-9]\d*$/.test(String(task ?? ''))) return { error: `task "${task}" must be a positive number` }
  if (!/^[1-9]\d*$/.test(String(tryN ?? ''))) return { error: `try "${tryN}" must be a positive number` }
  if (!cell(kind) || !cell(fault) || !oneLine(prep) || prep.includes('|')) return { error: 'kind, fault and prep must be one line each, without |' }
  if (!filled(why) || !cell(review)) return { error: 'why and review must be one non-empty line each' }
  const row = `| T${task} | ${tryN} | ${kind} | ${fault} | ${prep} | ${why} (${review}) |`
  const lines = split(progress)
  const h = lines.findIndex((l) => ATTEMPTS_HEADER.test(l))
  let out
  if (h !== -1) {
    let last = h
    while (last + 1 < lines.length && lines[last + 1].startsWith('|')) last++
    out = [...lines]
    out.splice(last + 1, 0, row)
  } else {
    const at = headingAt(lines, 'Attempts')
    if (at !== -1) {
      out = [...lines]
      out.splice(lastFilled(lines, at + 1, blockEnd(lines, at)) + 1, 0, ...ATTEMPTS_HEAD, row)
    } else out = insertBlock(lines, 'Attempts', [...ATTEMPTS_HEAD, row])
  }
  const text = out.join('\n')
  return done(progress, text, (a, b) => {
    const x = readAttempts(a)
    const y = readAttempts(b)
    return y.rows.length === x.rows.length + 1 && y.unreadable <= x.unreadable
  }, 'readAttempts did not gain one readable row')
}

export function addHistory(progress, fields = {}) {
  const { date, time, unit, event, why, source } = fields ?? {}
  if (typeof date !== 'string' || !DATE.test(date)) return { error: `date "${date}" must be YYYY-MM-DD` }
  if (time !== undefined && time !== null && (typeof time !== 'string' || !TIME.test(time))) return { error: `time "${time}" must be HH:MM` }
  if (![unit, event, why, source].every(filled)) return { error: 'unit, event, why and source must be one non-empty line each' }
  const line = `- ${date}${time ? ` ${time}` : ''} ${unit} ${event}: ${why} (${source})`
  const lines = split(progress)
  const h = headingAt(lines, 'History')
  let out
  if (h !== -1) {
    out = [...lines]
    out.splice(lastFilled(lines, h + 1, blockEnd(lines, h)) + 1, 0, line)
  } else out = insertBlock(lines, 'History', [line])
  const text = out.join('\n')
  return done(progress, text, (a, b) => {
    const x = readHistory(a)
    const y = readHistory(b)
    return y.lines.length === x.lines.length + 1 && y.unreadable <= x.unreadable
  }, 'readHistory did not gain one readable line')
}

// fields: { text: step-measures output (its "## Measures" line optional), sha }.
export function addMeasures(progress, fields = {}) {
  const { sha } = fields ?? {}
  if (typeof fields?.text !== 'string' || fields.text.trim() === '') return { error: 'the measures text is empty' }
  if (typeof sha !== 'string' || !/^[0-9a-f]{7,40}$/.test(sha)) return { error: `sha "${sha}" must be a hex commit id of 7 to 40 characters` }
  const lines = split(progress)
  if (headingAt(lines, 'Measures') !== -1) return { error: 'the ledger already has a ## Measures block' }
  const body = fields.text.replace(/\r\n/g, '\n').trimEnd().split('\n')
  if (heading(body[0], 'Measures')) body.shift()
  if (body.some((l) => l.startsWith('#'))) return { error: 'the measures text holds a heading other than ## Measures' }
  while (body.length > 0 && body[0].trim() === '') body.shift()
  const out = insertBlock(lines, 'Measures', [...body, `- text in force: ${sha}`, '- owner: not asked'])
  const text = out.join('\n')
  return done(progress, text, (_, b) => {
    const blocks = blockSections(b, 'Measures')
    return blocks.length === 1 && blocks[0].includes(`- text in force: ${sha}`) && blocks[0].includes('- owner: not asked')
  }, 'the ## Measures block does not read back')
}

// fields: { owner: 'yes' | 'no' }.
export function setOwner(progress, fields = {}) {
  const owner = fields?.owner
  if (owner !== 'yes' && owner !== 'no') return { error: `owner "${owner}" must be yes or no` }
  const lines = split(progress)
  const h = headingAt(lines, 'Measures')
  if (h === -1) return { error: 'no ## Measures block' }
  const end = blockEnd(lines, h)
  let at = -1
  for (let i = h + 1; i < end; i++) if (/^- owner: /.test(lines[i])) at = i
  if (at === -1) return { error: 'no - owner: line in ## Measures' }
  const out = [...lines]
  out[at] = `- owner: ${owner}`
  const text = out.join('\n')
  return done(progress, text, (_, b) => blockSections(b, 'Measures')[0].includes(`- owner: ${owner}`), 'the owner line does not read back')
}
