// Context pack for a child step's planner: the part, the decisions, the spec sections it covers
// and the always-binding ones pasted whole, the other headings, the proposal's ### Context and the
// closed siblings' summaries and files. Written for plan 2026-11-26-read-ahead (S28, review D7).
// Pure: no IO, never throws; a non-string input reads as ''.

import { outsideFences } from '../../core/lib/plan-rules.mjs'
import { specSections, parseProposal } from '../../core/lib/split-rules.mjs'
import { readSummary } from '../../core/lib/ledger-blocks.mjs'
import { planFiles } from '../../core/lib/plan-deferred.mjs'

const str = (v) => (typeof v === 'string' ? v : '')
const SUMMARY_KEYS = ['did', 'found', 'differs', 'open', 'safe']

function trimBlankEdges(lines) {
  let a = 0
  let b = lines.length
  while (a < b && lines[a].trim() === '') a++
  while (b > a && lines[b - 1].trim() === '') b--
  return lines.slice(a, b)
}

// Heading lines outside fences: [{ level, id, title, line }]; id is null for an unnumbered heading.
function specHeadings(specText) {
  const out = []
  for (const { text, line } of outsideFences(specText)) {
    const h = /^(#{1,6})\s+(.*?)\s*$/.exec(text)
    if (!h) continue
    const level = h[1].length
    let id = null
    let title = h[2]
    const top = level === 2 ? /^(\d+)\.(?:\s+(.*))?$/.exec(h[2]) : null
    const sub = level === 3 ? /^(\d+\.\d+)\.?(?:\s+(.*))?$/.exec(h[2]) : null
    const m = top ?? sub
    if (m) {
      id = m[1]
      title = (m[2] ?? '').trim()
    }
    out.push({ level, id, title, line })
  }
  return out
}

// The section's text from its heading line to the line before the next heading of the same or a
// higher level outside fences, or null when the id has no heading.
export function specSectionText(specText, id) {
  try {
    const src = str(specText)
    const want = str(id)
    if (want === '') return null
    const heads = specHeadings(src)
    const i = heads.findIndex((h) => h.id === want && h.level === (want.includes('.') ? 3 : 2))
    if (i === -1) return null
    const level = heads[i].level
    const next = heads.slice(i + 1).find((h) => h.level <= level)
    const lines = src.split(/\r?\n/)
    const end = next ? next.line - 1 : lines.length
    return lines.slice(heads[i].line - 1, end).join('\n')
  } catch {
    return null
  }
}

// The lines of the item's ## Decisions section (to the next ## ), trimmed of blank edges, or [].
export function decisionsOf(itemText) {
  try {
    const lines = str(itemText).split(/\r?\n/)
    const start = lines.findIndex((l) => l.trimEnd() === '## Decisions')
    if (start === -1) return []
    const rest = lines.slice(start + 1)
    const stop = rest.findIndex((l) => l.startsWith('## '))
    return trimBlankEdges(stop === -1 ? rest : rest.slice(0, stop))
  } catch {
    return []
  }
}

// The body of the proposal's ### Context, to the next level 1-3 heading outside fences.
function proposalContext(text) {
  const src = str(text)
  const outside = outsideFences(src)
  const start = outside.find(({ text: t }) => t.trimEnd() === '### Context')
  if (!start) return []
  const next = outside.find(({ text: t, line }) => line > start.line && /^#{1,3}\s/.test(t))
  const lines = src.split(/\r?\n/)
  return trimBlankEdges(lines.slice(start.line, next ? next.line - 1 : lines.length))
}

function siblingLines(s) {
  const o = s !== null && typeof s === 'object' ? s : {}
  const out = ['### ' + str(o.id) + ': ' + str(o.title), 'plan: ' + (str(o.plan) || 'none')]
  const summary = typeof o.progressText === 'string' ? readSummary(o.progressText) : null
  if (summary === null) out.push('summary: not recorded')
  else for (const k of SUMMARY_KEYS) out.push(k + ': ' + (summary[k] ?? 'not recorded'))
  const files = typeof o.planText === 'string' ? planFiles(o.planText) : []
  out.push('files: ' + (files.length ? files.map((f) => '`' + f + '`').join(', ') : 'none'))
  return out
}

function build({ itemId, itemText, parentId, parentText, proposalPath, proposalText, specPath, specText, siblings }) {
  const id = str(itemId)
  const parent = str(parentId)
  const spec = str(specText)
  const proposal = parseProposal(str(proposalText))
  const part = proposal.parts.find((p) => p.becomes && p.becomes.kind === 'item' && p.becomes.id === id)
  if (!part) return { ok: false, reason: 'no part becomes ' + id }

  const sections = specSections(spec)
  const ids = [...new Set(sections.map((s) => s.id))]
  const heads = specHeadings(spec).filter((h) => h.id !== null)
  const titleOf = (sid) => (heads.find((h) => h.id === sid) ?? { title: '' }).title
  const constraints = heads.filter((h) => /constraints/i.test(h.title)).map((h) => h.id)
  const wanted = new Set([...part.covers, ...constraints])
  // A sub-section whose top-level section is pasted is pasted with it, once.
  const pasted = ids.filter((sid) => {
    if (!wanted.has(sid)) return false
    const s = sections.find((x) => x.id === sid)
    return !(s.parent !== null && wanted.has(s.parent))
  })
  const inPasted = (s) => pasted.includes(s.id) || (s.parent !== null && pasted.includes(s.parent))
  const missing = part.covers.filter((c) => !ids.includes(c))

  const out = []
  out.push('# Context pack: ' + id + ' (' + parent + ' P' + part.n + ')')
  out.push('Pasted spec sections: ' + (pasted.length ? pasted.map((s) => '§' + s).join(', ') : 'none'))
  out.push('')
  out.push('## Part')
  out.push('')
  out.push('P' + part.n + ': ' + part.title)
  out.push('Proposal: ' + (str(proposalPath) || 'not given'))
  for (const label of ['Covers', 'Depends on', 'Responsibility', 'Rule check']) {
    out.push('**' + label + ':** ' + (part.fields[label] ?? 'not given'))
  }
  out.push('**Task outline:**')
  if (part.outline.length) for (const e of part.outline) out.push('- ' + e)
  else out.push('- none')
  for (const [who, text] of [[id, itemText], [parent, parentText]]) {
    out.push('')
    out.push('## Decisions (' + who + ')')
    out.push('')
    const d = decisionsOf(text)
    if (d.length) out.push(...d)
    else out.push('- none')
  }
  out.push('')
  out.push('## Spec sections')
  for (const sid of pasted) {
    out.push('')
    out.push(...trimBlankEdges(String(specSectionText(spec, sid) ?? '').split('\n')))
  }
  if (pasted.length === 0) {
    out.push('')
    out.push('- none')
  }
  if (missing.length) {
    out.push('')
    for (const m of missing) out.push('- §' + m + ': not a numbered section of the spec')
  }
  out.push('')
  out.push('## Other spec sections')
  out.push('')
  const others = sections.filter((s, i) => !inPasted(s) && ids.indexOf(s.id) === sections.findIndex((x) => x.id === s.id) && sections.findIndex((x) => x.id === s.id) === i)
  if (others.length) for (const s of others) out.push('- §' + s.id + ' ' + titleOf(s.id))
  else out.push('- none')
  out.push('')
  out.push('## Proposal context')
  out.push('')
  const ctx = proposalContext(proposalText)
  if (ctx.length) out.push(...ctx)
  else out.push('- none')
  out.push('')
  out.push('## Closed siblings')
  out.push('')
  const sibs = Array.isArray(siblings) ? siblings : []
  if (sibs.length === 0) out.push('- none')
  sibs.forEach((s, i) => {
    if (i > 0) out.push('')
    out.push(...siblingLines(s))
  })
  out.push('')
  out.push('Read this pack first; open the spec (' + (str(specPath) || 'not given') + ') or a sibling plan only for what it does not carry.')
  return { ok: true, text: out.join('\n') + '\n' }
}

// → { ok: true, text } or { ok: false, reason }. siblings: [{ id, title, plan, progressText,
// planText }] in run order; progressText and planText may be null.
export function buildContextPack(input) {
  try {
    return build(input !== null && typeof input === 'object' ? input : {})
  } catch (e) {
    return { ok: false, reason: 'pack not built: ' + str(e && e.message) }
  }
}
