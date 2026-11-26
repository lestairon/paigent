// The data behind the rules pane (spec §7.3, plan S30 Task 5): review findings by rule, a plan's
// trace by rule, the Rules tab and a rule's or group's pane. Pure: no IO, never throws on any input.
//
// Finding grammar (matches lib/ledger-measures.mjs, which this file does not edit): a review
// finding names its rule with `rule: R<n>` or `rule: none` (/\brule:\s*(R\d+|none)\b/), the form
// the reviewer writes: `- <finding> — rule: R3 — check: soft`. readReview strips only the trailing
// `check:` tag, so the rule tag is the end of the text; ruleFindings removes it from `text`. A
// finding with no rule tag is not counted. `rule: none` is kept, with ruleId 'none'.
//
// The "not read" rule: a review that readReview could not read as a whole (read: false, e.g. no
// `## Findings` block or a line it does not recognise) goes to `unread`, so the pane says the
// counts may be short instead of showing a clean zero. Its recognised findings still count.
//
// ruleFindings(reviews [{ file, text }]) -> { findings: [{ ruleId, severity, check, text, file }], unread: [file] }
// traceIndex(planText) -> { planned, traced, rows: [{ task, ids }], byRule: Map<id, task[]>, readings: Map<id, [{ kind, text }]> }
//   planned: the plan text exists; traced: it has a `### Rule trace` section. Rows with no task number are left out.
// rulesTab(data, index, found) -> { groups: [{ section, title, summary, rules: [{ id, name, provenance, retired }] }] }
//   data: a stepRules result; retired is { date, reason } or null, as in a rule.
// rulePane(rule, { specPath, index, found }) -> { id, name, provenance, stage, retired, clauses, says, tasks,
//   readings, findings, unread } (null for no rule); a source starting § links to specPath, any other source has link null;
//   unread is every unread review (they could hold findings for any rule).
// groupPane(group, ctx) -> { section, title, summary, rules: [rulePane] }

import { readReview } from './unit-record.mjs'
import { planReadings, planTrace } from './plan-trace.mjs'

const RULE_TAG = /\brule:\s*(R\d+|none)\b/
const TRAILING_TAG = /\s*—\s*rule:\s*(?:R\d+|none)\b\s*$/

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

function untag(text) {
  const cut = text.replace(TRAILING_TAG, '')
  if (cut !== text) return cut.trim()
  return text.replace(RULE_TAG, '').replace(/\s+—\s*$/, '').trim()
}

export function ruleFindings(reviews) {
  const out = { findings: [], unread: [] }
  try {
    if (!Array.isArray(reviews)) return out
    for (const r of reviews) {
      if (!isObj(r) || typeof r.text !== 'string') continue
      const review = readReview(r.text)
      if (!review.read) out.unread.push(r.file)
      for (const f of review.findings) {
        const m = RULE_TAG.exec(f.text)
        if (!m) continue
        out.findings.push({ ruleId: m[1], severity: f.severity, check: f.check, text: untag(f.text), file: r.file })
      }
    }
    return out
  } catch {
    return { findings: [], unread: [] }
  }
}

export function traceIndex(planText) {
  const empty = () => ({ planned: false, traced: false, rows: [], byRule: new Map(), readings: new Map() })
  try {
    if (typeof planText !== 'string') return empty()
    const trace = planTrace(planText)
    const rows = trace.rows.filter((r) => r.task !== null).map((r) => ({ task: r.task, ids: [...r.ids] }))
    const byRule = new Map()
    for (const { task, ids } of rows) {
      for (const id of ids) {
        const list = byRule.get(id) ?? []
        if (!list.includes(task)) list.push(task)
        byRule.set(id, list)
      }
    }
    for (const list of byRule.values()) list.sort((a, b) => a - b)
    const readings = new Map()
    for (const l of planReadings(planText).lines) {
      const list = readings.get(l.id) ?? []
      list.push({ kind: l.kind, text: l.text })
      readings.set(l.id, list)
    }
    return { planned: true, traced: trace.present, rows, byRule, readings }
  } catch {
    return empty()
  }
}

const retiredOf = (r) => (isObj(r.retired) ? { date: r.retired.date, reason: r.retired.reason } : null)

export function rulesTab(data) {
  try {
    if (!isObj(data) || !Array.isArray(data.groups)) return { groups: [] }
    const groups = []
    for (const g of data.groups) {
      if (!isObj(g)) continue
      const rules = (Array.isArray(g.rules) ? g.rules : []).filter(isObj).map((r) => ({
        id: r.id,
        name: r.name,
        provenance: r.provenance,
        retired: retiredOf(r),
      }))
      groups.push({ section: g.section, title: g.title, summary: g.summary ?? null, rules })
    }
    return { groups }
  } catch {
    return { groups: [] }
  }
}

function source(text, specPath) {
  const link = text.startsWith('§') && typeof specPath === 'string' && specPath !== '' ? { path: specPath } : null
  return { text, link }
}

export function rulePane(rule, ctx) {
  try {
    if (!isObj(rule) || typeof rule.id !== 'string') return null
    const { specPath, index, found } = isObj(ctx) ? ctx : {}
    const clauses = (Array.isArray(rule.clauses) ? rule.clauses : []).map((c) => ({
      kind: c.kind,
      text: c.text,
      sources: (Array.isArray(c.sources) ? c.sources : []).map((s) => source(String(s), specPath)),
    }))
    const tasks = index?.byRule instanceof Map ? (index.byRule.get(rule.id) ?? []) : []
    const readings = index?.readings instanceof Map ? (index.readings.get(rule.id) ?? []) : []
    const all = Array.isArray(found?.findings) ? found.findings : []
    return {
      id: rule.id,
      name: rule.name,
      provenance: rule.provenance,
      stage: rule.stage,
      retired: retiredOf(rule),
      clauses,
      says: Array.isArray(rule.says) && rule.says.length > 0 ? rule.says[0] : null,
      tasks: [...tasks],
      readings: readings.map((r) => ({ kind: r.kind, text: r.text })),
      findings: all
        .filter((f) => f.ruleId === rule.id)
        .map((f) => ({ severity: f.severity, check: f.check, text: f.text, file: f.file })),
      unread: Array.isArray(found?.unread) ? [...found.unread] : [],
    }
  } catch {
    return null
  }
}

export function groupPane(group, ctx) {
  try {
    if (!isObj(group)) return null
    const rules = (Array.isArray(group.rules) ? group.rules : []).map((r) => rulePane(r, ctx)).filter((p) => p !== null)
    return { section: group.section, title: group.title, summary: group.summary ?? null, rules }
  } catch {
    return null
  }
}
