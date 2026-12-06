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
//
// Task 6 (Flow and Trace tabs, plain text). traceIndex also gives `cited`, a Set of every id any Rule trace
// row cites (a row with no task number included, as checkPlanTrace counts it).
// flowTab(data) -> { stages: [{ stage, pins: [id] }] | null, always: [id], unstaged: [id] }
//   live rules only; stages is null when the spec has no Stages line; a rule whose stage is 'always' is in
//   always, one whose stage is not on the Stages line (or any stage when there is no Stages line) in unstaged.
// traceTab(data, index, found) -> { planned, traced, columns: [section], rows: [{ task, cells: { [section]: [id] } }],
//   rules: [{ id, section, retired, tasks, findings, marked }] }
//   rows only when planned and traced, ordered by task; tasks and findings are counts; marked is true for a live
//   rule when planned and traced, no row cites it and no `no task` reading names it (what trace-untraced reports).
// rulesPaneData({ data, planText, reviews }) -> { scope, tabs: { rules, flow, trace }, unread }
//   scope is the text after 'scope: ' in the rules node's badge ('all rules', '§2.1, §3', 'all rules (part not found)'),
//   null when data is not a stepRules result; unread is the list of review files that could not be read.
// rulesText(pane) / ruleText(rulePane) -> the plain-text form --pane prints: sections Rules, Flow, Trace, one line per row.

import { readReview } from './unit-record.mjs'
import { planReadings, planTrace } from '../../core/lib/plan-trace.mjs'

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
  const empty = () => ({ planned: false, traced: false, rows: [], byRule: new Map(), readings: new Map(), cited: new Set() })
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
    const cited = new Set(trace.rows.flatMap((r) => r.ids))
    return { planned: true, traced: trace.present, rows, byRule, readings, cited }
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

function dataGroups(data) {
  return isObj(data) && Array.isArray(data.groups) ? data.groups.filter(isObj) : []
}

function dataRules(data) {
  return dataGroups(data).flatMap((g) => (Array.isArray(g.rules) ? g.rules.filter(isObj) : []))
}

export function flowTab(data) {
  const out = { stages: null, always: [], unstaged: [] }
  try {
    const listed = isObj(data) && Array.isArray(data.stages) ? data.stages.filter((s) => typeof s === 'string') : null
    if (listed) out.stages = listed.map((stage) => ({ stage, pins: [] }))
    for (const r of dataRules(data)) {
      if (isObj(r.retired)) continue
      const box = out.stages?.find((b) => b.stage === r.stage)
      if (r.stage === 'always') out.always.push(r.id)
      else if (box) box.pins.push(r.id)
      else out.unstaged.push(r.id)
    }
    return out
  } catch {
    return { stages: null, always: [], unstaged: [] }
  }
}

export function traceTab(data, index, found) {
  const empty = { planned: false, traced: false, columns: [], rows: [], rules: [] }
  try {
    const groups = dataGroups(data)
    const planned = index?.planned === true
    const traced = planned && index?.traced === true
    const columns = groups.map((g) => g.section)
    const sectionOf = new Map()
    for (const g of groups) for (const r of Array.isArray(g.rules) ? g.rules.filter(isObj) : []) sectionOf.set(r.id, g.section)
    const rows = []
    if (traced && Array.isArray(index.rows)) {
      for (const row of [...index.rows].sort((a, b) => a.task - b.task)) {
        const cells = {}
        for (const id of row.ids) {
          const section = sectionOf.get(id)
          if (section === undefined) continue
          if (!cells[section]) cells[section] = []
          cells[section].push(id)
        }
        rows.push({ task: row.task, cells })
      }
    }
    const cited = index?.cited instanceof Set ? index.cited : new Set()
    const readings = index?.readings instanceof Map ? index.readings : new Map()
    const all = Array.isArray(found?.findings) ? found.findings : []
    const rules = dataRules(data).map((r) => {
      const retired = retiredOf(r)
      const noTask = (readings.get(r.id) ?? []).some((x) => x.kind === 'no task')
      return {
        id: r.id,
        section: sectionOf.get(r.id),
        retired,
        tasks: (index?.byRule instanceof Map ? (index.byRule.get(r.id) ?? []) : []).length,
        findings: all.filter((f) => f.ruleId === r.id).length,
        marked: traced && retired === null && !cited.has(r.id) && !noTask,
      }
    })
    return { planned, traced, columns, rows, rules }
  } catch {
    return empty
  }
}

function scopeText(data) {
  if (!isObj(data)) return null
  if (data.scope === 'covers' && Array.isArray(data.covers)) return data.covers.map((c) => '§' + c).join(', ')
  if (data.scope === 'not-found') return 'all rules (part not found)'
  return 'all rules'
}

export function rulesPaneData(arg) {
  try {
    const { data, planText, reviews } = isObj(arg) ? arg : {}
    const found = ruleFindings(reviews)
    const index = traceIndex(planText)
    return {
      scope: scopeText(data),
      tabs: { rules: rulesTab(data), flow: flowTab(data), trace: traceTab(data, index, found) },
      unread: found.unread,
    }
  } catch {
    return { scope: null, tabs: { rules: { groups: [] }, flow: { stages: null, always: [], unstaged: [] }, trace: { planned: false, traced: false, columns: [], rows: [], rules: [] } }, unread: [] }
  }
}

const list = (ids) => (Array.isArray(ids) && ids.length > 0 ? ids.join(', ') : 'none')
const retiredText = (r) => (isObj(r) ? `retired ${r.date}: ${r.reason}` : '')

export function rulesText(pane) {
  try {
    if (!isObj(pane) || !isObj(pane.tabs)) return 'Rules\n  none\n'
    const { rules, flow, trace } = pane.tabs
    const out = ['Rules']
    if (typeof pane.scope === 'string') out.push('scope: ' + pane.scope)
    const groups = Array.isArray(rules?.groups) ? rules.groups : []
    if (groups.length === 0) out.push('  none')
    for (const g of groups) {
      out.push(`§${g.section} ${g.title}${g.summary ? ' — ' + g.summary : ''}`)
      for (const r of Array.isArray(g.rules) ? g.rules : []) {
        out.push(`  ${r.id} ${r.name} [${r.provenance}]${r.retired ? ' (' + retiredText(r.retired) + ')' : ''}`)
      }
    }
    out.push('', 'Flow')
    if (isObj(flow) && Array.isArray(flow.stages)) {
      for (const b of flow.stages) out.push(`${b.stage}: ${list(b.pins)}`)
    } else {
      out.push('no Stages line')
    }
    out.push(`always holds: ${list(flow?.always)}`)
    out.push(`not on the Stages line: ${list(flow?.unstaged)}`)
    out.push('', 'Trace')
    if (!isObj(trace) || trace.planned !== true) {
      out.push('no plan yet: rules only')
    } else if (trace.traced !== true) {
      out.push('the plan has no Rule trace')
    } else {
      for (const row of trace.rows) {
        const cells = trace.columns.filter((c) => row.cells[c]).map((c) => `§${c} ${row.cells[c].join(', ')}`)
        out.push(`task ${row.task}: ${cells.length > 0 ? cells.join('; ') : 'none'}`)
      }
    }
    for (const r of isObj(trace) && Array.isArray(trace.rules) ? trace.rules : []) {
      out.push(`${r.id}${r.marked ? ' (untraced)' : ''}${r.retired ? ' (retired)' : ''}: ${r.tasks} tasks, ${r.findings} findings`)
    }
    for (const f of Array.isArray(pane.unread) ? pane.unread : []) out.push('not read: ' + f)
    return out.join('\n') + '\n'
  } catch {
    return 'Rules\n  none\n'
  }
}

export function ruleText(p) {
  try {
    if (!isObj(p) || typeof p.id !== 'string') return 'none\n'
    const out = [`${p.id} ${p.name} [${p.provenance}]`]
    if (typeof p.stage === 'string') out.push('stage: ' + p.stage)
    if (p.retired) out.push(retiredText(p.retired))
    for (const c of Array.isArray(p.clauses) ? p.clauses : []) {
      const src = (Array.isArray(c.sources) ? c.sources : []).map((s) => s.text).join('; ')
      out.push(`${c.kind}: ${c.text}${src ? ' (' + src + ')' : ''}`)
    }
    if (p.says) out.push(`Says: "${p.says}"`)
    out.push('tasks: ' + (Array.isArray(p.tasks) && p.tasks.length > 0 ? p.tasks.join(', ') : 'none'))
    for (const r of Array.isArray(p.readings) ? p.readings : []) out.push(`${r.kind}: ${r.text}`)
    for (const f of Array.isArray(p.findings) ? p.findings : []) out.push(`finding: ${f.severity} ${f.text} (check: ${f.check}, ${f.file})`)
    for (const u of Array.isArray(p.unread) ? p.unread : []) out.push('not read: ' + u)
    return out.join('\n') + '\n'
  } catch {
    return 'none\n'
  }
}
