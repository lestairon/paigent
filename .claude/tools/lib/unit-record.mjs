import { blockSections, readSummary } from './ledger-blocks.mjs'

export { readSummary }

// Pure readers for one unit's record (spec 7.1, the unit-record source): the step's ledger
// (progress.md), its review files, the item's sections and the plan. No IO, never throws; a text
// argument that is not a string (null, undefined, a number, an object) reads as empty text.
// Missing data is null or an empty list, never a pass.
// Task ranges: a progress.md line matching
//   /^(?:[-*]\s+)?Task (\d+): complete \(commits ([0-9a-f]{7,40})\.\.([0-9a-f]{7,40})/ gives task n
//   { base, tip }; the last such line per task wins. A complete line with no range gives nothing.
// Fix ranges: "Fix wave <n> (<a>..<b>)" anywhere in a line (several per line read), in file order,
//   as { n, base, tip }.
// Carried minors: { text, task, line } in file order, line the 1-based line number:
//   new shape: each "- " line in a "## Carried minors (deferred)" block (up to the next "#" line);
//     a "- task-<n>: " prefix gives task n and is stripped from text, else task null and text is
//     the whole line after "- ";
//   old shape: the text after "Deferred minors:" on a line starting with it (one entry, task null,
//     not split on ";"), and the minor text of a line
//     "Task <n>: complete (…; <k> minor(s) deferred: <text>)" from after "deferred: " to the line's
//     last ")" (task n).
// Review (task-<n>-review.md or branch-review.md): the last "verdict: approved|changes_requested"
//   line gives verdict (else null); the last "full check:" line gives fullCheck: "EXIT=0" pass,
//   another "EXIT=<n>" fail, anything else or no line "not run"; the last
//   "pinned_values_unplanned:" line gives pinned: "none" for an empty value, "empty.", "none" or
//   "[]", else the value text; no line gives null. Findings are the "- " lines of the last
//   "## Findings" block as { severity, text, check }: a leading "critical:", "important:" or
//   "minor:" gives severity and is stripped from text; a "summary safe:" or "summary open:" line is
//   important and a "summary <key>:" line minor (text kept whole); anything else, including a bare
//   "summary:" line, has severity null. A trailing "— check: hard|soft" gives check and is stripped
//   from text; else check is null.
// Task summary: the last "## Summary" of task-<n>-review.md (reviewed true), else of
//   task-<n>-report.md (reviewed false; also when the review has no Summary block), else null;
//   lines is readSummary's object, file the file name.
// Item sections: "- YYYY-MM-DD — <text>" lines of "## Decisions" and "## Evidence" as
//   { date, text, line } (line 1-based; other lines skipped); "- " lines of "## Open questions" as
//   { text, sections }, sections every §N(.M)* token in order. A section runs to the next "#" line.
// Decisions for a unit: a task (kind "task", integer n) gets the lines naming "Task <n>" or "T<n>"
//   as a whole word; any other kind gets all.
// Why: a step's first sentence of the plan's "**Goal:**" line; a task's first sentence of its
//   "- Produces:" line (a parenthetical before the colon, "- Produces (…):", also reads); else
//   null. A sentence ends at ".", "!" or "?" followed by whitespace or the line's end.

const str = (t) => (typeof t === 'string' ? t : '')
const linesOf = (t) => str(t).split(/\r?\n/)
const safe = (fn, fallback) => {
  try {
    return fn()
  } catch {
    return fallback()
  }
}

const RANGE = /^(?:[-*]\s+)?Task (\d+): complete \(commits ([0-9a-f]{7,40})\.\.([0-9a-f]{7,40})/
const FIX = /Fix wave (\d+) \(([0-9a-f]{7,40})\.\.([0-9a-f]{7,40})\)/g
const CARRIED = '## Carried minors (deferred)'
const OLD_DEFERRED = /^Deferred minors:\s*(.*?)\s*$/
const TASK_MINOR = /^(?:[-*]\s+)?Task (\d+): complete \(.*?;\s*\d+ minors? deferred:\s*(.*)\)\s*$/

export function taskRanges(progressText) {
  return safe(() => {
    const out = new Map()
    for (const line of linesOf(progressText)) {
      const m = RANGE.exec(line)
      if (m) out.set(Number(m[1]), { base: m[2], tip: m[3] })
    }
    return out
  }, () => new Map())
}

export function fixRanges(progressText) {
  return safe(() => {
    const out = []
    for (const line of linesOf(progressText)) {
      for (const m of line.matchAll(FIX)) out.push({ n: Number(m[1]), base: m[2], tip: m[3] })
    }
    return out
  }, () => [])
}

export function carriedMinors(progressText) {
  return safe(() => {
    const out = []
    let inBlock = false
    linesOf(progressText).forEach((line, i) => {
      if (line.trimEnd() === CARRIED) {
        inBlock = true
        return
      }
      if (line.startsWith('#')) {
        inBlock = false
        return
      }
      if (inBlock) {
        const m = /^-\s+(.*?)\s*$/.exec(line)
        if (!m || m[1] === '') return
        const t = /^task-(\d+):\s*(.*)$/.exec(m[1])
        out.push(t ? { text: t[2], task: Number(t[1]), line: i + 1 } : { text: m[1], task: null, line: i + 1 })
        return
      }
      const d = OLD_DEFERRED.exec(line)
      if (d) {
        if (d[1] !== '') out.push({ text: d[1], task: null, line: i + 1 })
        return
      }
      const k = TASK_MINOR.exec(line)
      if (k && k[2].trim() !== '') out.push({ text: k[2].trim(), task: Number(k[1]), line: i + 1 })
    })
    return out
  }, () => [])
}

const VERDICT = /^(?:[-*]\s+)?verdict:\s*(approved|changes_requested)\b/
const FULL_CHECK = /^(?:[-*]\s+)?full check:\s*(.*)$/
const PINNED = /^(?:[-*]\s+)?pinned_values_unplanned:(.*)$/
const PINNED_NONE = ['', 'empty.', 'none', '[]']
const CHECK = /\s*—\s*check:\s*(hard|soft)\s*$/
const SEVERITY = /^(critical|important|minor):\s*/
const SUMMARY_KEY = /^summary (\S+):/

const emptyReview = () => ({ verdict: null, fullCheck: 'not run', pinned: null, findings: [] })

function finding(body) {
  let text = body
  let check = null
  const c = CHECK.exec(text)
  if (c) {
    check = c[1]
    text = text.slice(0, c.index)
  }
  let severity = null
  const s = SEVERITY.exec(text)
  if (s) {
    severity = s[1]
    text = text.slice(s[0].length)
  } else {
    const k = SUMMARY_KEY.exec(text)
    if (k) severity = k[1] === 'safe' || k[1] === 'open' ? 'important' : 'minor'
  }
  return { severity, text: text.trim(), check }
}

export function readReview(text) {
  return safe(() => {
    const out = emptyReview()
    let check = null
    for (const line of linesOf(text)) {
      const v = VERDICT.exec(line)
      if (v) out.verdict = v[1]
      const f = FULL_CHECK.exec(line)
      if (f) check = f[1].trim()
      const p = PINNED.exec(line)
      if (p) {
        const value = p[1].trim()
        out.pinned = PINNED_NONE.includes(value) ? 'none' : value
      }
    }
    if (check !== null) {
      const e = /^EXIT=(\d+)\b/.exec(check)
      if (e) out.fullCheck = e[1] === '0' ? 'pass' : 'fail'
    }
    const blocks = blockSections(str(text), 'Findings')
    if (blocks.length > 0) {
      for (const line of blocks[blocks.length - 1]) {
        const m = /^-\s+(.*?)\s*$/.exec(line)
        if (m && m[1] !== '') out.findings.push(finding(m[1]))
      }
    }
    return out
  }, emptyReview)
}

export function taskSummary(n, files) {
  return safe(() => {
    if (!Number.isInteger(n) || typeof files?.get !== 'function') return null
    for (const [file, reviewed] of [[`task-${n}-review.md`, true], [`task-${n}-report.md`, false]]) {
      const text = files.get(file)
      if (typeof text !== 'string') continue
      const lines = readSummary(text)
      if (lines !== null) return { lines, reviewed, file }
    }
    return null
  }, () => null)
}

const DATED = /^[-*]\s+(\d{4}-\d{2}-\d{2})\s+—\s+(.*?)\s*$/
const SECTION_TOKEN = /§\d+(?:\.\d+)*/g
const ITEM_BLOCKS = { '## Decisions': 'decisions', '## Evidence': 'evidence', '## Open questions': 'questions' }

const emptySections = () => ({ decisions: [], evidence: [], questions: [] })

export function itemSections(itemText) {
  return safe(() => {
    const out = emptySections()
    let cur = null
    linesOf(itemText).forEach((line, i) => {
      const heading = line.trimEnd()
      if (Object.hasOwn(ITEM_BLOCKS, heading)) {
        cur = ITEM_BLOCKS[heading]
        return
      }
      if (line.startsWith('#')) {
        cur = null
        return
      }
      if (cur === 'questions') {
        const m = /^-\s+(.*?)\s*$/.exec(line)
        if (m && m[1] !== '') out.questions.push({ text: m[1], sections: m[1].match(SECTION_TOKEN) ?? [] })
      } else if (cur !== null) {
        const m = DATED.exec(line)
        if (m) out[cur].push({ date: m[1], text: m[2], line: i + 1 })
      }
    })
    return out
  }, emptySections)
}

export function decisionsFor(decisions, unit) {
  return safe(() => {
    if (!Array.isArray(decisions)) return []
    const list = decisions.filter((d) => d !== null && typeof d === 'object' && typeof d.text === 'string')
    if (unit?.kind !== 'task') return list
    const n = unit.n
    if (!Number.isInteger(n) || n < 0) return []
    const names = new RegExp(`\\b(?:Task ${n}|T${n})\\b`)
    return list.filter((d) => names.test(d.text))
  }, () => [])
}

const GOAL = /^\*\*Goal:\*\*\s*(.*)$/m
const PRODUCES = /^\s*[-*]\s+Produces(?:\s*\([^)]*\))?:\s*(.*)$/m

function firstSentence(line) {
  const t = line.trim()
  if (t === '') return null
  const m = /^(.*?[.!?])(?=\s|$)/.exec(t)
  return m ? m[1] : t
}

export function whyOf(arg) {
  return safe(() => {
    const { kind, planText, taskSection } = arg ?? {}
    const pick = kind === 'step' ? GOAL.exec(str(planText)) : kind === 'task' ? PRODUCES.exec(str(taskSection)) : null
    return pick ? firstSentence(pick[1]) : null
  }, () => null)
}
