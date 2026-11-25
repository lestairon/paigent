// Parsed backlog items → the generated index and the session-start digest. No IO.
import { byChainThenId, itemChains } from './backlog-order.mjs'

const MAX_SUMMARY_LINES = 8
const SHOWN_FINDINGS = 2

const valid = (items) => items.filter((it) => it.errors.length === 0)
const oneLine = (v) => String(v).replace(/\s+/g, ' ').trim()
const ordered = (items, kind) =>
  valid(items)
    .filter((it) => it.meta.kind === kind)
    .sort(byChainThenId(itemChains(items), (it) => it.meta.id))

export function renderIndex(items) {
  const rows = [...ordered(items, 'step'), ...ordered(items, 'criterion')].map(
    ({ meta }) => `| ${meta.id} | ${meta.kind} | ${meta.status} | ${meta.title} | ${meta.plan ?? ''} |`,
  )
  return ['| id | kind | status | title | plan |', '|---|---|---|---|---|', ...rows].join('\n')
}

export function renderSummary(items, findings, run) {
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
  const errorLines =
    findings.length > 0
      ? [
          `errors: ${findings.length} — run node .claude/tools/backlog-check.mjs --check`,
          ...findings.slice(0, SHOWN_FINDINGS).map((f) => `  ✗ ${f.id}: ${f.rule} — ${oneLine(f.message)}`),
        ]
      : []
  // An unreadable item may be the current step: claim nothing about totals.
  if (unreadable > 0) {
    const head = `backlog: ${unreadable} item file${unreadable === 1 ? '' : 's'} unreadable — the counts and current step are unknown`
    return [head, ...runLine, ...errorLines].slice(0, MAX_SUMMARY_LINES)
  }

  const lines = [
    `backlog: ${steps.length} steps (${count(steps, 'closed')} closed) · ${criteria.length} criteria (${count(criteria, 'met')} met, ${count(criteria, 'failed')} failed)`,
  ]
  const [current, next] = unclosed
  lines.push(current ? `current: ${current.meta.id} ${current.meta.title} [${current.meta.status}]` : 'current: none, every step is closed')
  if (next) lines.push(`next: ${next.meta.id} ${next.meta.title}`)
  if (open.length > 0) lines.push(`open criteria: ${open.map((it) => it.meta.id).join(', ')}`)
  return [...lines, ...runLine, ...errorLines].slice(0, MAX_SUMMARY_LINES)
}
