// readPasses(text): the passes of one task-<N>-review.md, read from the four fixed lines
// that .claude/agents/reviewer.md **Pass lines.** has every pass end with (range, verdict, fault, why),
// plus the pass's `full check: EXIT=<n>` line. Pure and never throwing: anything unreadable becomes a
// problem string, not an exception.
//
// A pass ends at the end of a `## Summary` block (a line equal to `## Summary` after trimEnd, running to the
// next line starting "#" or the end of the file); text after the last block is a pass only when it holds a
// `verdict:` line. A heading that merely starts with "## Summary" (`## Summary check`) is not a block.

export const PASS_KEYS = ['range', 'verdict', 'fault', 'why']

const KEY_LINE = /^(range|verdict|fault|why):\s*(.*)$/
const RANGE = /^([0-9a-f]{7,40})\.\.([0-9a-f]{7,40})$/
const EXIT_LINE = /^full check: EXIT=(\d+)\b/
// A finding line: a note or summary bullet that carries reviewer.md's finding tag. A bullet that only
// reports no finding (`- note check: ... No finding.`) has no tag and does not flag the pass.
const FLAG_LINE = /^\s*[-*]\s+(note|summary)\b.*—\s*check:\s*(hard|soft)\b/
const WAVE_HEAD = /^## Fix wave (\d+) re-review\s*$/
const VERDICTS = ['approved', 'changes_requested']
const FAULTS = ['input', 'context', 'unit']
const NO_PASS = { passes: [], problems: ['no review pass'] }

const isSummary = (line) => line.startsWith('## ') && line.trimEnd() === '## Summary'

function summaryBlocks(lines) {
  const blocks = []
  let i = 0
  while (i < lines.length) {
    if (!isSummary(lines[i])) { i++; continue }
    let end = i + 1
    while (end < lines.length && !lines[end].startsWith('#')) end++
    blocks.push({ start: i, end })
    i = end
  }
  return blocks
}

// body: the pass's lines before its own `## Summary` block.
function readPass(n, body, hasSummary) {
  const last = {}
  let exit = null
  let wave = null
  let flagged = false
  for (const line of body) {
    const k = line.match(KEY_LINE)
    if (k) last[k[1]] = k[2].trim()
    const e = line.match(EXIT_LINE)
    if (e) exit = Number(e[1])
    const w = line.match(WAVE_HEAD)
    if (w && wave === null) wave = Number(w[1])
    if (FLAG_LINE.test(line)) flagged = true
  }
  const problems = []
  const p = (what) => problems.push(`pass ${n}: ${what}`)
  if (!hasSummary) p('no ## Summary')

  let range = null
  if (last.range === undefined) p('no range: line')
  else {
    const m = last.range.match(RANGE)
    if (m) range = { base: m[1], tip: m[2] }
    else p(`range "${last.range}" is not <a>..<b>`)
  }

  let verdict = null
  if (last.verdict === undefined) p('no verdict: line')
  else if (VERDICTS.includes(last.verdict)) verdict = last.verdict
  else p(`verdict "${last.verdict}" is not approved or changes_requested`)

  let fault = null
  if (last.fault === undefined) p('no fault: line')
  else if (FAULTS.includes(last.fault)) fault = last.fault
  else if (last.fault !== '—') p(`fault "${last.fault}" is not input, context, unit or —`)

  let why = null
  if (last.why === undefined) p('no why: line')
  else if (last.why === '' || last.why.includes('|')) p('why is empty or holds |')
  else why = last.why

  if (exit === null) p('no full check: EXIT= line')

  return { pass: { n, range, verdict, fault, why, exit, wave, flagged }, problems }
}

export function readPasses(text) {
  if (typeof text !== 'string') return { ...NO_PASS, passes: [], problems: [...NO_PASS.problems] }
  const lines = text.split(/\r?\n/)
  const blocks = summaryBlocks(lines)
  const chunks = []
  let from = 0
  for (const b of blocks) {
    chunks.push({ body: lines.slice(from, b.start), hasSummary: true })
    from = b.end
  }
  const tail = lines.slice(from)
  if (tail.some((l) => /^verdict:/.test(l))) chunks.push({ body: tail, hasSummary: false })
  if (chunks.length === 0) return { passes: [], problems: ['no review pass'] }
  const passes = []
  const problems = []
  chunks.forEach((c, i) => {
    const r = readPass(i + 1, c.body, c.hasSummary)
    passes.push(r.pass)
    problems.push(...r.problems)
  })
  return { passes, problems }
}
