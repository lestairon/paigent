// Study references (F34): find every S<n> token in a study file and classify it.
// Pure: text and a repo-relative path in, tokens out. No IO, no agent-world lookup.
//
// tokens(text, path, leave) -> [{ line, col, id, cls, word }]
//   line is 1-based, col is the 0-based offset of the 'S' in that line.
//   Classes, first match wins: prefixed > not-prose > code/link/quote > listed
//   > not-item > metric > path > reference.
// rewrite(text, path, leave) -> { text, changes: [{ line, old, new }] }
//   inserts 'agent-world:' before each reference; lines split on '\n' only.

export const PREFIX = 'agent-world:'
export const NOT_ITEMS = ['S95', 'S96', 'S97', 'S98', 'S99']
export const METRIC_DIRS = [
  'docs/studies/2026-12-03-spark-cap-stranding/',
  'docs/studies/2026-12-04-spark-allowance-test/',
  'docs/studies/2026-12-03-economy-levers/',
]
export const METRIC_IDS = ['S1', 'S3', 'S5']

const TOKEN = /(?<![A-Za-z0-9_])S\d+(?![0-9])/g
const FENCE = /^\s*(`{3,}|~{3,})/
const QUOTE = /^\s*>/
const ALONE = /^\s*(\||#{1,6}\s)/
const BLOCK = /^\s*(\||#{1,6}\s|>|([-*+]|\d+[.)])\s)/
const URL = /https?:\/\/[^\s<>\])]+/g
const TRIM = /^[\s"'`*_()[\]{},;:.!?<>|]+|[\s"'`*_()[\]{},;:.!?<>|]+$/g
const ID_JOIN = /^(agent-world:)?S\d+(\/(agent-world:)?S\d+)*\/$/

// Per line: whole-line class ('code' for fences, 'quote') or null, and ranges [start, end, cls].
function masks(lines) {
  const whole = lines.map(() => null)
  const ranges = lines.map(() => [])
  let fence = null
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]
    const m = FENCE.exec(l)
    if (fence) {
      whole[i] = 'code'
      if (m && m[1][0] === fence[0] && m[1].length >= fence.length && l.trim() === m[1]) fence = null
      continue
    }
    if (m) { fence = m[1]; whole[i] = 'code'; continue }
    if (QUOTE.test(l)) whole[i] = 'quote'
  }
  // Inline code spans per paragraph (consecutive non-blank lines outside fences).
  let i = 0
  while (i < lines.length) {
    if (whole[i] === 'code' || lines[i].trim() === '') { i++; continue }
    // A group ends at any block start: table rows and headings stand alone; list items and
    // quote lines open a new group. Only plain continuation lines join a group.
    let j = i + 1
    if (!ALONE.test(lines[i])) {
      while (j < lines.length && whole[j] !== 'code' && lines[j].trim() !== '' && !BLOCK.test(lines[j])) j++
    }
    const starts = []
    let off = 0
    for (let k = i; k < j; k++) { starts.push(off); off += lines[k].length + 1 }
    const para = lines.slice(i, j).join('\n')
    const spans = []
    const runs = [...para.matchAll(/`+/g)]
    for (let a = 0; a < runs.length; a++) {
      const n = runs[a][0].length
      const b = runs.findIndex((r, idx) => idx > a && r[0].length === n)
      if (b < 0) continue
      spans.push([runs[a].index, runs[b].index + n])
      a = b
    }
    for (const [s, e] of spans) {
      for (let k = i; k < j; k++) {
        const ls = starts[k - i], le = ls + lines[k].length
        if (e <= ls || s > le) continue
        ranges[k].push([Math.max(s, ls) - ls, Math.min(e, le) - ls, 'code'])
      }
    }
    i = j
  }
  for (let k = 0; k < lines.length; k++) {
    const l = lines[k]
    for (let p = l.indexOf(']('); p >= 0; p = l.indexOf('](', p + 2)) {
      const close = l.indexOf(')', p + 2)
      ranges[k].push([p + 2, close < 0 ? l.length : close, 'link'])
    }
    for (const u of l.matchAll(URL)) ranges[k].push([u.index, u.index + u[0].length, 'link'])
  }
  return { whole, ranges }
}

function wordAt(l, col, id) {
  let s = col, e = col + id.length
  while (s > 0 && !/\s/.test(l[s - 1])) s--
  while (e < l.length && !/\s/.test(l[e])) e++
  return { raw: l.slice(s, e), at: col - s }
}

function isPath(l, col, id) {
  const { raw, at } = wordAt(l, col, id)
  const lead = raw.length - raw.replace(/^[\s"'`*_()[\]{},;:.!?<>|]+/, '').length
  // Link text is a reference: only the text before '](' counts as the word.
  const cut = raw.indexOf('](', at)
  const word = (cut >= 0 ? raw.slice(0, cut) : raw).replace(TRIM, '')
  const pre = word.slice(0, Math.max(0, at - lead))
  const post = word.slice(at - lead + id.length)
  if (/\.[A-Za-z]/.test(post)) return true
  if (pre.includes('/') && !ID_JOIN.test(pre)) return true
  return false
}

export function tokens(text, path, leave = []) {
  const lines = text.split('\n')
  const md = path.endsWith('.md')
  const mk = md ? masks(lines) : null
  const out = []
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]
    for (const m of l.matchAll(TOKEN)) {
      const col = m.index, id = m[0], line = i + 1
      const word = wordAt(l, col, id).raw
      let cls
      if (l.slice(0, col).endsWith(PREFIX)) cls = 'prefixed'
      else if (!md) cls = 'not-prose'
      else if (mk.whole[i]) cls = mk.whole[i]
      else {
        const r = mk.ranges[i].find(([s, e]) => col >= s && col < e)
        if (r) cls = r[2]
        else if (leave.some((x) => x.file === path && x.line === line && x.token === id)) cls = 'listed'
        else if (NOT_ITEMS.includes(id)) cls = 'not-item'
        else if (METRIC_IDS.includes(id) && METRIC_DIRS.some((d) => path.startsWith(d))) cls = 'metric'
        else if (isPath(l, col, id)) cls = 'path'
        else cls = 'reference'
      }
      out.push({ line, col, id, cls, word })
    }
  }
  return out
}

export function rewrite(text, path, leave = []) {
  const lines = text.split('\n')
  const refs = tokens(text, path, leave).filter((t) => t.cls === 'reference')
  const byLine = new Map()
  for (const t of refs) byLine.set(t.line, [...(byLine.get(t.line) ?? []), t.col])
  const changes = []
  for (const [line, cols] of byLine) {
    const old = lines[line - 1]
    let next = old
    for (const c of [...cols].sort((a, b) => b - a)) next = next.slice(0, c) + PREFIX + next.slice(c)
    lines[line - 1] = next
    changes.push({ line, old, new: next })
  }
  changes.sort((a, b) => a.line - b.line)
  return { text: lines.join('\n'), changes }
}
