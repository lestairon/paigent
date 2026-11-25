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
