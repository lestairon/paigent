// Text edits of one backlog item file for backlog-write: frontmatter fields,
// ## Evidence and ## Decisions lines, and close with the parent walk-up.
// No IO, never throws: each edit returns { text } (closeTree { texts }) or
// { error }. Lines are split and joined on \n only, so every other byte stays.
import { parseItem } from './backlog-parse.mjs'
import { byChainThenId, itemChains } from './backlog-order.mjs'

const KEY = /^[a-z_]+$/
const SHA = /^[0-9a-f]{7,40}$/
const PROGRESS_LINK = /\]\([^)\s]*progress\.md\)/

export const evidenceLine = (date, text, link) => {
  const name = typeof link === 'string' && link !== '' ? link.split('/').pop() : null
  return name === null ? `- ${date} — ${text}` : `- ${date} — ${text}; [${name}](${link})`
}
export const rulingLine = (date, what, why, cost) => `- ${date} — ruling — ${what}; why: ${why}; cost if wrong: ${cost}`
export const ownerLine = (date, text) => `- ${date} — owner — ${text}`

const oneLine = (s) => typeof s === 'string' && !/[\r\n]/.test(s)

// → { end } index of the closing --- line, or { error }.
function frontmatter(lines) {
  if (lines[0] !== '---') return { error: 'no frontmatter: the file must start with ---' }
  const end = lines.indexOf('---', 1)
  if (end === -1) return { error: 'unterminated frontmatter: no closing ---' }
  return { end }
}

// → { start, end } of a "## <heading>" section (start the heading line, end
// the next "## " line or the line count), or null. Searched after the
// frontmatter, matched as backlog-parse does.
function section(lines, heading) {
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

const keyLine = (lines, end, key) => {
  for (let i = 1; i < end; i++) {
    const m = /^([a-z_]+):/.exec(lines[i])
    if (m && m[1] === key) return i
  }
  return -1
}

// set: { key: value } (in order), unset: [key]. A set key is replaced in place
// or added before the closing ---; an unset key is removed (absent: no change).
export function setFields(text, set = {}, unset = []) {
  const lines = String(text).split('\n')
  const fm = frontmatter(lines)
  if (fm.error) return { error: fm.error }
  let { end } = fm
  for (const [key, value] of Object.entries(set ?? {})) {
    if (key === 'id') return { error: 'id cannot be set' }
    if (!KEY.test(key)) return { error: `key "${key}" must match [a-z_]+` }
    if (!oneLine(value)) return { error: `the value of ${key} must be one line` }
    const line = `${key}: ${value}`
    const at = keyLine(lines, end, key)
    if (at === -1) lines.splice(end++, 0, line)
    else lines[at] = line
  }
  for (const key of unset ?? []) {
    if (key === 'id') return { error: 'id cannot be unset' }
    if (typeof key !== 'string' || !KEY.test(key)) return { error: `key "${key}" must match [a-z_]+` }
    const at = keyLine(lines, end, key)
    if (at !== -1) {
      lines.splice(at, 1)
      end--
    }
  }
  return { text: lines.join('\n') }
}

const insertAt = (lines, at, line) => {
  const out = [...lines]
  out.splice(at, 0, line)
  return { text: out.join('\n') }
}

// The line directly under the last "- " line of ## Evidence (under the heading
// when it has none).
export function addEvidence(text, line) {
  if (!oneLine(line)) return { error: 'an evidence line must be one line' }
  const lines = String(text).split('\n')
  const s = section(lines, 'Evidence')
  if (!s) return { error: 'no ## Evidence section' }
  let at = s.start
  for (let i = s.start + 1; i < s.end; i++) if (lines[i].startsWith('- ')) at = i
  return insertAt(lines, at + 1, line)
}

// "; <tail>" appended to the last ## Evidence line that links a progress.md.
export function appendEvidence(text, tail) {
  if (!oneLine(tail) || tail === '') return { error: 'the appended text must be one non-empty line' }
  const lines = String(text).split('\n')
  const s = section(lines, 'Evidence')
  if (!s) return { error: 'no ## Evidence section' }
  let at = -1
  for (let i = s.start + 1; i < s.end; i++) if (lines[i].startsWith('- ') && PROGRESS_LINK.test(lines[i])) at = i
  if (at === -1) return { error: 'no ## Evidence line links a progress.md' }
  const out = [...lines]
  out[at] = `${out[at]}; ${tail}`
  return { text: out.join('\n') }
}

// The line under the last non-blank line of ## Decisions (the heading's line
// when the section is empty).
export function addDecision(text, line) {
  if (!oneLine(line)) return { error: 'a decision line must be one line' }
  const lines = String(text).split('\n')
  const s = section(lines, 'Decisions')
  if (!s) return { error: 'no ## Decisions section' }
  let at = s.start
  for (let i = s.start + 1; i < s.end; i++) if (lines[i].trim() !== '') at = i
  return insertAt(lines, at + 1, line)
}

const closeOne = (text, sha, line) => {
  const set = setFields(text, { status: 'closed', commit: sha }, [])
  return set.error ? set : addEvidence(set.text, line)
}

// texts: Map file → item text. Closes <id> with commit <sha>, then each
// ancestor whose children are all closed after this edit, to the top.
// → { texts } (a new Map) or { error }.
export function closeTree(texts, id, sha, date) {
  if (typeof sha !== 'string' || !SHA.test(sha)) return { error: `sha "${sha}" must be a hex commit id of 7 to 40 characters` }
  const out = new Map(texts)
  const parse = () => [...out].map(([f, t]) => parseItem(t, f)).filter((it) => it.errors.length === 0)
  const find = (items, wanted) => items.find((it) => it.meta.id === wanted)
  let items = parse()
  let cur = find(items, id)
  if (!cur) return { error: `no item has id ${id}` }
  if (cur.meta.status === 'closed') return { error: `${id} is already closed` }
  const first = closeOne(out.get(cur.file), sha, evidenceLine(date, `merged to main as ${sha.slice(0, 7)} (no push); status closed`))
  if (first.error) return { error: `${cur.file}: ${first.error}` }
  out.set(cur.file, first.text)
  const seen = new Set([id])
  for (;;) {
    items = parse()
    const pid = typeof cur.meta.parent === 'string' && cur.meta.parent !== '' ? cur.meta.parent : null
    if (pid === null || seen.has(pid)) break
    seen.add(pid)
    const parent = find(items, pid)
    if (!parent || parent.meta.status === 'closed') break
    const kids = items.filter((it) => it.meta.parent === pid)
    if (kids.some((k) => k.meta.status !== 'closed')) break
    const ids = kids.sort(byChainThenId(itemChains(items), (it) => it.meta.id)).map((k) => k.meta.id)
    const r = closeOne(out.get(parent.file), sha, evidenceLine(date, `closed with its last child; children ${ids.join(', ')}`))
    if (r.error) return { error: `${parent.file}: ${r.error}` }
    out.set(parent.file, r.text)
    cur = parent
  }
  return { texts: out }
}
