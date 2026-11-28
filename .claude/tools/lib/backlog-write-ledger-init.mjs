// Ledger creation for backlog-write: a new progress.md (title, Branch line,
// empty cost table) and the "## Pre-flight scan" rows. Forms: a ledger as
// .superpowers/sdd/2026-11-27-readable-pane/progress.md and .claude/skills/step/SKILL.md
// section 4 ("Ledger blocks": cost table and Task lines, then the Pre-flight
// scan, then ## Attempts, ## Summary, ## History, ## Measures). No IO, never
// throws: (fields) → { text } | { error }; (progress, fields) → { text } | { error }.
import { cell, filled, blockEnd, insertBlock, lastFilled, oneLine, split } from './backlog-write-ledger.mjs'

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/
const DATE = /^\d{4}-\d{2}-\d{2}$/
const SEPARATOR = /^\|[\s:|-]*$/
const PREFLIGHT_HEADING = /^## Pre-flight scan\b/
const PREFLIGHT_HEADER = /^\|\s*scope\s*\|\s*what was checked\s*\|\s*finding\s*\|\s*$/i
const PREFLIGHT_HEAD = ['| scope | what was checked | finding |', '|---|---|---|']

// fields: { plan, branch, worktree, created (ISO UTC), written (YYYY-MM-DD) }.
export function initLedger(fields = {}) {
  const { plan, branch, worktree, created, written } = fields ?? {}
  if (![plan, branch, worktree].every(filled) || [plan, branch, worktree].some((s) => s.includes('`'))) {
    return { error: 'plan, branch and worktree must be one non-empty line each, without backticks' }
  }
  if (typeof created !== 'string' || !ISO.test(created)) return { error: `created "${created}" must be an ISO UTC time, YYYY-MM-DDTHH:MM:SSZ` }
  if (typeof written !== 'string' || !DATE.test(written)) return { error: `written "${written}" must be YYYY-MM-DD` }
  return {
    text: [
      `# SDD ledger — plan: ${plan}`,
      '',
      `Branch \`${branch}\`, worktree \`${worktree}\` (created ${created}; plan written ${written}).`,
      '',
      '## Cost',
      '| step | agent | model | tokens | duration |',
      '|---|---|---|---|---|',
      '',
    ].join('\n'),
  }
}

const preflightRows = (text) => {
  const lines = split(text)
  const h = lines.findIndex((l) => PREFLIGHT_HEADER.test(l))
  if (h === -1) return 0
  let n = 0
  for (let i = h + 1; i < lines.length && lines[i].startsWith('|'); i++) if (!SEPARATOR.test(lines[i])) n++
  return n
}

// fields: { scope, what, finding }. The row goes under the last row of the
// pre-flight table; a missing table is added under its heading, a missing
// heading where the block order puts it (before ## Attempts).
export function addPreflight(progress, fields = {}) {
  const { scope, what, finding } = fields ?? {}
  if (![scope, what, finding].every(cell)) return { error: 'scope, what and finding must be one non-empty line each, without |' }
  const row = `| ${scope} | ${what} | ${finding} |`
  const lines = split(progress)
  const h = lines.findIndex((l) => PREFLIGHT_HEADER.test(l))
  let out
  if (h !== -1) {
    let last = h
    while (last + 1 < lines.length && lines[last + 1].startsWith('|')) last++
    out = [...lines]
    out.splice(last + 1, 0, row)
  } else {
    const at = lines.findIndex((l) => PREFLIGHT_HEADING.test(l))
    if (at !== -1) {
      out = [...lines]
      out.splice(lastFilled(lines, at + 1, blockEnd(lines, at)) + 1, 0, ...PREFLIGHT_HEAD, row)
    } else out = insertBlock(lines, 'Pre-flight scan', [...PREFLIGHT_HEAD, row])
  }
  const text = out.join('\n')
  if (preflightRows(text) !== preflightRows(progress) + 1) return { error: 'read-back: the pre-flight table did not gain one row' }
  return { text }
}
