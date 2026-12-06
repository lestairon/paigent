// Plan text → findings. No IO, never throws.
// Rules: docs/superpowers/plans/2026-11-11-pipeline-commands.md, Task 3.
// A finding is { rule, message }. Lines inside fenced code blocks are not
// structure: a heading-like line in an example must not count as a heading.
// apart-reason (S51): Task n and Task n+1, neither superseded, name the same
// test file in their **Files:** blocks, and Task n+1 has no **Apart:** <reason>
// line.

import { backtickPaths } from './backlog-parse.mjs'

const OWNER_ENTRY = /^(?:[-*]|\d+\.)\s+(.*)$/
const DATED_OR_OPEN = /^(?:\d{4}-\d{2}-\d{2}\b|OPEN\b)/
const FENCE = /^ {0,3}(`{3,}|~{3,})/

// → [{ text, line }] for the lines outside fenced blocks. A fence closes on a
// run of the same character at least as long as the one that opened it.
export function outsideFences(text) {
  const out = []
  let open = null
  String(text)
    .split(/\r?\n/)
    .forEach((raw, i) => {
      const m = FENCE.exec(raw)
      if (open) {
        if (m && m[1][0] === open[0] && m[1].length >= open.length && raw.trim() === m[1]) open = null
      } else if (m) {
        open = m[1]
      } else {
        out.push({ text: raw, line: i + 1 })
      }
    })
  return out
}

const isSectionBoundary = (t) => /^#{1,3}\s/.test(t)

// A test file: a directory segment is tests or fixtures, or the file name
// contains .test. (the S51 study's definition).
export function isTestPath(path) {
  if (typeof path !== 'string' || path === '') return false
  const parts = path.split('/')
  const name = parts.pop()
  return parts.some((p) => p === 'tests' || p === 'fixtures') || name.includes('.test.')
}

// The paths in the code spans of a task's **Files:** block: from the
// **Files:** line to the next line starting **.
function filesPaths(body) {
  const paths = []
  const start = body.findIndex((l) => /^\*\*Files:\*\*/.test(l))
  if (start === -1) return paths
  for (let i = start; i < body.length; i++) {
    if (i > start && body[i].startsWith('**')) break
    for (const p of backtickPaths(body[i])) if (!paths.includes(p)) paths.push(p)
  }
  return paths
}

function checkApart(tasks, findings) {
  const superseded = (t) => t.body.some((l) => l.startsWith('**Superseded by:**'))
  for (let i = 1; i < tasks.length; i++) {
    const a = tasks[i - 1]
    const b = tasks[i]
    if (b.n !== a.n + 1 || superseded(a) || superseded(b)) continue
    if (b.body.some((l) => /^\*\*Apart:\*\*\s*\S/.test(l))) continue
    const bPaths = filesPaths(b.body)
    const shared = filesPaths(a.body).find((p) => isTestPath(p) && bPaths.includes(p))
    if (shared) {
      findings.push({ rule: 'apart-reason', message: `Task ${b.n} names the same test file as Task ${a.n} (${shared}) and gives no **Apart:** reason` })
    }
  }
}

// → [{ n, title, line, end }] for the `### Task N:` headings outside fences.
// line is the heading's 1-based line; end is the 1-based line of the next level
// 1-3 heading outside fences, or the line count + 1, so task n's section is
// lines line .. end - 1.
export function planTasks(text) {
  const tasks = []
  let current = null
  for (const { text: t, line } of outsideFences(text)) {
    if (!isSectionBoundary(t)) continue
    const m = /^### Task (\d+):\s*(.*?)\s*$/.exec(t)
    if (current) current.end = line
    current = m ? { n: Number(m[1]), title: m[2], line, end: 0 } : null
    if (current) tasks.push(current)
  }
  if (current) current.end = String(text).split(/\r?\n/).length + 1
  return tasks
}

// The id named by a `**Backlog item:**` line: first word after the label,
// backticks stripped. '' when the line names none.
function backlogId(rest) {
  const m = /^[\s`]*([A-Za-z0-9][A-Za-z0-9_.-]*)/.exec(rest)
  return m ? m[1] : ''
}

function checkTask(task, findings) {
  const label = `Task ${task.n}`
  if (!task.body.some((l) => /^\*\*Files:\*\*/.test(l))) {
    findings.push({ rule: 'task-files', message: `${label} has no **Files:** block` })
  }
  if (!task.body.some((l) => /^\s*- \[[ xX]\] .*Commit/.test(l))) {
    findings.push({ rule: 'task-commit', message: `${label} has no "- [ ]" step whose text contains Commit` })
  }
}

// opts.backlogItemExists(id) → boolean
export function checkPlan(text, opts = {}) {
  const itemExists = opts.backlogItemExists ?? (() => true)
  const lines = outsideFences(text)
  const findings = []

  const firstSection = lines.findIndex((l) => /^##\s/.test(l.text))
  const header = firstSection === -1 ? lines : lines.slice(0, firstSection)
  const headerLine = (label) => header.find((l) => l.text.startsWith(`**${label}:**`))

  for (const label of ['Goal', 'Spec']) {
    if (!headerLine(label)) {
      findings.push({ rule: `header-${label.toLowerCase()}`, message: `missing the **${label}:** header line` })
    }
  }

  const backlog = headerLine('Backlog item')
  if (!backlog) {
    findings.push({ rule: 'header-backlog-item', message: 'missing the **Backlog item:** header line' })
  } else {
    const id = backlogId(backlog.text.slice('**Backlog item:**'.length))
    if (id === '') {
      findings.push({ rule: 'header-backlog-item', message: '**Backlog item:** names no id' })
    } else if (!itemExists(id)) {
      findings.push({ rule: 'backlog-item-unknown', message: `**Backlog item:** ${id} has no item in .claude/backlog/items/` })
    }
  }

  const has = (heading) => lines.some((l) => l.text.trimEnd() === heading)
  if (!has('## Global Constraints')) findings.push({ rule: 'section-global-constraints', message: 'missing the ## Global Constraints section' })
  if (!has('## Review Focus')) findings.push({ rule: 'section-review-focus', message: 'missing the ## Review Focus section' })
  if (!has('### Context')) findings.push({ rule: 'section-context', message: 'missing the ### Context section (the excerpts the planner forwards)' })

  // Tasks: a body runs to the next level 1-3 heading.
  const tasks = []
  let current = null
  for (const { text: t } of lines) {
    const m = /^### Task (\d+):/.exec(t)
    if (m) {
      current = { n: Number(m[1]), body: [] }
      tasks.push(current)
    } else if (isSectionBoundary(t)) {
      current = null
    } else if (current) {
      current.body.push(t)
    }
  }
  if (tasks.length === 0) {
    findings.push({ rule: 'tasks', message: 'no "### Task N:" heading' })
  }
  tasks.forEach((task, i) => {
    if (task.n !== i + 1) {
      findings.push({ rule: 'task-numbering', message: `tasks must be numbered from 1 without gaps: expected Task ${i + 1}, found Task ${task.n}` })
    }
    checkTask(task, findings)
  })
  checkApart(tasks, findings)

  // Owner decisions: optional; every entry starts with a date or OPEN.
  let inDecisions = false
  for (const { text: t } of lines) {
    if (/^##\s/.test(t)) inDecisions = t.trimEnd() === '## Owner decisions'
    else if (inDecisions) {
      const m = OWNER_ENTRY.exec(t)
      if (m && !DATED_OR_OPEN.test(m[1])) {
        findings.push({ rule: 'owner-decisions', message: `## Owner decisions entry must start with a date (YYYY-MM-DD) or OPEN: ${t.trim()}` })
      }
    }
  }

  return findings
}
