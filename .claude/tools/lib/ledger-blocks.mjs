// Pure readers for the ledger's blocks. No IO, never throws.

const KEYS = ['did', 'found', 'differs', 'open', 'safe']

// For each line equal (after trimEnd) to "## <name>": the lines after it up to the next line
// starting with "#" (or the end), in file order.
export function blockSections(text, name) {
  const out = []
  let cur = null
  for (const line of String(text).split(/\r?\n/)) {
    if (line.trimEnd() === '## ' + name) {
      cur = []
      out.push(cur)
      continue
    }
    if (line.startsWith('#')) {
      cur = null
      continue
    }
    if (cur) cur.push(line)
  }
  return out
}

// The last "## Summary" block wins; the first line per key (optional "- " or "* " bullet) gives
// its value. A missing key is null; no block gives null.
export function readSummary(text) {
  const blocks = blockSections(text, 'Summary')
  if (blocks.length === 0) return null
  const out = {}
  for (const k of KEYS) out[k] = null
  for (const line of blocks[blocks.length - 1]) {
    const m = /^(?:[-*]\s+)?(did|found|differs|open|safe):(.*)$/.exec(line)
    if (m && out[m[1]] === null) out[m[1]] = m[2].trim()
  }
  return out
}

// Cost-table header; both cost readers (view-ledger, ledger-measures) use this one.
export const COST_HEADER = /^\|\s*step\s*\|\s*agent\s*\|\s*model\s*\|\s*tokens\s*\|\s*duration\s*\|\s*$/i
export const ATTEMPTS_HEADER = /^\|\s*task\s*\|\s*try\s*\|\s*kind\s*\|\s*fault\s*\|\s*prep\s*\|\s*why\s*\|\s*$/i
const KINDS = ['first', 'fix', 'escalate', 're-specify', 'split']
const FAULTS = ['input', 'context', 'unit']
const PREPS = ['used', 'stale', 'discarded']
const NONE = /^(?:-|—)?$/

// Rows after an Attempts header up to the next "#" line. Unreadable rows are counted, not thrown.
export function readAttempts(text) {
  const rows = []
  let unreadable = 0
  let inTable = false
  for (const line of String(text).split(/\r?\n/)) {
    if (ATTEMPTS_HEADER.test(line)) {
      inTable = true
      continue
    }
    if (line.startsWith('#')) {
      inTable = false
      continue
    }
    if (!inTable || !line.startsWith('|')) continue
    if (/^\|[\s:|-]*$/.test(line)) continue
    const cells = line.split('|').slice(1).map((c) => c.trim())
    if (cells[cells.length - 1] === '') cells.pop()
    const t = /^T(\d+)$/.exec(cells[0] ?? '')
    const tryN = /^\d+$/.test(cells[1] ?? '') ? Number(cells[1]) : 0
    const fault = cells[3] ?? ''
    const prep = cells[4] ?? ''
    const ok =
      cells.length >= 6 && t && tryN >= 1 && KINDS.includes(cells[2]) &&
      (NONE.test(fault) || FAULTS.includes(fault)) && (NONE.test(prep) || PREPS.includes(prep))
    if (!ok) {
      unreadable++
      continue
    }
    rows.push({
      task: Number(t[1]), try: tryN, kind: cells[2],
      fault: NONE.test(fault) ? null : fault, prep: NONE.test(prep) ? null : prep,
      why: cells.slice(5).join(' | '),
    })
  }
  return { rows, unreadable }
}

const HISTORY_LINE = /^[-*]\s+(\d{4}-\d{2}-\d{2})(?:\s+(\d{2}:\d{2}))?\s+(\S.*?)\s*$/

// Lines of every "## History" block, in file order. Blank lines are skipped; other lines that do
// not read as "- YYYY-MM-DD[ HH:MM] <text>" are counted unreadable.
export function readHistory(text) {
  const lines = []
  let unreadable = 0
  for (const block of blockSections(text, 'History')) {
    for (const line of block) {
      if (line.trim() === '') continue
      const m = HISTORY_LINE.exec(line)
      if (!m) {
        unreadable++
        continue
      }
      lines.push({ date: m[1], time: m[2] ?? null, text: m[3] })
    }
  }
  return { lines, unreadable }
}

// The last readable History line as "<date>[ <time>] <text>", or null.
export function lastHistory(text) {
  const { lines } = readHistory(text)
  if (lines.length === 0) return null
  const l = lines[lines.length - 1]
  return [l.date, l.time, l.text].filter((p) => p !== null).join(' ')
}

const SUPERSEDED = /^(?:[-*]\s+)?Task (\d+): superseded by (\d+(?:\s*,\s*\d+)*)\b/

// Lines anywhere "Task N: superseded by M, K" → Map N → [M, K].
export function readSuperseded(text) {
  const out = new Map()
  for (const line of String(text).split(/\r?\n/)) {
    const m = SUPERSEDED.exec(line)
    if (m) out.set(Number(m[1]), m[2].split(',').map((x) => Number(x.trim())))
  }
  return out
}
