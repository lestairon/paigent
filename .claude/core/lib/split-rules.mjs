// Split proposal text → parsed proposal and findings; spec text → numbered
// sections; two proposal versions → changed parts. No IO, never throws.
// Rules: docs/superpowers/plans/2026-11-24-split-during-planning.md, Task 2.
// A finding is { rule, message }. Lines inside fenced code blocks are not
// structure (outsideFences from plan-rules.mjs).

import { outsideFences } from './plan-rules.mjs'
import { DEFAULT_PATHS } from './artifact-paths.mjs'

const PART_LABELS = ['Covers', 'Depends on', 'Tasks (estimate)', 'Responsibility', 'Rule check', 'Becomes', 'Task outline']
const PART_FIELD = /^\*\*(Covers|Depends on|Tasks \(estimate\)|Responsibility|Rule check|Becomes|Task outline):\*\*\s*(.*)$/
const HEADER_FIELD = /^\*\*(Backlog item|Spec|Version|Status):\*\*\s*(.*)$/
const PART_HEADING = /^### P(\d+):\s*(.*?)\s*$/
const OUTLINE_ENTRY = /^\s*(?:[-*]|\d+\.)\s+(.+)$/
const COVERAGE_ENTRY = /^[-*]\s+§(\d+(?:\.\d+)?)\s+—\s+(.+?)\s*$/
const isBoundary = (t) => /^#{1,3}\s/.test(t)
const isH2 = (t) => /^## /.test(t)
const noTicks = (s) => s.replace(/`/g, '')

function lineCount(text) {
  return String(text).split(/\r?\n/).length
}

// → [{ id, parent }] for '## N.' and '### N.M' headings outside fences.
export function specSections(specText) {
  const out = []
  for (const { text } of outsideFences(specText ?? '')) {
    const top = /^## (\d+)\.(?:\s|$)/.exec(text)
    if (top) {
      out.push({ id: top[1], parent: null })
      continue
    }
    const sub = /^### (\d+)\.(\d+)(?:[.\s]|$)/.exec(text)
    if (sub) out.push({ id: sub[1] + '.' + sub[2], parent: sub[1] })
  }
  return out
}

function parseHeader(lines) {
  const found = {}
  for (const { text } of lines) {
    if (isH2(text)) break
    const m = HEADER_FIELD.exec(text)
    if (m && !(m[1] in found)) found[m[1]] = m[2].trim()
  }
  let backlogItem = null
  if ('Backlog item' in found) {
    const m = /^[A-Za-z0-9][A-Za-z0-9_.-]*/.exec(noTicks(found['Backlog item']).trim())
    backlogItem = m ? m[0] : ''
  }
  let spec = null
  if ('Spec' in found) {
    const token = noTicks(found.Spec).trim().split(/\s+/)[0]
    spec = token || null
  }
  const versionRaw = 'Version' in found ? found.Version : null
  const version = versionRaw !== null && /^\d+$/.test(versionRaw) && Number(versionRaw) >= 1 ? Number(versionRaw) : null
  const status = 'Status' in found ? found.Status : null
  return { backlogItem, spec, version, versionRaw, status }
}

function parseBecomes(value) {
  const v = value === undefined ? '' : noTicks(value).trim()
  if (v === '' || v === '—' || v === '-') return { kind: 'pending' }
  const dropped = /^dropped\s+—\s+(.+)$/.exec(v)
  if (dropped) return { kind: 'dropped', reason: dropped[1].trim() }
  if (/^[A-Za-z][A-Za-z0-9]*$/.test(v)) return { kind: 'item', id: v }
  return { kind: 'bad', raw: v }
}

function parseDepends(value) {
  if (value === undefined) return null
  const v = noTicks(value).trim()
  if (v.toLowerCase() === 'none') return []
  const tokens = v.split(',').map((t) => t.trim())
  const nums = []
  for (const t of tokens) {
    const m = /^P(\d+)$/.exec(t)
    if (!m) return null
    nums.push(Number(m[1]))
  }
  return nums
}

function parsePart(head, body) {
  const fields = {}
  const outline = []
  let inOutline = false
  for (const { text } of body) {
    const f = PART_FIELD.exec(text)
    if (f) {
      if (!(f[1] in fields)) fields[f[1]] = f[2].trim()
      if (f[1] === 'Task outline') inOutline = true
      continue
    }
    if (inOutline) {
      const o = OUTLINE_ENTRY.exec(text)
      if (o) outline.push(o[1].trim())
    }
  }
  const covers =
    'Covers' in fields
      ? noTicks(fields.Covers)
          .split(',')
          .map((t) => t.trim().replace(/^§/, ''))
          .filter((t) => t !== '')
      : []
  const est = fields['Tasks (estimate)']
  const estimate = est !== undefined && /^\d+$/.test(est) && Number(est) >= 1 ? Number(est) : null
  return {
    ...head,
    fields,
    covers,
    dependsOn: parseDepends(fields['Depends on']),
    estimate,
    becomes: parseBecomes(fields.Becomes),
    outline,
  }
}

function parseCoverageLine(text, line) {
  const m = COVERAGE_ENTRY.exec(text)
  if (!m) return { line, section: null, part: null, reason: null, ok: false }
  const rest = m[2]
  const p = /^P(\d+)$/.exec(rest)
  if (p) return { line, section: m[1], part: Number(p[1]), reason: null, ok: true }
  const r = /^(?:not work|out of scope)\s+—\s+(\S.*)$/.exec(rest)
  if (r) return { line, section: m[1], part: null, reason: r[1].trim(), ok: true }
  return { line, section: m[1], part: null, reason: null, ok: false }
}

// → { title, backlogItem, spec, version, versionRaw, status, headings,
//     hasContext, parts, coverage } (see the plan, Task 2).
export function parseProposal(text) {
  const src = String(text ?? '')
  const lines = outsideFences(src)
  const titleLine = lines.find(({ text: t }) => /^# (.+)$/.test(t))
  const title = titleLine ? /^# (.+)$/.exec(titleLine.text)[1] : null
  const headings = lines.filter(({ text: t }) => /^## \S/.test(t)).map(({ text: t }) => t.trim())
  const hasContext = lines.some(({ text: t }) => t.trimEnd() === '### Context')

  const parts = []
  const coverage = []
  let region = null // 'parts' | 'coverage' | null
  let current = null // { head, body }
  const closePart = (end) => {
    if (!current) return
    current.head.end = end
    parts.push(parsePart(current.head, current.body))
    current = null
  }
  for (const { text: t, line } of lines) {
    if (isBoundary(t)) {
      closePart(line)
      if (isH2(t)) region = t.trimEnd() === '## Parts' ? 'parts' : t.trimEnd() === '## Coverage' ? 'coverage' : null
      else if (region === 'coverage') region = null
      if (region === 'parts') {
        const m = PART_HEADING.exec(t)
        if (m) current = { head: { n: Number(m[1]), title: m[2], line, end: 0 }, body: [] }
      }
      continue
    }
    if (current) current.body.push({ text: t, line })
    else if (region === 'coverage' && /^[-*] /.test(t)) coverage.push(parseCoverageLine(t, line))
  }
  closePart(lineCount(src) + 1)

  return { title, ...parseHeader(lines), headings, hasContext, parts, coverage }
}

function dependencyCycles(parts) {
  const edges = new Map()
  const numbers = new Set(parts.map((p) => p.n))
  for (const p of parts) {
    const valid = (p.dependsOn ?? []).filter((d) => d !== p.n && numbers.has(d))
    edges.set(p.n, [...(edges.get(p.n) ?? []), ...valid])
  }
  const state = new Map() // n → 'open' | 'done'
  const stack = []
  const cycles = []
  const visit = (n) => {
    state.set(n, 'open')
    stack.push(n)
    for (const d of edges.get(n) ?? []) {
      if (state.get(d) === 'open') cycles.push([...stack.slice(stack.indexOf(d)), d])
      else if (!state.has(d)) visit(d)
    }
    stack.pop()
    state.set(n, 'done')
  }
  for (const n of edges.keys()) if (!state.has(n)) visit(n)
  return cycles
}

function checkCoverage(proposal, sections, srcLines, findings) {
  const ids = new Set(sections.map((s) => s.id))
  const subsOf = new Map()
  for (const s of sections) if (s.parent !== null) subsOf.set(s.parent, [...(subsOf.get(s.parent) ?? []), s.id])
  const leaves = sections.filter((s) => s.parent !== null || !subsOf.has(s.id)).map((s) => s.id)
  const partNumbers = new Set(proposal.parts.map((p) => p.n))
  const entryText = (e) => (srcLines[e.line - 1] ?? '').trim()
  const claimLabel = (e) => entryText(e).replace(/^[-*]\s+/, '')

  const claims = new Map() // leaf → [entry]
  for (const e of proposal.coverage) {
    if (!e.ok) {
      findings.push({ rule: 'coverage-line', message: 'not a coverage entry: "' + entryText(e) + '"' })
      continue
    }
    if (!ids.has(e.section)) {
      findings.push({ rule: 'coverage-unknown-section', message: '§' + e.section + ' is not a numbered section of the spec' })
      continue
    }
    if (e.part !== null && !partNumbers.has(e.part)) {
      findings.push({ rule: 'coverage-unknown-part', message: '"' + claimLabel(e) + '" names P' + e.part + ', which is not a part' })
    }
    const covered = subsOf.get(e.section) ?? [e.section]
    for (const leaf of covered) claims.set(leaf, [...(claims.get(leaf) ?? []), e])
  }
  for (const leaf of leaves) {
    const by = claims.get(leaf) ?? []
    if (by.length === 0) {
      findings.push({ rule: 'coverage-gap', message: '§' + leaf + ' is claimed by no part and not listed as not work' })
    }
  }
  for (const leaf of leaves) {
    const by = claims.get(leaf) ?? []
    if (by.length > 1) {
      findings.push({
        rule: 'coverage-overlap',
        message: '§' + leaf + ' is claimed more than once (' + by.map(claimLabel).join(', ') + ')',
      })
    }
  }
  const list = (xs) => xs.map((x) => '§' + x).join(', ')
  for (const p of proposal.parts) {
    const mapped = [...new Set(proposal.coverage.filter((e) => e.ok && e.part === p.n).map((e) => e.section))]
    const covers = [...new Set(p.covers)]
    const same = mapped.length === covers.length && mapped.every((s) => covers.includes(s))
    if (!same) {
      findings.push({
        rule: 'coverage-mismatch',
        message:
          'P' + p.n + "'s **Covers:** (" + list(covers) + ') differs from what ## Coverage maps to P' + p.n + ' (' + list(mapped) + ')',
      })
    }
  }
}

// → [{ rule, message }]. specText is the spec's text, or null when the caller
// could not read it; backlogItemExists(id) says whether the item exists.
export function checkSplit(text, { specText = null, backlogItemExists = () => true } = {}) {
  const src = String(text ?? '')
  const p = parseProposal(src)
  const findings = []
  const add = (rule, message) => findings.push({ rule, message })

  if (p.title === null) add('split-title', 'no "# <Name> Split Proposal" title')
  else if (!p.title.endsWith(' Split Proposal')) add('split-title', 'the title "' + p.title + '" does not end with " Split Proposal"')

  if (p.backlogItem === null) add('header-backlog-item', 'no **Backlog item:** line')
  else if (p.backlogItem === '') add('header-backlog-item', 'the **Backlog item:** line names no id')
  else if (!backlogItemExists(p.backlogItem)) add('backlog-item-unknown', 'backlog item ' + p.backlogItem + ' does not exist')

  if (p.spec === null) add('header-spec', 'no **Spec:** line')
  if (p.versionRaw === null) add('header-version', 'no **Version:** line')
  else if (p.version === null) add('header-version', '**Version:** "' + p.versionRaw + '" is not an integer of 1 or more')
  if (p.status !== null && p.status !== 'declined') add('header-status', '**Status:** "' + p.status + '" is not declined')

  for (const [rule, heading] of [
    ['section-why-split', '## Why split'],
    ['section-parts', '## Parts'],
    ['section-coverage', '## Coverage'],
  ]) {
    if (!p.headings.includes(heading)) add(rule, 'no ' + heading + ' section')
  }
  if (!p.hasContext) add('section-context', 'no ### Context section')

  if (p.parts.length < 2) add('parts-count', 'a split has at least 2 parts, found ' + p.parts.length)
  const wrong = p.parts.findIndex((part, i) => part.n !== i + 1)
  if (wrong !== -1) add('part-numbering', 'expected P' + (wrong + 1) + ', found P' + p.parts[wrong].n)

  for (const part of p.parts) {
    for (const label of PART_LABELS) {
      if (!(label in part.fields)) add('part-field', 'P' + part.n + ' has no **' + label + ':** line')
    }
  }
  for (const part of p.parts) {
    if ('Tasks (estimate)' in part.fields && part.estimate === null) {
      add('part-estimate', 'P' + part.n + ' **Tasks (estimate):** "' + part.fields['Tasks (estimate)'] + '" is not an integer of 1 or more')
    }
  }
  for (const part of p.parts) {
    if (part.estimate !== null && part.outline.length !== part.estimate) {
      add('part-outline', 'P' + part.n + ' estimates ' + part.estimate + ' tasks but its **Task outline:** has ' + part.outline.length)
    }
  }
  const numbers = new Set(p.parts.map((x) => x.n))
  for (const part of p.parts) {
    if (!('Depends on' in part.fields)) continue
    if (part.dependsOn === null) {
      add('part-depends', 'P' + part.n + ' **Depends on:** "' + part.fields['Depends on'] + '" is not "none" or a list like "P1, P2"')
      continue
    }
    for (const d of part.dependsOn) {
      if (d === part.n) add('part-depends', 'P' + part.n + ' depends on itself')
      else if (!numbers.has(d)) add('part-depends', 'P' + part.n + ' depends on P' + d + ', which is not a part')
    }
  }
  for (const cycle of dependencyCycles(p.parts)) {
    add('part-depends-cycle', 'parts depend on each other in a cycle: ' + cycle.map((n) => 'P' + n).join(' → '))
  }
  for (const part of p.parts) {
    if (part.becomes.kind === 'bad') {
      add('part-becomes', 'P' + part.n + ' **Becomes:** "' + part.becomes.raw + '" is not —, an item id, or "dropped — <reason>"')
    }
  }

  if (specText === null || specText === undefined) {
    add('spec-unreadable', 'cannot read the spec ' + (p.spec ?? '(no **Spec:** line)'))
  } else {
    const sections = specSections(specText)
    if (sections.length === 0) add('spec-no-sections', 'the spec ' + (p.spec ?? '') + ' has no numbered "## N." headings')
    else checkCoverage(p, sections, src.split(/\r?\n/), findings)
  }
  return findings
}

function partTexts(text) {
  const lines = String(text).split(/\r?\n/)
  return new Map(parseProposal(text).parts.map((p) => [p.n, lines.slice(p.line - 1, p.end - 1).join('\n').trimEnd()]))
}

// → Set of part numbers in currentText that are new or whose section differs
// from the same-numbered part in previousText. Empty when there is no previous.
export function changedParts(currentText, previousText) {
  const changed = new Set()
  if (previousText === null || previousText === undefined) return changed
  const before = partTexts(previousText)
  for (const [n, body] of partTexts(currentText ?? '')) {
    if (!before.has(n) || before.get(n) !== body) changed.add(n)
  }
  return changed
}

// → '<ledger>/<base>/split-v<version - 1>.md' for a '<base>-split.md'
// proposal at version ≥ 2, else null. ledger defaults to DEFAULT_PATHS.ledger.
export function previousCopyPath(proposalPath, version, ledger = DEFAULT_PATHS.ledger) {
  if (!Number.isInteger(version) || version < 2) return null
  const name = String(proposalPath ?? '').split('/').pop()
  if (!name.endsWith('-split.md')) return null
  const base = name.slice(0, -'-split.md'.length)
  if (base === '') return null
  return ledger + '/' + base + '/split-v' + (version - 1) + '.md'
}
