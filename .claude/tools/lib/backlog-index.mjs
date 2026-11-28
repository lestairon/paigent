// The generated index region of .claude/backlog.md: markers, splice and the
// staleness finding, shared by backlog-check and backlog-write. No IO.

export const BEGIN = '<!-- backlog:index:begin -->'
export const END = '<!-- backlog:index:end -->'
// Keys duplicated on main when S21 landed, 2026-11-25: none. A duplicate listed
// here warns, any other errors.
export const KNOWN_DUPLICATE_KEYS = []

// → { start, end } of the generated region, null when the file has no markers
// at all, or 'broken' when it has one without the other or in the wrong order.
export function indexRegion(text) {
  const a = text.indexOf(BEGIN)
  const b = text.indexOf(END)
  if (a === -1 && b === -1) return null
  if (a === -1 || b === -1 || b < a) return 'broken'
  return { start: a + BEGIN.length, end: b }
}

// The current .claude/backlog.md text (null when the file is missing) and a
// rendered index → the new text, or null when the markers are broken (nothing
// may be written then).
export function spliceIndex(text, index) {
  const block = `\n${index}\n`
  if (text === null) return `# Backlog\n\n${BEGIN}${block}${END}\n`
  const region = indexRegion(text)
  if (region === 'broken') return null
  return region ? text.slice(0, region.start) + block + text.slice(region.end) : `${text.trimEnd()}\n\n${BEGIN}${block}${END}\n`
}

// The current .claude/backlog.md text (null when missing) and a rendered index
// → [] when the region holds exactly the index, else one finding.
export function indexFinding(text, index) {
  const stale = (message) => [{ id: 'backlog.md', rule: 'index-stale', message }]
  if (text === null) return stale('.claude/backlog.md does not exist; run backlog-check.mjs to generate it')
  const region = indexRegion(text)
  if (region === 'broken') {
    return [{ id: 'backlog.md', rule: 'index-markers', message: `.claude/backlog.md needs both ${BEGIN} and ${END}, in that order; nothing was written` }]
  }
  if (!region) return stale('.claude/backlog.md has no generated region; run backlog-check.mjs')
  return text.slice(region.start, region.end).trim() === index.trim() ? [] : stale('the generated index differs from the items; run backlog-check.mjs')
}
