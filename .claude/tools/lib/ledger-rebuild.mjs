// Rebuilds the derived parts of a step's progress.md in place: the Task lines (the "Task <n>: ..."
// lines of the Cost block) and the Attempts table. Every other line stays as it is, in order.
// rebuildProgress(progress, { taskLines, rows }) → { text } | { error }; rebuildLedger({ planText,
// reviews, preps, progress }) derives the lines first (lib/ledger-derive.mjs) and refuses on any
// problem. No IO, never throws. Lines are split and joined on \n only.
import { deriveLedger } from './ledger-derive.mjs'
import { ATTEMPTS_HEADER, COST_HEADER, readAttempts, readSuperseded } from './ledger-blocks.mjs'
import { blockEnd, headingAt, insertBlock, lastFilled, split } from './backlog-write-ledger.mjs'

// Copies of backlog-write-ledger.mjs's ATTEMPTS_HEAD and TASK (not exported there); the tests check
// the result against readAttempts and readSuperseded.
const ATTEMPTS_HEAD = ['| task | try | kind | fault | prep | why |', '|---|---|---|---|---|---|']
const TASK = /^(?:[-*]\s+)?Task \d+: /

const strings = (a) => Array.isArray(a) && a.every((x) => typeof x === 'string' && !/[\r\n]/.test(x))

// Removes the Task lines of the Cost block and puts taskLines where the first one was; else after the
// cost table's last "|" line. → { lines } | { error }
function placeTaskLines(lines, taskLines) {
  const h = headingAt(lines, 'Cost')
  const header = lines.findIndex((l) => COST_HEADER.test(l))
  const start = h !== -1 ? h : header
  const out = []
  let placed = false
  if (start !== -1) {
    const end = blockEnd(lines, start)
    for (let i = 0; i < lines.length; i++) {
      if (i > start && i < end && TASK.test(lines[i])) {
        if (!placed) out.push(...taskLines)
        placed = true
        continue
      }
      out.push(lines[i])
    }
  } else out.push(...lines)
  if (placed || taskLines.length === 0) return { lines: out }
  if (header === -1) return { error: 'no cost table to place the Task lines after' }
  // No old Task line: the cost table's last "|" line, a blank line, the lines, a blank line if needed.
  const at = out.findIndex((l) => COST_HEADER.test(l))
  let last = at
  while (last + 1 < out.length && out[last + 1].startsWith('|')) last++
  const next = out[last + 1]
  out.splice(last + 1, 0, '', ...taskLines, ...(next === undefined || next.trim() === '' ? [] : ['']))
  return { lines: out }
}

// Replaces the Attempts table by the header and rows, adding the table or the block when missing.
function placeAttempts(lines, rows) {
  const table = [...ATTEMPTS_HEAD, ...rows]
  const h = lines.findIndex((l) => ATTEMPTS_HEADER.test(l))
  const out = [...lines]
  if (h !== -1) {
    let end = h + 1
    while (end < lines.length && lines[end].startsWith('|')) end++
    out.splice(h, end - h, ...table)
    return out
  }
  const at = headingAt(lines, 'Attempts')
  if (at !== -1) {
    out.splice(lastFilled(lines, at + 1, blockEnd(lines, at)) + 1, 0, ...table)
    return out
  }
  return rows.length === 0 ? out : insertBlock(lines, 'Attempts', table)
}

export function rebuildProgress(progress, derived) {
  try {
    if (typeof progress !== 'string') return { error: 'no progress.md text' }
    const { taskLines, rows } = derived ?? {}
    if (!strings(taskLines) || !strings(rows)) return { error: 'taskLines and rows must be lists of one-line strings' }
    const placed = placeTaskLines(split(progress), taskLines)
    if (placed.error) return { error: placed.error }
    const text = placeAttempts(placed.lines, rows).join('\n')
    const a = readAttempts(text)
    if (a.rows.length !== rows.length || a.unreadable !== 0) {
      return { error: `read-back: readAttempts reads ${a.rows.length} rows and ${a.unreadable} unreadable, expected ${rows.length} and 0` }
    }
    const textLines = new Set(split(text))
    const lost = taskLines.find((l) => !textLines.has(l))
    if (lost !== undefined) return { error: `read-back: the Task line is not in the text: ${lost}` }
    const sup = readSuperseded(text)
    for (const l of taskLines) {
      const m = /^Task (\d+): superseded by /.exec(l)
      if (m && !sup.has(Number(m[1]))) return { error: `read-back: readSuperseded does not read: ${l}` }
    }
    return { text }
  } catch (e) {
    return { error: `rebuild failed: ${e instanceof Error ? e.message : String(e)}` }
  }
}

export function rebuildLedger(input) {
  try {
    const { planText, reviews, preps, progress } = input ?? {}
    if (typeof planText !== 'string' || planText.trim() === '') return { error: 'no plan text' }
    if (typeof progress !== 'string') return { error: 'no progress.md text' }
    if (!(reviews instanceof Map) || !(preps instanceof Set)) return { error: 'reviews must be a Map and preps a Set' }
    const d = deriveLedger({ planText, reviews, preps, progress })
    if (d.problems.length > 0) {
      const [p, ...more] = d.problems
      return { error: `${p.file}: ${p.message}${more.length > 0 ? ` (and ${more.length} more)` : ''}` }
    }
    return rebuildProgress(progress, d)
  } catch (e) {
    return { error: `rebuild failed: ${e instanceof Error ? e.message : String(e)}` }
  }
}
