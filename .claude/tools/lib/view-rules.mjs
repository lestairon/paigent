// A step's rules for the backlog view (spec §7.1, plan S30 Task 2): its scoped rules and the tree
// nodes for them. Pure: no IO, never throws on any input.
//
// stepRules({ specText, specPath, covers }) -> null, or { specPath, stages, scope, groups, rules }.
//   covers: an array of covered section ids (scope 'covers'), null (scope 'all'), or the string
//   'not-found' (scope 'not-found', every rule kept: the part of a child step could not be found,
//   the same fallback as validate-plan). A rules block is kept when its section is within a covered
//   section (sectionWithin: §5.1 does not contain §5.12), with all its rules, live and retired.
//   null when the spec has no rules block or nothing is in scope. A group is
//   { section, title, summary, rules }; title comes from sectionTitles ('§<section>' when absent),
//   summary is the block's Group: text (null when absent).
// sectionTitles(specText) -> Map<section, title> from '## N. Title' and '### N.M Title' lines
//   outside fences.
// rulesNodes({ stepId, root, data, schema, kinds }) -> { node, infos } for the 'rules' node of a
//   stepRules result. Ids: '<step>/rules' (the rules node), '<step>/rules/<section>' (a group,
//   section without §, e.g. S1/rules/2.1), '<step>/rules/R<n>' (a rule). Rule nodes have status
//   'live' or 'retired'. The rules node's badges: '<k> rules' (live count), '<j> retired' when
//   there are retired ones, and 'scope: §a, §b' (covers) or 'scope: all rules (part not found)'
//   (not-found). Nodes have statusFrom 'spec' and cost null; display comes from statusDisplay.
//   kinds is { rules, group, rule } (the schema's kind names). infos maps each id to
//   { id, kind, root, stepId, spec } plus section (a group) or ruleId (a rule).

import { outsideFences } from '../../core/lib/plan-rules.mjs'
import { parseSpecRules, sectionWithin } from '../../core/lib/spec-rules.mjs'
import { statusDisplay } from './view-schema.mjs'

const TOP = /^## (\d+)\.\s+(.*)$/
const SUB = /^### (\d+\.\d+)\.?\s+(.*)$/

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

export function sectionTitles(specText) {
  const out = new Map()
  try {
    if (typeof specText !== 'string') return out
    for (const { text } of outsideFences(specText)) {
      const m = TOP.exec(text) ?? SUB.exec(text)
      if (m && !out.has(m[1])) out.set(m[1], m[2].trim())
    }
  } catch {
    return new Map()
  }
  return out
}

function inScope(section, covers) {
  if (!Array.isArray(covers)) return true
  return typeof section === 'string' && covers.some((c) => sectionWithin(c, section))
}

export function stepRules(arg) {
  try {
    const { specText, specPath, covers } = isObj(arg) ? arg : {}
    const { stages, blocks } = parseSpecRules(specText)
    if (blocks.length === 0) return null
    const scope = Array.isArray(covers) ? 'covers' : covers === 'not-found' ? 'not-found' : 'all'
    const titles = sectionTitles(specText)
    const groups = []
    for (const b of blocks) {
      if (scope === 'covers' && !inScope(b.section, covers)) continue
      const section = b.section
      groups.push({
        section,
        title: titles.get(section) ?? '§' + section,
        summary: typeof b.group === 'string' ? b.group : null,
        rules: b.rules,
      })
    }
    const rules = groups.flatMap((g) => g.rules)
    if (rules.length === 0) return null
    return { specPath: typeof specPath === 'string' ? specPath : null, stages, scope, groups, rules, covers: scope === 'covers' ? [...covers] : null }
  } catch {
    return null
  }
}

export function rulesNodes(arg) {
  try {
    const { stepId, root, data, schema, kinds } = isObj(arg) ? arg : {}
    if (typeof stepId !== 'string' || !isObj(data) || !Array.isArray(data.groups) || !isObj(kinds)) return null
    const spec = data.specPath ?? null
    const rootId = stepId + '/rules'
    const infos = new Map()
    const mk = (id, kind, title, status, badges, children) => ({
      id,
      kind,
      title,
      status,
      display: statusDisplay(schema, kind, status),
      badges,
      cost: null,
      statusFrom: 'spec',
      children,
    })
    const groups = []
    let live = 0
    let retired = 0
    for (const g of data.groups) {
      const gid = rootId + '/' + g.section
      infos.set(gid, { id: gid, kind: kinds.group, root, stepId, spec, section: g.section })
      const rules = []
      for (const r of g.rules) {
        const rid = rootId + '/' + r.id
        const isRetired = r.retired !== null && r.retired !== undefined
        if (isRetired) retired++
        else live++
        infos.set(rid, { id: rid, kind: kinds.rule, root, stepId, spec, ruleId: r.id })
        const badges = [{ type: 'provenance', text: '[' + r.provenance + ']' }]
        if (typeof r.stage === 'string') badges.push({ type: 'stage', text: 'stage: ' + r.stage })
        rules.push(mk(rid, kinds.rule, r.id + ' ' + r.name, isRetired ? 'retired' : 'live', badges, []))
      }
      groups.push(mk(gid, kinds.group, '§' + g.section + ' ' + g.title, 'group', [], rules))
    }
    const badges = [{ type: 'rules', text: live + ' rules' }]
    if (retired > 0) badges.push({ type: 'rules', text: retired + ' retired' })
    if (data.scope === 'covers' && Array.isArray(data.covers)) {
      badges.push({ type: 'scope', text: 'scope: ' + data.covers.map((c) => '§' + c).join(', ') })
    } else if (data.scope === 'not-found') {
      badges.push({ type: 'scope', text: 'scope: all rules (part not found)' })
    }
    infos.set(rootId, { id: rootId, kind: kinds.rules, root, stepId, spec })
    return { node: mk(rootId, kinds.rules, 'Rules', 'rules', badges, groups), infos }
  } catch {
    return null
  }
}
