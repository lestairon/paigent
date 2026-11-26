// A plan's `### Rule trace` and `### Readings` sections, read into rows and
// readings lines (spec §6; plan S29's ruling "The trace and readings forms").
//
// Forms (lines outside fences only, via outsideFences):
// - A section opens on a line whose trimEnd() is `### Rule trace` or
//   `### Readings` and runs to the next level 1 to 3 heading or the end.
// - Rule trace: the first `|` row is the header `| Task | Rules |` (cells
//   trimmed, case-sensitive), the next `|` row a separator (cells of `-` and
//   `:` only); otherwise one problem. Each later `|` row is
//   `| <n> | <ids> |` or `| Task <n> | <ids> |`: task is the integer, or null
//   with the raw cell kept; ids are the rules cell split on commas, trimmed,
//   empty tokens dropped, kept as written (ranges included). Lines not starting
//   `|` are prose.
// - Readings: a `- ` line is `- R<n> reading: <text>`, `- R<n> ruling: <text>`,
//   `- R<n> no task: <text>`, or `- none` alone; any other `- ` line, or
//   `- none` beside other lines, is a problem. Other lines are prose.
// No IO, never throws.

import { outsideFences } from './plan-rules.mjs'

const BOUNDARY = /^#{1,3}\s/
const SEPARATOR_CELL = /^[-:]+$/
const TASK_CELL = /^(?:Task )?(\d+)$/
const READING = /^- R(\d+) (reading|ruling|no task): (.*?)\s*$/

// → { line, body } for the section under `heading` (line: the heading's
// 1-based line; body: its { text, line } lines), or null.
function section(text, heading) {
  const lines = outsideFences(text)
  const start = lines.findIndex((l) => l.text.trimEnd() === heading)
  if (start < 0) return null
  const body = []
  for (const l of lines.slice(start + 1)) {
    if (BOUNDARY.test(l.text)) break
    body.push(l)
  }
  return { line: lines[start].line, body }
}

// '| a | b |' → ['a', 'b']: one leading and one trailing pipe dropped.
function cells(row) {
  let s = row.trim()
  if (s.startsWith('|')) s = s.slice(1)
  if (s.endsWith('|')) s = s.slice(0, -1)
  return s.split('|').map((c) => c.trim())
}

const isHeader = (c) => c.length === 2 && c[0] === 'Task' && c[1] === 'Rules'
const isSeparator = (c) => c.length > 0 && c.every((x) => SEPARATOR_CELL.test(x))

export function planTrace(planText) {
  const out = { present: false, rows: [], problems: [] }
  try {
    if (typeof planText !== 'string') return out
    const sec = section(planText, '### Rule trace')
    if (!sec) return out
    const { body } = sec
    out.present = true
    const table = body.filter((l) => l.text.startsWith('|'))
    if (table.length === 0) {
      out.problems.push({ line: sec.line, message: 'Rule trace has no table; it starts with the header row `| Task | Rules |`' })
      return out
    }
    const header = cells(table[0].text)
    const sep = table[1] ? cells(table[1].text) : null
    if (!isHeader(header)) {
      out.problems.push({ line: table[0].line, message: 'Rule trace header row is not `| Task | Rules |`' })
    } else if (!sep || !isSeparator(sep)) {
      out.problems.push({ line: table[1] ? table[1].line : table[0].line, message: 'Rule trace header `| Task | Rules |` is not followed by a separator row' })
    }
    const rows = table.slice(1).filter((l, i) => !(i === 0 && isSeparator(cells(l.text))))
    for (const { text, line } of rows) {
      const c = cells(text)
      const cell = c[0] ?? ''
      const m = TASK_CELL.exec(cell)
      const ids = (c[1] ?? '').split(',').map((s) => s.trim()).filter((s) => s !== '')
      out.rows.push({ task: m ? Number(m[1]) : null, cell, ids, line })
    }
    return out
  } catch {
    return { present: false, rows: [], problems: [] }
  }
}

export function planReadings(planText) {
  const out = { present: false, lines: [], none: false, problems: [] }
  try {
    if (typeof planText !== 'string') return out
    const sec = section(planText, '### Readings')
    if (!sec) return out
    const { body } = sec
    out.present = true
    const items = body.filter((l) => l.text.startsWith('- '))
    const nones = []
    for (const { text, line } of items) {
      if (text.trimEnd() === '- none') {
        nones.push(line)
        continue
      }
      const m = READING.exec(text)
      if (m && m[3] !== '') {
        out.lines.push({ id: `R${m[1]}`, kind: m[2], text: m[3], line })
      } else {
        out.problems.push({ line, message: `Readings line is not \`- R<n> reading|ruling|no task: <text>\` or \`- none\`: ${text.trim()}` })
      }
    }
    if (nones.length > 0 && items.length === 1) out.none = true
    else for (const line of nones) out.problems.push({ line, message: '`- none` stands alone in Readings; drop it or the other lines' })
    out.problems.sort((a, b) => a.line - b.line)
    return out
  } catch {
    return { present: false, lines: [], none: false, problems: [] }
  }
}
