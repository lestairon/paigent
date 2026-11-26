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
// checkPlanTrace turns both into trace findings against a spec's rules.
// No IO, never throws.

import { outsideFences, planTasks } from './plan-rules.mjs'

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

const RULE_ID = /^R\d+$/

// The id of a rule object (or an id string); '' for anything else.
const idOf = (r) => (typeof r === 'string' ? r : r && typeof r.id === 'string' ? r.id : '')

// → [{ rule, message }] for a plan against its spec's rules (plan S29's ruling
// "What each trace check covers"): trace-missing (no `### Rule trace` or no
// `### Readings`; a missing Rule trace skips trace-task and trace-untraced),
// trace-task (a table form problem, a task with no row, a row with no id, a row
// whose task cell is not a task of the plan, two rows for one task),
// trace-unknown (a cited token that is not R<n>, an id the spec lacks, a
// retired id), trace-untraced (a live in-scope rule no row cites and no
// `no task` reading names; scopeNote appended), reading-id (a malformed
// Readings line, or one naming an id the spec lacks). rules: every rule of the
// spec; inScope: the live rules in scope (default: every live rule). [] when
// rules is empty. Never throws.
export function checkPlanTrace(planText, opts) {
  try {
    const { rules, inScope, scopeNote } = opts && typeof opts === 'object' ? opts : {}
    const all = Array.isArray(rules) ? rules.filter((r) => idOf(r) !== '') : []
    if (all.length === 0) return []
    const text = typeof planText === 'string' ? planText : ''
    const known = new Map(all.map((r) => [idOf(r), r]))
    const live = all.filter((r) => typeof r === 'string' || !r.retired)
    const scope = Array.isArray(inScope) ? inScope.map(idOf).filter((id) => id !== '') : live.map(idOf)
    const findings = []
    const trace = planTrace(text)
    const readings = planReadings(text)
    if (!trace.present) {
      findings.push({ rule: 'trace-missing', message: 'the plan has no `### Rule trace` section; its spec has rules' })
    }
    if (!readings.present) {
      findings.push({ rule: 'trace-missing', message: 'the plan has no `### Readings` section; its spec has rules' })
    }
    if (trace.present) {
      for (const p of trace.problems) findings.push({ rule: 'trace-task', message: `line ${p.line}: ${p.message}` })
      const tasks = new Set(planTasks(text).map((t) => t.n))
      const seen = new Set()
      for (const row of trace.rows) {
        if (row.task === null) {
          findings.push({ rule: 'trace-task', message: `line ${row.line}: Rule trace task cell "${row.cell}" is not a task number` })
        } else if (!tasks.has(row.task)) {
          findings.push({ rule: 'trace-task', message: `line ${row.line}: Rule trace row for Task ${row.task}, which the plan does not have` })
        } else if (seen.has(row.task)) {
          findings.push({ rule: 'trace-task', message: `line ${row.line}: a second Rule trace row for Task ${row.task}` })
        }
        if (row.task !== null) seen.add(row.task)
        if (row.ids.length === 0) {
          findings.push({ rule: 'trace-task', message: `line ${row.line}: Rule trace row "${row.cell}" cites no rule` })
        }
        for (const id of row.ids) {
          const r = known.get(id)
          if (!RULE_ID.test(id)) {
            findings.push({ rule: 'trace-unknown', message: `line ${row.line}: "${id}" is not a rule id; write ids out, no ranges` })
          } else if (!r) {
            findings.push({ rule: 'trace-unknown', message: `line ${row.line}: ${id} is not a rule of the spec` })
          } else if (typeof r !== 'string' && r.retired) {
            findings.push({ rule: 'trace-unknown', message: `line ${row.line}: ${id} is retired; cite a live rule` })
          }
        }
      }
      for (const n of [...tasks].sort((a, b) => a - b)) {
        if (!seen.has(n)) findings.push({ rule: 'trace-task', message: `Task ${n} has no Rule trace row` })
      }
      const cited = new Set(trace.rows.flatMap((row) => row.ids))
      const noTask = new Set(readings.lines.filter((l) => l.kind === 'no task').map((l) => l.id))
      for (const id of scope) {
        if (!cited.has(id) && !noTask.has(id)) {
          const note = typeof scopeNote === 'string' && scopeNote !== '' ? `; ${scopeNote}` : ''
          findings.push({ rule: 'trace-untraced', message: `${id} is cited by no Rule trace row and named by no \`no task\` reading${note}` })
        }
      }
    }
    for (const p of readings.problems) findings.push({ rule: 'reading-id', message: `line ${p.line}: ${p.message}` })
    for (const l of readings.lines) {
      if (!known.has(l.id)) findings.push({ rule: 'reading-id', message: `line ${l.line}: ${l.id} is not a rule of the spec` })
    }
    return findings
  } catch {
    return []
  }
}
