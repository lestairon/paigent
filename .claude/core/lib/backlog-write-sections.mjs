// Heading lookup and creation for one backlog item file, for backlog-write.
// An item's sections come in this order (the existing items': Evidence,
// Decisions, then Scope or Open questions, Deferred last); withSection adds a
// missing one where that order puts it. No IO, never throws. Lines are split
// and joined on \n only, so every other byte stays.

export const SECTIONS = ['Evidence', 'Decisions', 'Scope', 'Open questions', 'Deferred']

// → { end } index of the closing --- line, or { error }.
export function frontmatter(lines) {
  if (lines[0] !== '---') return { error: 'no frontmatter: the file must start with ---' }
  const end = lines.indexOf('---', 1)
  if (end === -1) return { error: 'unterminated frontmatter: no closing ---' }
  return { end }
}

// → { start, end } of a "## <heading>" section (start the heading line, end
// the next "## " line or the line count), or null. Searched after the
// frontmatter, matched as backlog-parse does.
export function section(lines, heading) {
  const fm = frontmatter(lines)
  const from = fm.error ? 0 : fm.end + 1
  for (let i = from; i < lines.length; i++) {
    if (lines[i].startsWith('## ') && lines[i].trim() === `## ${heading}`) {
      let end = i + 1
      while (end < lines.length && !lines[end].startsWith('## ')) end++
      return { start: i, end }
    }
  }
  return null
}

const lastFilled = (lines, to) => {
  let at = -1
  for (let i = 0; i < to; i++) if (lines[i].trim() !== '') at = i
  return at
}

// → { lines, s } with s the section of that name; when the item has none, an
// empty one is added before the first later section of SECTIONS, else at the
// end, one blank line before it (none straight after the frontmatter).
export function withSection(lines, name) {
  const found = section(lines, name)
  if (found) return { lines, s: found }
  const later = SECTIONS.slice(SECTIONS.indexOf(name) + 1).map((n) => section(lines, n)).filter((x) => x !== null)
  const h = later.length > 0 ? Math.min(...later.map((x) => x.start)) : lines.length
  const at = lastFilled(lines, h) + 1
  const fm = frontmatter(lines)
  const blank = at > 0 && !(!fm.error && at === fm.end + 1)
  const out = [...lines]
  out.splice(at, h - at, ...(blank ? [''] : []), `## ${name}`, '')
  return { lines: out, s: section(out, name) }
}
