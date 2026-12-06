import { readSummary } from '../../core/lib/ledger-blocks.mjs'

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
//   line, in any case ("Verdict:" too), gives verdict, lowercased (else null). fullCheck is one of
//   pass, fail, not run, not recorded (S44 Task 2, S31-D19):
//   - strict: when any line matches /^(?:[-*]\s+)?full check:/ (lowercase), the last such line
//     decides: "EXIT=0" pass, another "EXIT=<n>" fail, a value starting "not run" (any case)
//     not run, anything else not recorded;
//   - loose, only with no strict line: a mention is a line matching
//     /^\s*(?:[-*]\s+|#{1,6}\s+)?(?:\*\*)?full[ _]check\b/i, and the last mention decides. A
//     heading mention's scope is its line and the lines after it up to the next heading of any
//     level; any other mention's scope is its own line. Its exit codes are the matches of
//     /\bexit(?:\s+code)?\s*[=:]?\s*(\d+)\b/gi in the scope ("exit 0", "EXIT=0", "exit code 0";
//     not "exitCode 1"): any non-zero fail, all 0 pass; none: not run when the scope matches
//     /\bnot run\b/i (S48 Task 2, S44-D14), else not recorded;
//   - no strict line and no mention: not recorded; no review text (not a string, or blank): not run.
//   The last "pinned_values_unplanned:" line gives pinned: its value has a
//   trailing "— check: x" removed; an empty value is "none" when the next non-blank line is
//   neither a bullet nor indented (or there is none), and null when a bulleted or indented list
//   follows; otherwise a leading "- " is dropped and the value is cut at the first sentence end
//   ("." then whitespace or the end) or " — "; if its first word, trailing ".,;:" removed, is
//   "none", "empty" or "[]", pinned is "none", else the cut value (the listed values; the
//   explanation is dropped); no line gives null.
//   Findings come from the last "## Findings" block (up to the next "#" or "##" heading; "###"
//   lines stay inside it) as { severity, text, check }. A line, after a trailing
//   "— check: hard|soft" is removed, is one of:
//   - a none statement: "none", "none.", "(none)", "none found" or "0", optionally after "- " and
//     a "critical:|important:|minor:" label, several labelled ones on one line allowed
//     ("Critical: none. Important: none."); it gives no finding and states none;
//   - a trailer line ("verdict:", "full check:", "full_check:", "pinned_values_unplanned:",
//     "fault:", optionally after "- ", any case): not a finding; unrecognised lines after it are
//     ignored;
//   - a "### Critical|Important|Minor" subheading or a non-bullet "critical:|important:|minor:"
//     line: sets the severity of the bullets after it (their text kept whole); text after the
//     line's colon is itself a finding of that severity; another "###" subheading clears it (and
//     is not a recognised shape);
//   - a "- " line: a finding. With no severity set, a leading "critical:", "important:" or
//     "minor:" gives severity and is stripped from text; a "summary safe:" or "summary open:" line
//     is important and a "summary <key>:" line minor (text kept whole); anything else, including
//     a bare "summary:" line, has severity null. A trailing "— check: hard|soft" gives check
//     (else null);
//   - an indented line directly after a finding line or its continuation: the continuation (not
//     added to the text).
//   read is true only when the block exists, every non-blank line in it before the first trailer
//   line is one of these shapes, and it gives at least one finding or a none statement; otherwise
//   false, with the recognised findings still returned. Verdicts written in headings, mid-line
//   or on the next line are not read (verdict null).
// Task summary: the last "## Summary" of task-<n>-review.md (reviewed true), else of
//   task-<n>-report.md (reviewed false; also when the review has no Summary block), else null;
//   lines is readSummary's object, file the file name.
// Item sections: "- YYYY-MM-DD — <text>" lines of "## Decisions" and "## Evidence" as
//   { date, text, line } (line 1-based; other lines skipped); "- " lines of "## Open questions" as
//   { text, sections }, sections every §N(.M)* token in order. A section runs to the next "#" line.
// Decisions for a unit: a task (kind "task", integer n) gets the lines naming "Task <n>" or "T<n>"
//   as a whole word; any other kind gets all.
// Why: a step's first sentence of the plan's "**Goal:**" line; a task's first sentence of its
//   "- Produces:" line (a parenthetical before the colon, "- Produces (…):", also reads; the match
//   never crosses a line end, so an empty Produces line, nested bullets below it, gives null); else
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

const VERDICT = /^(?:[-*]\s+)?verdict:\s*(approved|changes_requested)\b/i
const FULL_CHECK = /^(?:[-*]\s+)?full check:\s*(.*)$/
const LOOSE_CHECK = /^\s*(?:[-*]\s+|(#{1,6})\s+)?(?:\*\*)?full[ _]check\b/i
const HEADING = /^\s*#{1,6}\s/
const EXIT_CODE = /\bexit(?:\s+code)?\s*[=:]?\s*(\d+)\b/gi
const PINNED = /^(?:[-*]\s+)?pinned_values_unplanned:(.*)$/
const PINNED_NONE = ['empty', 'none', '[]']
const CHECK = /\s*—\s*check:\s*(hard|soft)\s*$/
const SEVERITY = /^(critical|important|minor):\s*/
const SUMMARY_KEY = /^summary (\S+):/
const SEVERITIES = ['critical', 'important', 'minor']
const SUBHEADING = /^###\s+(.*?)\s*$/
const BARE_SEVERITY = /^(critical|important|minor):/i
const TRAILER = /^(?:[-*]\s+)?(?:verdict|full[ _]check|pinned_values_unplanned|fault):/i
const NONE_SEG = String.raw`(?:(?:critical|important|minor):\s*)?(?:none(?:\s+found)?|\(none\)|0)\.?`
const NONE_LINE = new RegExp(String.raw`^(?:-\s+)?` + NONE_SEG + String.raw`(?:\s+` + NONE_SEG + ')*$', 'i')
const LABELS = /(critical|important|minor):/gi
const LIST_LINE = /^(?:\s+\S|[-*]\s)/

const emptyReview = () => ({ verdict: null, fullCheck: 'not run', pinned: null, findings: [], read: false })

function pinnedValue(raw, next) {
  const whole = raw.replace(CHECK, '').trim()
  if (whole === '') return next !== undefined && LIST_LINE.test(next) ? null : 'none'
  let v = whole.replace(/^[-*]\s+/, '')
  const cut = /\.(?=\s|$)|\s—\s/.exec(v)
  if (cut) v = v.slice(0, cut.index).trim()
  const first = v.split(/\s+/)[0].replace(/[.,;:]+$/, '')
  if (PINNED_NONE.includes(first)) return 'none'
  return v === '' ? whole : v
}

function lastFindingsBlock(lines) {
  let start = -1
  lines.forEach((line, i) => {
    if (line.trimEnd() === '## Findings') start = i
  })
  if (start < 0) return null
  const out = []
  for (const line of lines.slice(start + 1)) {
    if (/^#{1,2}\s/.test(line)) break
    out.push(line)
  }
  return out
}

function finding(body, heading) {
  let text = body
  let check = null
  const c = CHECK.exec(text)
  if (c) {
    check = c[1]
    text = text.slice(0, c.index)
  }
  let severity = null
  if (heading !== null) return { severity: heading, text: text.trim(), check }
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

function strictCheck(value) {
  const e = /^EXIT=(\d+)\b/.exec(value)
  if (e) return e[1] === '0' ? 'pass' : 'fail'
  return /^not run/i.test(value) ? 'not run' : 'not recorded'
}

function looseCheck(lines) {
  let last = -1
  let heading = false
  lines.forEach((line, i) => {
    const m = LOOSE_CHECK.exec(line)
    if (m) {
      last = i
      heading = m[1] !== undefined
    }
  })
  if (last < 0) return 'not recorded'
  let scope = [lines[last]]
  if (heading) {
    const rest = lines.slice(last + 1)
    const end = rest.findIndex((l) => HEADING.test(l))
    scope = scope.concat(end < 0 ? rest : rest.slice(0, end))
  }
  const codes = [...scope.join('\n').matchAll(EXIT_CODE)].map((c) => Number(c[1]))
  if (codes.length === 0 && /\bnot run\b/i.test(scope.join('\n'))) return 'not run'
  if (codes.length === 0) return 'not recorded'
  return codes.some((c) => c !== 0) ? 'fail' : 'pass'
}

export function readReview(text) {
  return safe(() => {
    const out = emptyReview()
    let check = null
    const all = linesOf(text)
    all.forEach((line, i) => {
      const v = VERDICT.exec(line)
      if (v) out.verdict = v[1].toLowerCase()
      const f = FULL_CHECK.exec(line)
      if (f) check = f[1].trim()
      const p = PINNED.exec(line)
      if (p) out.pinned = pinnedValue(p[1], all.slice(i + 1).find((l) => l.trim() !== ''))
    })
    const blank = typeof text !== 'string' || text.trim() === ''
    out.fullCheck = check !== null ? strictCheck(check) : blank ? 'not run' : looseCheck(all)
    const block = lastFindingsBlock(all)
    if (block === null) return out
    let heading = null
    let afterFinding = false
    let trailer = false
    let recognised = true
    let statedNone = false
    for (const line of block) {
      if (line.trim() === '') continue
      const shape = (() => {
        if (TRAILER.test(line)) {
          trailer = true
          return 'trailer'
        }
        const h = SUBHEADING.exec(line)
        if (h) {
          const name = h[1].toLowerCase()
          heading = SEVERITIES.includes(name) ? name : null
          return heading === null ? null : 'subheading'
        }
        const bare = line.replace(CHECK, '').trim()
        if (/^\S/.test(line) && NONE_LINE.test(bare)) {
          statedNone = true
          if (!/^-\s/.test(line)) {
            const labels = [...bare.matchAll(LABELS)]
            if (labels.length > 0) heading = labels[labels.length - 1][1].toLowerCase()
          }
          return 'none'
        }
        const b = BARE_SEVERITY.exec(line)
        if (b) {
          heading = b[1].toLowerCase()
          const rest = line.slice(b[0].length).trim()
          if (rest !== '') {
            out.findings.push(finding(rest, heading))
            return 'finding'
          }
          return 'severity'
        }
        const m = /^-\s+(.*?)\s*$/.exec(line)
        if (m) {
          out.findings.push(finding(m[1], heading))
          return 'finding'
        }
        if (/^\s/.test(line) && afterFinding) return 'finding'
        return null
      })()
      afterFinding = shape === 'finding'
      if (shape === null && !trailer) recognised = false
    }
    out.read = recognised && (out.findings.length > 0 || statedNone)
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
const PRODUCES = /^[ \t]*[-*][ \t]+Produces(?:[ \t]*\([^)\n]*\))?:[ \t]*(.*)$/m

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
