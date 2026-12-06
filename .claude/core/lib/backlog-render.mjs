// Parsed backlog items → the generated index and the session-start digest. No IO.
import { byChainThenId, itemChains } from './backlog-order.mjs'

const MAX_SUMMARY_LINES = 8
const SHOWN_FINDINGS = 2

const valid = (items) => items.filter((it) => it.errors.length === 0)
const oneLine = (v) => String(v).replace(/\s+/g, ' ').trim()
const isWarning = (f) => f.level === 'warning'
const ordered = (items, kind) =>
  valid(items)
    .filter((it) => it.meta.kind === kind)
    .sort(byChainThenId(itemChains(items), (it) => it.meta.id))

const hasParent = (meta) => typeof meta.parent === 'string' && meta.parent !== ''
// A step that some valid step names as parent is an umbrella, whatever either
// one's status: the same definition backlog-rules.mjs uses, computed here.
const umbrellaIds = (items) =>
  new Set(valid(items).filter((it) => it.meta.kind === 'step' && hasParent(it.meta)).map((it) => it.meta.parent))
const roleOf = (meta, umbrellas) =>
  meta.kind === 'criterion' ? 'criterion' : umbrellas.has(meta.id) ? 'umbrella' : 'step'
// The step's id, after its parent when it has one: "S34 › S50".
const placed = (meta) => (hasParent(meta) ? `${oneLine(meta.parent)} › ${meta.id}` : meta.id)

export function renderIndex(items) {
  const umbrellas = umbrellaIds(items)
  const rows = [...ordered(items, 'step'), ...ordered(items, 'criterion')].map(
    ({ meta }) =>
      `| ${meta.id} | ${meta.kind} | ${hasParent(meta) ? meta.parent : ''} | ${roleOf(meta, umbrellas)} | ${meta.status} | ${meta.title} | ${meta.plan ?? ''} |`,
  )
  return ['| id | kind | parent | role | status | title | plan |', '|---|---|---|---|---|---|---|', ...rows].join('\n')
}

// Findings → the --check report. A finding is an error unless its level is
// 'warning'; errors print first as "- ✗ ", warnings as "- ! ". Only errors
// set exit 1; with none, the no-contradictions line closes the report.
export function reportLines(findings, itemCount) {
  const errors = findings.filter((f) => !isWarning(f))
  const warnings = findings.filter(isWarning)
  const lines = [
    ...errors.map((f) => `- ✗ ${f.id}: ${f.rule} — ${f.message}`),
    ...warnings.map((f) => `- ! ${f.id}: ${f.rule} — ${f.message}`),
  ]
  if (errors.length === 0) lines.push(`backlog: ${itemCount} items, no contradictions`)
  return { lines, exitCode: errors.length === 0 ? 0 : 1 }
}

const cut = (s) => (s.length <= 100 ? s : `${s.slice(0, 99)}…`)
// The step's last History line as a suffix; a failing or odd reader adds nothing.
function lastOf(historyOf, id) {
  let h
  try { h = historyOf(id) } catch { return '' }
  if (typeof h !== 'string' || oneLine(h) === '') return ''
  return ` · last: ${cut(oneLine(h))}`
}

export function renderSummary(items, findings, run, historyOf = () => null) {
  const steps = ordered(items, 'step')
  const criteria = ordered(items, 'criterion')
  const count = (list, status) => list.filter((it) => it.meta.status === status).length
  // An umbrella with a child still open is not where work happens: skip it.
  const busyParents = new Set(
    steps
      .filter((it) => it.meta.status !== 'closed' && typeof it.meta.parent === 'string' && it.meta.parent !== '')
      .map((it) => it.meta.parent),
  )
  const unclosed = steps.filter((it) => it.meta.status !== 'closed' && !busyParents.has(it.meta.id))
  const open = criteria.filter((it) => it.meta.status === 'open')

  const unreadable = items.length - valid(items).length
  const runLine = run ? [`run in progress: ${oneLine(run.name)} on ${oneLine(run.db)}, cap $${oneLine(run.max_usd)}, since ${oneLine(run.started)}${typeof run.worktree === 'string' && oneLine(run.worktree) !== '' ? `, worktree ${oneLine(run.worktree)}` : ''}`] : []
  const errors = findings.filter((f) => !isWarning(f))
  const warningCount = findings.length - errors.length
  // Warnings come last, so the 8-line cap drops them before any error line.
  const errorLines = [
    ...(errors.length > 0
      ? [
          `errors: ${errors.length} — run node .claude/tools/backlog-check.mjs --check`,
          ...errors.slice(0, SHOWN_FINDINGS).map((f) => `  ✗ ${f.id}: ${f.rule} — ${oneLine(f.message)}`),
        ]
      : []),
    ...(warningCount > 0 ? [`warnings: ${warningCount} — run node .claude/tools/backlog-check.mjs --check`] : []),
  ]
  // An unreadable item may be the current step: claim nothing about totals.
  if (unreadable > 0) {
    const head = `backlog: ${unreadable} item file${unreadable === 1 ? '' : 's'} unreadable — the counts and current step are unknown`
    return [head, ...runLine, ...errorLines].slice(0, MAX_SUMMARY_LINES)
  }

  const lines = [
    `backlog: ${steps.length} steps (${count(steps, 'closed')} closed) · ${criteria.length} criteria (${count(criteria, 'met')} met, ${count(criteria, 'failed')} failed)`,
  ]
  const [current, next] = unclosed
  lines.push(current ? `current: ${placed(current.meta)} ${current.meta.title} [${current.meta.status}]${lastOf(historyOf, current.meta.id)}` : 'current: none, every step is closed')
  if (next) lines.push(`next: ${placed(next.meta)} ${next.meta.title}${lastOf(historyOf, next.meta.id)}`)
  if (open.length > 0) lines.push(`open criteria: ${open.map((it) => it.meta.id).join(', ')}`)
  return [...lines, ...runLine, ...errorLines].slice(0, MAX_SUMMARY_LINES)
}
