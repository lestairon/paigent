// A fragment is the per-harness block of a role prompt (contract item C8): the
// lines between two whole-line markers, <!-- harness:<name> begin --> and
// <!-- harness:<name> end -->. Everything outside the frontmatter and the
// fragments is shared prompt text, which names no harness tool syntax.
// Pure: no IO.

const MARKER = /^<!-- harness:([a-z0-9][a-z0-9-]*) (begin|end) -->$/

export function fragmentMarkers(harness) {
  return { begin: '<!-- harness:' + harness + ' begin -->', end: '<!-- harness:' + harness + ' end -->' }
}

function toLines(text) {
  const raw = text.split('\n')
  if (raw.length > 0 && raw[raw.length - 1] === '') raw.pop()
  return raw
}

export function splitPrompt(text) {
  const raw = toLines(text)
  const lines = []
  const fragments = []
  const errors = []
  let i = 0
  if (raw[0] === '---') {
    let close = -1
    for (let k = 1; k < raw.length; k++) if (raw[k] === '---') { close = k; break }
    if (close === -1) {
      errors.push('frontmatter is not closed')
      close = raw.length - 1
    }
    for (; i <= close; i++) lines.push({ n: i + 1, text: raw[i], where: 'frontmatter' })
  }
  let open = null
  for (; i < raw.length; i++) {
    const n = i + 1
    const m = MARKER.exec(raw[i].trimEnd())
    if (m && m[2] === 'begin') {
      if (open) errors.push('line ' + n + ': begin inside fragment')
      else open = { harness: m[1], from: n }
      lines.push({ n, text: raw[i], where: 'fragment' })
    } else if (m && m[2] === 'end') {
      if (!open) {
        errors.push('line ' + n + ': end without begin')
        lines.push({ n, text: raw[i], where: 'shared' })
        continue
      }
      if (m[1] !== open.harness) errors.push('line ' + n + ': end names ' + m[1] + ', begin named ' + open.harness)
      lines.push({ n, text: raw[i], where: 'fragment' })
      fragments.push({ harness: open.harness, from: open.from, to: n, text: raw.slice(open.from, n - 1).join('\n') })
      open = null
    } else {
      lines.push({ n, text: raw[i], where: open ? 'fragment' : 'shared' })
    }
  }
  if (open) errors.push('line ' + open.from + ': fragment is not closed')
  return { lines, fragments, errors }
}

export function sharedLines(text) {
  return splitPrompt(text).lines.filter((l) => l.where === 'shared').map((l) => ({ n: l.n, text: l.text }))
}

export const HARNESS_SYNTAX = [
  { name: 'tools-call', re: /(?<![\w./-])tools(?:\.[A-Za-z_<]|\[)/ },
  { name: 'shell-tag', re: /\$`/ },
  { name: 'template-value', re: /\$\{\}/ },
  { name: 'Poll', re: /\bPoll\b/ },
  { name: 'REPL', re: /\bREPL\b/ },
  { name: 'preview', re: /\bpreview\(/ },
  { name: 'allSettled', re: /\bPromise\.allSettled\b/ },
  { name: 'dispatched', re: /\(dispatched #/ },
  { name: 'nothrow', re: /\.nothrow\(\)/ },
  { name: 'timeout', re: /\.timeout\(/ },
  { name: 'mcp-name', re: /\bmcp__/ },
]

export function harnessSyntaxHits(lines) {
  const hits = []
  for (const l of lines) {
    for (const p of HARNESS_SYNTAX) if (p.re.test(l.text)) hits.push({ n: l.n, name: p.name, text: l.text })
  }
  return hits
}
