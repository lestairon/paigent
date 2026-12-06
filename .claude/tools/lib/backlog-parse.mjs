// Text of one backlog item file → parsed item. No IO, never throws.
// Format: docs/superpowers/plans/2026-11-10-pipeline-state.md, Task 1.

const REQUIRED = ['id', 'title', 'kind', 'status', 'order']
const LINK = /\[[^\]]*\]\(([^)\s]+)\)/g
const DATED = /^-\s+(\d{4}-\d{2}-\d{2})\s+—\s+(.*)$/

const unquote = (s) => (s.length >= 2 && s.startsWith('"') && s.endsWith('"') ? s.slice(1, -1) : s)

function parseValue(raw) {
  const v = raw.trim()
  if (v.startsWith('[') && v.endsWith(']')) {
    const inner = v.slice(1, -1).trim()
    return inner === '' ? [] : inner.split(',').map((x) => unquote(x.trim()))
  }
  return unquote(v)
}

function parseFrontmatter(lines, errors) {
  const meta = {}
  if (lines[0] !== '---') {
    errors.push('no frontmatter: the file must start with ---')
    return { meta, bodyStart: 0 }
  }
  const end = lines.indexOf('---', 1)
  if (end === -1) {
    errors.push('unterminated frontmatter: no closing ---')
    return { meta, bodyStart: lines.length }
  }
  for (let i = 1; i < end; i++) {
    const line = lines[i]
    if (line.trim() === '') continue
    const m = /^([a-z_]+):\s*(.*)$/.exec(line)
    if (!m) {
      errors.push(`frontmatter line ${i + 1} is not "key: value"`)
      continue
    }
    if (Object.hasOwn(meta, m[1])) {
      errors.push(`duplicate key: ${m[1]} (line ${i + 1})`)
      continue
    }
    meta[m[1]] = parseValue(m[2])
  }
  for (const [key, value] of Object.entries(meta)) {
    if (key === 'tests') {
      if (!Array.isArray(value)) errors.push('tests must be an inline list, e.g. [K1, K2]')
    } else if (key === 'depends') {
      if (!Array.isArray(value)) errors.push('depends must be an inline list, e.g. [F2, agent-world:S90]')
    } else if (Array.isArray(value)) {
      errors.push(`${key} must be a single value, not a list`)
    }
  }
  for (const key of REQUIRED) {
    if (meta[key] === undefined || meta[key] === '') errors.push(`missing required key: ${key}`)
  }
  if (meta.order !== undefined) {
    if (/^-?\d+$/.test(String(meta.order))) meta.order = Number(meta.order)
    else errors.push(`order must be an integer, got "${meta.order}"`)
  }
  return { meta, bodyStart: end + 1 }
}

function sectionLines(lines, start, heading) {
  const out = []
  let inside = false
  for (let i = start; i < lines.length; i++) {
    const line = lines[i]
    if (line.startsWith('## ')) {
      inside = line.trim() === `## ${heading}`
      continue
    }
    if (inside && line.startsWith('- ')) out.push(line)
  }
  return out
}

export function parseItem(text, file) {
  const errors = []
  const lines = String(text).split(/\r?\n/)
  const { meta, bodyStart } = parseFrontmatter(lines, errors)

  const evidence = []
  for (const line of sectionLines(lines, bodyStart, 'Evidence')) {
    const m = DATED.exec(line)
    if (!m) {
      errors.push(`evidence line needs a leading date (- YYYY-MM-DD — …): ${line}`)
      continue
    }
    evidence.push({ date: m[1], text: m[2], links: [...m[2].matchAll(LINK)].map((x) => x[1]) })
  }

  const decisions = []
  for (const line of sectionLines(lines, bodyStart, 'Decisions')) {
    const m = DATED.exec(line)
    const who = m ? /^(owner|ruling)\s+—\s+(.*)$/.exec(m[2]) : null
    if (!m || !who) {
      errors.push(`decision line must read "- YYYY-MM-DD — owner|ruling — …": ${line}`)
      continue
    }
    decisions.push({ date: m[1], who: who[1], text: who[2] })
  }

  return { file, meta, evidence, decisions, errors }
}

const CODE_SPAN = /(?<!`)`([^`\n]+)`(?!`)/g
const LINE_SUFFIX = /:\d+(?:-\d+)?(?:,\d+(?:-\d+)?)*$/
const SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*:/

// Repo-relative paths named in `code spans`. A span counts when, after
// dropping a #anchor, a :line suffix (:23, :29-35, :1,4-6) and a leading ./,
// it has a '/', no whitespace, no <>, no scheme, does not start with / or ~,
// and has no empty, '.' or '..' segment except one trailing '/'. Unique, in
// first-seen order. No IO: the caller decides whether a path is a file.
export function backtickPaths(text) {
  const out = []
  for (const m of String(text).matchAll(CODE_SPAN)) {
    const p = spanPath(m[1])
    if (p !== null && !out.includes(p)) out.push(p)
  }
  return out
}

function spanPath(span) {
  const p = span.replace(/#.*$/, '').replace(LINE_SUFFIX, '').replace(/^\.\//, '')
  if (!p.includes('/') || /[\s<>]/.test(p) || SCHEME.test(p) || /^[/~]/.test(p)) return null
  const segments = (p.endsWith('/') ? p.slice(0, -1) : p).split('/')
  return segments.some((s) => s === '' || s === '.' || s === '..') ? null : p
}
