// A spec's rules: its `#### Rules` blocks and its header `**Stages:**` line,
// read into { stages, blocks, rules, prose } (spec §6; plan S29's Owner decisions).
//
// Grammar (lines outside fences only, via outsideFences):
// - Stages line: a line starting `**Stages:**` before the first `## ` line,
//   a comma-separated list of stage names.
// - Block ownership: a line whose trimEnd() is `#### Rules` opens a block that
//   runs to the next heading line of any level or the end; it belongs to the
//   innermost numbered section above it (`## N.` or `### N.M`, as specSections).
// - The block's first non-blank line is `Group: <summary>`.
// - A rule header is `- **R<n> <name>** · stage: <stage> · [owner|call|builder]`.
// - The retired form is
//   `- ~~**R<n> <name>** · stage: <stage> · [<provenance>]~~ · retired <YYYY-MM-DD>: <reason>`;
//   its sub-lines are kept as clauses but never give problems.
// - A clause is `  - <When|Must|Never|Unless>: <text> (<source>; <source>)`,
//   each source `§<n>(.<m>)*`, `owner <YYYY-MM-DD>` or `study: <name>`.
// - Says is `  - Says: "<sentence>"`.
// - Any other non-blank line in a block is a block problem.
// prose is every line outside fences and outside blocks, joined and collapsed.
// No IO, never throws.

import { outsideFences } from './plan-rules.mjs'

const empty = () => ({ stages: null, blocks: [], rules: [], prose: '' })

const TOP = /^## (\d+)\.(?:\s|$)/
const SUB = /^### (\d+)\.(\d+)(?:[.\s]|$)/
const HEADING = /^#{1,6}\s/
const STAGES = /^\*\*Stages:\*\*(.*)$/
const GROUP = /^Group: (.+)$/
const LIVE = /^- \*\*R(\d+) ([^*]+?)\*\* · stage: (\S+) · \[(owner|call|builder)\]\s*$/
const RETIRED = /^- ~~\*\*R(\d+) ([^*]+?)\*\* · stage: (\S+) · \[(owner|call|builder)\]~~ · retired (\d{4}-\d{2}-\d{2}): (.+?)\s*$/
const SUBLINE = /^ {2}- (When|Must|Never|Unless|Says): (.*?)\s*$/
const SOURCES = /^(.*?)\s*\(([^()]*)\)$/
const SOURCE = /^(?:§\d+(?:\.\d+)*|owner \d{4}-\d{2}-\d{2}|study: \S.*)$/
const SAYS = /^"(.+)"$/

// Runs of whitespace (newlines included) to one space, trimmed.
export function collapse(s) {
  return typeof s === 'string' ? s.replace(/\s+/g, ' ').trim() : ''
}

const parts = (s) => s.replace(/^§/, '').split('.')

// True when outer's dot parts are a prefix of inner's ('6' within '6.4';
// '5.1' not within '5.12'; equal is within).
export function sectionWithin(outer, inner) {
  if (typeof outer !== 'string' || typeof inner !== 'string') return false
  const po = parts(outer)
  const pi = parts(inner)
  if (po.length > pi.length) return false
  return po.every((p, i) => p === pi[i])
}

function readClause(rule, kind, body, line) {
  const live = rule.retired === null
  if (kind === 'Says') {
    const m = SAYS.exec(body)
    if (m) rule.says.push(m[1])
    else if (live) rule.problems.push({ line, message: `R${rule.n}: Says must be a quoted sentence: "<sentence>"` })
    return
  }
  const m = SOURCES.exec(body)
  if (!m) {
    rule.clauses.push({ kind, text: body, sources: [], line })
    if (live) rule.problems.push({ line, message: `R${rule.n}: ${kind} clause must end with its source in parentheses` })
    return
  }
  const sources = m[2].split(';').map((s) => s.trim())
  rule.clauses.push({ kind, text: m[1], sources, line })
  const bad = sources.filter((s) => !SOURCE.test(s))
  if (live && bad.length > 0) {
    rule.problems.push({ line, message: `R${rule.n}: ${kind} clause source ${bad.map((s) => `"${s}"`).join(', ')} is not §<n>, owner <YYYY-MM-DD> or study: <name>` })
  }
}

function parse(text) {
  const out = empty()
  const proseLines = []
  let section = null
  let inHeader = true
  let block = null
  let rule = null
  let first = false
  for (const { text: t, line } of outsideFences(text)) {
    if (inHeader && t.startsWith('## ')) inHeader = false
    if (inHeader && out.stages === null) {
      const s = STAGES.exec(t)
      if (s) {
        out.stages = s[1].split(',').map((x) => x.trim()).filter((x) => x !== '')
      }
    }
    if (HEADING.test(t)) {
      block = null
      rule = null
      if (t.trimEnd() === '#### Rules') {
        block = { section, line, group: null, rules: [], problems: [] }
        out.blocks.push(block)
        first = true
        continue
      }
      const top = TOP.exec(t)
      const sub = top ? null : SUB.exec(t)
      if (top) section = top[1]
      else if (sub) section = sub[1] + '.' + sub[2]
    }
    if (block === null) {
      proseLines.push(t)
      continue
    }
    if (t.trim() === '') continue
    if (first) {
      first = false
      const g = GROUP.exec(t)
      if (g) {
        block.group = g[1].trim()
        continue
      }
      block.problems.push({ line, message: 'the first line of a rules block must be "Group: <summary>"' })
    }
    const live = LIVE.exec(t)
    const retired = live ? null : RETIRED.exec(t)
    const head = live ?? retired
    if (head) {
      const n = Number(head[1])
      rule = {
        id: 'R' + n,
        n,
        name: head[2].trim(),
        stage: head[3],
        provenance: head[4],
        section: block.section,
        retired: retired ? { date: retired[5], reason: retired[6] } : null,
        clauses: [],
        says: [],
        line,
        problems: [],
      }
      block.rules.push(rule)
      out.rules.push(rule)
      continue
    }
    const sub = SUBLINE.exec(t)
    if (sub && rule !== null) {
      readClause(rule, sub[1], sub[2], line)
      continue
    }
    block.problems.push({ line, message: `not a rule header, clause or Says line: "${t.trim()}"` })
    // An unindented line that is no form ends the current rule, so the sub-lines
    // of a malformed header are not read into the rule above it.
    if (!/^\s/.test(t)) rule = null
  }
  out.prose = collapse(proseLines.join(' '))
  return out
}

// → { stages, blocks, rules, prose } (see the header comment); non-string input
// reads as empty text.
export function parseSpecRules(specText) {
  if (typeof specText !== 'string') return empty()
  try {
    return parse(specText)
  } catch {
    return empty()
  }
}
