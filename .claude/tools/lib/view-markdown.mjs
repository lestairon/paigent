// Renders backlog markdown to HTML for the backlog view. The page inserts the
// result with innerHTML, so this module is the escaping boundary.
//
// Rules:
// - Every piece of source text reaches the output only through escapeHtml.
//   Inline markup is applied to already-escaped text and adds only <strong>,
//   <em>, <code> and <a>.
// - The only tags emitted: h1-h6, p, ul, ol, li, table, thead, tbody, tr, th,
//   td, pre, code, a, strong, em, blockquote, hr. The only attributes: href,
//   data-path, target, rel.
// - Block level, line based: fenced code (three or more backticks or tildes,
//   indented at most 3 spaces, as FENCE in plan-rules.mjs; closed by the same
//   character at least as long; unclosed runs to the end) -> <pre><code>
//   escaped; ATX headings -> <h1>-<h6>; ---, ***, ___ lines -> <hr>; a | line
//   followed by a separator row -> <table> until a line not starting with |;
//   list lines (-, *, +, 1., 1)) -> <ul>/<ol>, nested by indentation,
//   indented non-marker lines joined into the item; > lines -> <blockquote> of
//   the rendered inner text (nested at most MAX_QUOTE_DEPTH deep, deeper
//   markers stay text); blank lines end paragraphs; other lines join into <p>.
// - Inline: code spans first, so nothing inside them is parsed; links
//   [text](href) and images ![alt](src); **x** / __x__ -> <strong>; *x* / _x_
//   -> <em> (_ only at word boundaries).
// - Links: http:// or https:// -> <a href target=_blank rel=noopener
//   noreferrer>; a #anchor -> its text only; any other scheme (after
//   trimming, any case) -> its text only; anything else is a repo path ->
//   <a href="#" data-path>. Images become a link of the same kind whose text
//   is the alt text, never an <img>.
// Pure: no IO, total functions, never throws.

const FENCE = /^ {0,3}(`{3,}|~{3,})/
const HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?[ \t]*$/
const HR = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/
const TABLE_SEP = /^ {0,3}\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/
const QUOTE = /^ {0,3}> ?/
const LIST = /^([ \t]*)([-*+]|\d{1,9}[.)])[ \t]+(.*)$/
const MAX_QUOTE_DEPTH = 8

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ESCAPES[c])
}

export function bodyOf(text) {
  text = String(text)
  const lines = text.split('\n')
  if (lines[0].trimEnd() !== '---') return text
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trimEnd() === '---') return lines.slice(i + 1).join('\n')
  }
  return text
}

export function renderFile(path, text) {
  if (/\.md$/i.test(path)) return renderMarkdown(text)
  return '<pre><code>' + escapeHtml(text) + '</code></pre>'
}

export function renderMarkdown(text) {
  return renderBlocks(String(text).split(/\r?\n/), 0)
}

function indentOf(ws) {
  let n = 0
  for (const c of ws) n += c === '\t' ? 4 - (n % 4) : 1
  return n
}

// A backtick fence whose info string contains a backtick is not a fence
// (CommonMark), so a line opening with inline code stays a paragraph.
function fenceOpen(line) {
  const m = FENCE.exec(line)
  if (m && m[1][0] === '`' && line.slice(m[0].length).includes('`')) return null
  return m
}

function isTableStart(lines, i) {
  return /^ {0,3}\|/.test(lines[i]) && i + 1 < lines.length && /^ {0,3}\|/.test(lines[i + 1]) &&
    TABLE_SEP.test(lines[i + 1])
}

function startsBlock(lines, i, depth) {
  const line = lines[i]
  return fenceOpen(line) !== null || HEADING.test(line) || HR.test(line) || isTableStart(lines, i) ||
    (depth < MAX_QUOTE_DEPTH && QUOTE.test(line)) || LIST.test(line)
}

function renderBlocks(lines, depth) {
  const out = []
  let para = []
  const flush = () => {
    if (para.length) out.push('<p>' + inline(para.join('\n')) + '</p>')
    para = []
  }
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (line.trim() === '') { flush(); i++; continue }
    if (!startsBlock(lines, i, depth)) { para.push(line.trim()); i++; continue }
    flush()
    const fence = fenceOpen(line)
    if (fence) {
      const ch = fence[1][0]
      const close = new RegExp('^ {0,3}' + (ch === '~' ? '~' : '`') + '{' + fence[1].length + ',}[ \\t]*$')
      const body = []
      i++
      while (i < lines.length && !close.test(lines[i])) body.push(lines[i++])
      i++
      out.push('<pre><code>' + escapeHtml(body.join('\n')) + '</code></pre>')
      continue
    }
    const heading = HEADING.exec(line)
    if (heading) {
      const level = heading[1].length
      const content = (heading[2] ?? '').replace(/(?:^|[ \t]+)#+$/, '')
      out.push('<h' + level + '>' + inline(content) + '</h' + level + '>')
      i++
      continue
    }
    if (HR.test(line)) { out.push('<hr>'); i++; continue }
    if (isTableStart(lines, i)) {
      const head = cells(line)
      i += 2
      const rows = []
      while (i < lines.length && /^ {0,3}\|/.test(lines[i])) rows.push(cells(lines[i++]))
      let html = '<table><thead><tr>' + head.map((c) => '<th>' + inline(c) + '</th>').join('') + '</tr></thead>'
      if (rows.length) {
        html += '<tbody>' + rows.map((r) => '<tr>' + r.map((c) => '<td>' + inline(c) + '</td>').join('') + '</tr>').join('') + '</tbody>'
      }
      out.push(html + '</table>')
      continue
    }
    if (depth < MAX_QUOTE_DEPTH && QUOTE.test(line)) {
      const inner = []
      while (i < lines.length && QUOTE.test(lines[i])) inner.push(lines[i++].replace(QUOTE, ''))
      out.push('<blockquote>' + renderBlocks(inner, depth + 1) + '</blockquote>')
      continue
    }
    const items = []
    while (i < lines.length) {
      const m = LIST.exec(lines[i])
      if (m && !HR.test(lines[i])) {
        items.push({ indent: indentOf(m[1]), type: /\d/.test(m[2]) ? 'ol' : 'ul', text: m[3].trim() })
      } else if (items.length && /^[ \t]+\S/.test(lines[i]) && !startsBlock(lines, i, depth)) {
        items[items.length - 1].text += '\n' + lines[i].trim()
      } else break
      i++
    }
    out.push(renderList(items))
  }
  flush()
  return out.join('\n')
}

function cells(line) {
  let s = line.trim()
  if (s.startsWith('|')) s = s.slice(1)
  if (s.endsWith('|')) s = s.slice(0, -1)
  return s.split('|').map((c) => c.trim())
}

function renderList(items) {
  let html = ''
  const stack = []
  for (const item of items) {
    while (stack.length && item.indent < stack[stack.length - 1].indent) {
      html += '</li></' + stack.pop().type + '>'
    }
    const top = stack[stack.length - 1]
    if (top && item.indent === top.indent && item.type === top.type) {
      html += '</li><li>'
    } else {
      if (top && item.indent === top.indent) html += '</li></' + stack.pop().type + '>'
      html += '<' + item.type + '><li>'
      stack.push({ indent: item.indent, type: item.type })
    }
    html += inline(item.text)
  }
  while (stack.length) html += '</li></' + stack.pop().type + '>'
  return html
}

// Inline rendering in linear time. Code spans are paired first (an opening
// backtick run closes at the next run of the same length; an unpaired run is
// literal text) and each is replaced by a NUL placeholder in a masked copy of
// the source (source NULs become U+FFFD). Links and images are then found in
// the masked text, so a code span may sit inside a link label but never
// hides or splits a link. Each piece of text is escaped, given emphasis, and
// only then are the placeholders swapped for their escaped <code> spans.
const MASK = '\x00'
const LINK = /(!?)\[([^\[\]]*)\]\(([^()\x00]*(?:\([^()\x00]*\)[^()\x00]*)*)\)/g

function maskCode(raw) {
  const runs = []
  for (const m of raw.matchAll(/`+/g)) runs.push({ at: m.index, len: m[0].length })
  const next = new Array(runs.length).fill(-1)
  const seen = new Map()
  for (let k = runs.length - 1; k >= 0; k--) {
    next[k] = seen.get(runs[k].len) ?? -1
    seen.set(runs[k].len, k)
  }
  const codes = []
  let masked = ''
  let last = 0
  let k = 0
  while (k < runs.length) {
    const j = next[k]
    if (j === -1) { k++; continue }
    const open = runs[k]
    const close = runs[j]
    masked += raw.slice(last, open.at).replaceAll(MASK, '\u{FFFD}') + MASK
    codes.push(raw.slice(open.at + open.len, close.at))
    last = close.at + close.len
    k = j + 1
  }
  masked += raw.slice(last).replaceAll(MASK, '\u{FFFD}')
  return { masked, codes }
}

function inline(raw) {
  const { masked, codes } = maskCode(raw)
  let code = 0
  const text = (s) => emphasis(escapeHtml(s)).replaceAll(MASK, () => '<code>' + escapeHtml(codes[code++]) + '</code>')
  let html = ''
  let last = 0
  for (const m of masked.matchAll(LINK)) {
    html += text(masked.slice(last, m.index))
    html += link(text(m[2]), m[3])
    last = m.index + m[0].length
  }
  return html + text(masked.slice(last))
}

// label is already rendered HTML (escaped text with emphasis and code).
function link(label, href) {
  const target = href.trim()
  if (/^https?:\/\//i.test(target)) {
    return '<a href="' + escapeHtml(target) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>'
  }
  if (target === '' || target.startsWith('#') || /^[a-z][a-z0-9+.-]*:/i.test(target)) return label
  return '<a href="#" data-path="' + escapeHtml(target) + '">' + label + '</a>'
}

// Applied to escaped text only: it adds tags around text, never removes escaping.
function emphasis(s) {
  return s
    .replace(/\*\*([^\s*](?:[^*]*[^\s*])?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^\w])__([^\s_](?:[^_]*[^\s_])?)__(?!\w)/g, '$1<strong>$2</strong>')
    .replace(/\*([^\s*](?:[^*]*[^\s*])?)\*/g, '<em>$1</em>')
    .replace(/(^|[^\w])_([^\s_](?:[^_]*[^\s_])?)_(?!\w)/g, '$1<em>$2</em>')
}
