// The backlog view's HTTP handler: the page's three static files and the
// read-only JSON API (/api/tree, /api/node, /api/file). Reads the snapshot,
// the static files, and repo files (items, plans, ledgers, reviews, reports)
// only through resolveServable's real path, and runs git.mjs's read-only
// numstat log for the unit pane (memoised per handler by root and range);
// writes nothing. In /api/node a node whose kind is in schema.unit.kinds gains
// unit: { key, alias, rows }; a part alias id answers with its item's pane under
// the requested id, see resolveNode. A Deferred record node answers with the record's fields and
// links to the item that found it and its from file; a group (or the Deferred node) with its record
// count; an item's unit pane lists its own records in the deferred row.
// A rules, rule-group or rule node (spec §7.3) answers with the step, spec and scope in its header,
// links to the spec and (when servable) the plan, and rules: { kind: 'rules' | 'group' | 'rule', pane }
// (rulesOf). The step's plan: and every *review.md in its progress directory are read per request
// through softRead; the rule data itself is the snapshot's specRules.
// /api/now lists the steps in flight for Now (S49), reading each one's plan and progress.md through
// softRead and running no git.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { backtickPaths } from '../../core/lib/backlog-parse.mjs'
import { planTasks } from '../../core/lib/plan-rules.mjs'
import { parseProposal } from '../../core/lib/split-rules.mjs'
import { bodyOf, renderFile, renderMarkdown } from '../lib/view-markdown.mjs'
import { allowedTop, linkCandidates, normaliseRel, resolveServable as resolveAny } from '../lib/view-paths.mjs'
import { DEFAULT_PATHS } from '../../core/lib/artifact-paths.mjs'
import { statusDisplay } from '../lib/view-schema.mjs'
import { readLedger } from '../../core/lib/view-ledger.mjs'
import { rollUp, stepRung, taskRung, TASK_RUNGS } from '../lib/unit-ladder.mjs'
import { carriedMinors, decisionsFor, fixRanges, itemSections, readReview, readSummary, taskRanges, taskSummary, whyOf } from '../lib/unit-record.mjs'
import { attributeCommits, changedOf, mergeChecked, parseNumstat, stepRange } from '../lib/unit-changed.mjs'
import { fixLines, historyOf, ladderOf, nowOf, paneRows, safeOf } from '../lib/unit-pane.mjs'
import { groupPane, ruleFindings, rulePane, rulesPaneData, traceIndex } from '../lib/rules-pane.mjs'
import { logNumstat } from './git.mjs'

const HEADERS = {
  'Content-Security-Policy':
    "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
}
const STATIC = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
}
const LABELS = { spec: 'spec', plan: 'plan', evidence: 'evidence', backticks: 'mentioned', ledger: 'ledger', proposal: 'split proposal', item: 'found by', from: 'from' }
const SCHEME = /^[a-z][a-z0-9+.-]*:/i

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function send(res, status, type, body) {
  res.writeHead(status, { ...HEADERS, 'Content-Type': type })
  res.end(body)
}
// A root's ledger directory and servable tops, from the snapshot's paths (defaults when absent).
const ledgerOf = (snap, rootKey) => snap.paths?.[rootKey]?.ledger ?? DEFAULT_PATHS.ledger
const topsOf = (paths, rootKey) => allowedTop(paths?.[rootKey] ?? DEFAULT_PATHS)
const resolveIn = (snap, rootKey, rel) => resolveAny(snap.roots, rootKey, rel, undefined, topsOf(snap.paths, rootKey))

const sendJson = (res, status, obj) => send(res, status, 'application/json; charset=utf-8', JSON.stringify(obj))

function readOrFail(snap, rootKey, rel) {
  const r = resolveIn(snap, rootKey, rel)
  if (!r.ok) throw new HttpError(r.status, r.reason)
  return readFileSync(r.real, 'utf8')
}

function treeBody(state, schema, since) {
  const snap = state.current()
  if (since === snap.version) return { version: snap.version, unchanged: true }
  const statuses = {}
  for (const [kind, k] of Object.entries(schema.kinds)) {
    statuses[kind] = {}
    for (const status of Object.keys(k.statuses)) statuses[kind][status] = statusDisplay(schema, kind, status)
  }
  return { version: snap.version, statuses, roots: snap.tree }
}

// The steps in flight (a step node with a flight badge), depth-first in tree order, each once, with
// what nowOf reads: the plan's tasks, the first ledger directory's progress.md, the ledger names.
function nowSteps(snap) {
  const out = []
  const seen = new Set()
  const walk = (nodes) => {
    for (const node of Array.isArray(nodes) ? nodes : []) {
      if (node === null || typeof node !== 'object') continue
      const flight = node.kind === 'step' && Array.isArray(node.badges) && node.badges.some((b) => b?.type === 'flight')
      if (flight && !seen.has(node.id)) {
        seen.add(node.id)
        const id = node.id
        const info = snap.nodes.get(id)
        const meta = info?.item?.meta ?? {}
        const planText = info && typeof meta.plan === 'string' && meta.plan !== '' ? softRead(snap, info.root, meta.plan) : null
        const dir = (snap.ledgerDirs?.get(id) ?? [])[0]
        const progress = info && typeof dir === 'string' ? softRead(snap, info.root, `${ledgerOf(snap, info.root)}/${dir}/progress.md`) : null
        out.push({
          id,
          title: meta.title ?? node.title,
          status: meta.status,
          split: meta.split,
          tasks: planText === null ? null : planTasks(planText),
          ledger: progress === null ? null : readLedger(progress),
          names: snap.ledgerFiles?.get(id) ?? [],
        })
      }
      walk(node.children)
    }
  }
  walk(snap.tree)
  return out
}

function nowBody(state) {
  return nowOf(nowSteps(state.current()))
}

const ledgerPaths = (snap, stepId) =>
  (snap.ledgerDirs.get(stepId) ?? []).map((d) => `${ledgerOf(snap, snap.nodes.get(stepId)?.root ?? 'main')}/${d}/progress.md`)

function linksOf(snap, rootKey, entries) {
  const seen = new Set()
  const out = []
  for (const [type, paths] of entries) {
    for (const p of paths) {
      if (typeof p !== 'string' || seen.has(p)) continue
      seen.add(p)
      out.push({ label: LABELS[type], root: rootKey, path: p, servable: resolveIn(snap, rootKey, p).ok })
    }
  }
  return out
}

function itemPane(snap, schema, info) {
  const { item, root } = info
  const meta = item.meta ?? {}
  const text = readOrFail(snap, root, item.file)
  const body = bodyOf(text)
  const sources = {
    spec: () => [meta.spec],
    plan: () => [meta.plan],
    evidence: () =>
      item.evidence.flatMap((e) => e.links).filter((l) => !SCHEME.test(l) && !l.startsWith('#')).map(normaliseRel).filter((l) => l !== null),
    backticks: () => backtickPaths(body),
    ledger: () => ledgerPaths(snap, meta.id),
  }
  const types = (schema.links[info.kind] ?? []).filter((t) => Object.hasOwn(sources, t))
  return {
    id: info.id,
    kind: info.kind,
    title: meta.title ?? info.id,
    status: meta.status ?? null,
    root,
    file: item.file,
    header: Object.entries(meta).map(([k, v]) => [k, Array.isArray(v) ? v.join(', ') : String(v)]),
    errors: item.errors,
    badges: badgesOf(snap.tree, info.id),
    bodyHtml: renderMarkdown(body),
    links: linksOf(snap, root, types.map((t) => [t, sources[t]()])),
  }
}

function taskPane(snap, info) {
  const text = readOrFail(snap, info.root, info.plan)
  const task = planTasks(text).find((t) => t.n === info.n)
  if (!task) throw new HttpError(404, 'task not in plan')
  const section = text.split(/\r?\n/).slice(task.line - 1, task.end - 1).join('\n')
  return {
    id: info.id,
    kind: info.kind,
    title: info.title,
    status: statusOf(snap.tree, info.id),
    root: info.root,
    file: info.plan,
    header: [['step', info.stepId], ['plan', info.plan]],
    errors: [],
    badges: [],
    bodyHtml: renderMarkdown(section),
    links: linksOf(snap, info.root, [['plan', [info.plan]], ['ledger', ledgerPaths(snap, info.stepId)]]),
  }
}

// A proposed part (or one of its outline tasks): the part's section of the
// split proposal.
function partPane(snap, info) {
  const text = readOrFail(snap, info.root, info.proposal)
  const part = parseProposal(text).parts.find((p) => p.n === info.n)
  if (!part) throw new HttpError(404, 'part not in proposal')
  const section = text.split(/\r?\n/).slice(part.line - 1, part.end - 1).join('\n')
  const header = [['step', info.stepId], ['proposal', info.proposal], ['part', `P${info.n}`]]
  if (info.k !== undefined) header.push(['task', String(info.k)])
  return {
    id: info.id,
    kind: info.kind,
    title: info.title,
    status: statusOf(snap.tree, info.id),
    root: info.root,
    file: info.proposal,
    header,
    errors: [],
    badges: badgesOf(snap.tree, info.id),
    bodyHtml: renderMarkdown(section),
    links: linksOf(snap, info.root, [['proposal', [info.proposal]]]),
  }
}

// ---- Deferred records (S31 Task 9, spec 7.5) ----
const recordOfInfo = (snap, info) =>
  (snap.records ?? []).find((r) => r.id === info.recordId && r.root === info.root) ?? null

function stateLine(s) {
  if (s?.kind === 'open') return `${s.date} — open`
  if (s?.kind === 'taken') return `${s.date} — taken by ${s.by}`
  if (s?.kind === 'dismissed') return `${s.date} — dismissed (${s.reason})`
  return 'not recorded'
}

function touchesLine(t) {
  if (!t) return 'not recorded'
  if (t.unknown) return 'unknown'
  return [...(t.paths ?? []), ...(t.sections ?? []).map((s) => `${s.spec}#${s.section}`)].join(', ')
}

function recordPane(snap, info) {
  const node = findNode(snap.tree, info.id)
  const r = recordOfInfo(snap, info)
  if (r === null) throw new HttpError(404, 'record not found')
  const from = r.from ? `${r.from.backfill ? 'back-fill — ' : ''}${r.from.path}${r.from.line === null ? '' : ':' + r.from.line}` : 'not recorded'
  const header = [
    ['what', r.what],
    ['from', from],
    ['touches', touchesLine(r.touches)],
    ['rule', r.rule ?? 'none'],
    ['state', stateLine(r.state)],
    ...(r.leftBy ?? []).map((l) => ['left by', `${l.date} — ${l.by} — ${l.reason}`]),
  ]
  return {
    id: info.id,
    kind: info.kind,
    title: node?.title ?? r.id,
    status: null,
    root: info.root,
    file: r.file,
    header,
    errors: [],
    badges: badgesOf(snap.tree, info.id),
    bodyHtml: '',
    links: linksOf(snap, info.root, [['item', [r.file]], ['from', r.from ? [r.from.path] : []]]),
  }
}

function countRecords(node) {
  let n = 0
  for (const c of node?.children ?? []) n += c.kind === 'record' ? 1 : countRecords(c)
  return n
}

function deferredGroupPane(snap, info) {
  const node = findNode(snap.tree, info.id)
  const header = info.kind === 'deferred'
    ? [['open records', String(new Set((snap.records ?? []).filter((r) => r.state?.kind === 'open').map((r) => r.root + '\0' + r.id)).size)], ['groups', String(node?.children.length ?? 0)]]
    : [['records', String(countRecords(node))]]
  return {
    id: info.id,
    kind: info.kind,
    title: node?.title ?? info.id,
    status: null,
    root: null,
    file: null,
    header,
    errors: [],
    badges: badgesOf(snap.tree, info.id),
    bodyHtml: '',
    links: [],
  }
}

// An item's own records (every state), for its unit pane's deferred row.
const itemRecords = (snap, info) =>
  info?.item ? (snap.records ?? []).filter((r) => r.root === info.root && r.file === info.item.file) : []

function findNode(nodes, id) {
  for (const n of nodes) {
    if (n.id === id) return n
    const c = findNode(n.children, id)
    if (c) return c
  }
  return null
}
const badgesOf = (tree, id) => findNode(tree, id)?.badges ?? []
const statusOf = (tree, id) => findNode(tree, id)?.status ?? null

function nodeBody(state, schema, id, memo = new Map()) {
  const snap = state.current()
  const found = resolveNode(snap, id)
  if (!found) throw new HttpError(404, 'unknown node')
  const body = paneBody(snap, schema, found.info)
  const unit = unitOf(snap, schema, id, found.info, memo)
  return unit === null ? { ...body, id } : { ...body, id, unit }
}

function paneBody(snap, schema, info) {
  const id = info.id
  if (info.kind === 'record' && info.recordId !== undefined) return recordPane(snap, info)
  if (info.kind === 'deferred' || info.kind === 'deferred-group') return deferredGroupPane(snap, info)
  if (info.item) return itemPane(snap, schema, info)
  if (info.plan !== undefined) return taskPane(snap, info)
  if (info.proposal !== undefined) return partPane(snap, info)
  const rules = rulesOf(snap, info)
  if (rules !== null) return rulesPane(snap, info, rules)
  const node = findNode(snap.tree, id)
  return {
    id,
    kind: info.kind,
    title: node?.title ?? id,
    status: null,
    root: null,
    file: null,
    header: [],
    errors: [],
    badges: [],
    bodyHtml: '',
    links: [],
  }
}

// ---- The unit pane (S31 Task 7, spec 7.1, 7.2, 7.5) ----
// unitOf gathers one unit's record and returns { key, alias, rows } (rows from paneRows). Every
// ledger, review, report, item and plan file is read through resolveServable (softRead: a refused
// or missing file is null, never a 404 of the whole node). The step's numstat log runs through
// git.mjs's logNumstat, once per root and range per memo. Any failure gives rows of 'not recorded'.

function softRead(snap, rootKey, rel) {
  try {
    const r = resolveIn(snap, rootKey, rel)
    return r.ok ? readFileSync(r.real, 'utf8') : null
  } catch {
    return null
  }
}

const servable = (snap, rootKey, rel) => typeof rel === 'string' && rel !== '' && resolveIn(snap, rootKey, rel).ok

const RULE_KINDS = { rules: 'rules', 'rule-group': 'group', rule: 'rule' }

// A step's plan text and its ledger's review files, read per request.
function ruleSources(snap, stepId) {
  const step = snap.nodes.get(stepId)
  const meta = step?.item?.meta ?? {}
  const rootKey = step?.root ?? 'main'
  const planText = typeof meta.plan === 'string' && meta.plan !== '' ? softRead(snap, rootKey, meta.plan) : null
  const dirName = (snap.ledgerDirs?.get(stepId) ?? [])[0] ?? null
  const names = dirName === null ? [] : snap.ledgerFiles?.get(stepId) ?? []
  const reviews = []
  for (const name of names) {
    if (typeof name !== 'string' || !name.endsWith('review.md')) continue
    const text = softRead(snap, rootKey, `${ledgerOf(snap, rootKey)}/${dirName}/${name}`)
    // An unreadable review is given as empty text: ruleFindings lists it as not read.
    reviews.push({ file: name, text: text ?? '' })
  }
  return { meta, rootKey, planText, reviews }
}

// → { kind: 'rules' | 'group' | 'rule', pane } for a rules, rule-group or rule node, else null.
export function rulesOf(snap, info) {
  const kind = RULE_KINDS[info?.kind]
  if (kind === undefined || typeof info.stepId !== 'string') return null
  const data = snap.specRules?.get(info.stepId) ?? null
  if (data === null) return null
  const { planText, reviews } = ruleSources(snap, info.stepId)
  if (kind === 'rules') return { kind, pane: rulesPaneData({ data, planText, reviews }) }
  const ctx = { specPath: data.specPath, index: traceIndex(planText), found: ruleFindings(reviews) }
  if (kind === 'group') {
    const group = data.groups.find((g) => g.section === info.section)
    const pane = group === undefined ? null : groupPane(group, ctx)
    return pane === null ? null : { kind, pane }
  }
  const rule = data.rules.find((r) => r.id === info.ruleId)
  const pane = rule === undefined ? null : rulePane(rule, ctx)
  return pane === null ? null : { kind, pane }
}

function rulesPane(snap, info, rules) {
  const data = snap.specRules.get(info.stepId)
  const step = snap.nodes.get(info.stepId)
  const meta = step?.item?.meta ?? {}
  const rootKey = step?.root ?? info.root
  const spec = data.specPath
  const scope = rulesPaneData({ data }).scope ?? 'all rules'
  const plan = servable(snap, rootKey, meta.plan) ? [meta.plan] : []
  const node = findNode(snap.tree, info.id)
  return {
    id: info.id,
    kind: info.kind,
    title: node?.title ?? info.id,
    status: statusOf(snap.tree, info.id),
    root: info.root,
    file: spec,
    header: [['step', info.stepId], ['spec', spec], ['scope', scope]],
    errors: [],
    badges: badgesOf(snap.tree, info.id),
    bodyHtml: '',
    links: linksOf(snap, info.root, [['spec', [spec]], ['plan', plan]]),
    rules,
  }
}

// The part id aliased to an item id, or null.
function aliasOf(snap, itemId) {
  for (const [part, id] of snap.aliases ?? new Map()) if (id === itemId) return part
  return null
}

// A step's ledger, plan and git log, read once per request.
function stepContext(snap, stepId, memo) {
  const info = snap.nodes.get(stepId)
  if (!info?.item) return null
  const meta = info.item.meta ?? {}
  const rootKey = info.root
  const dirName = (snap.ledgerDirs.get(stepId) ?? [])[0] ?? null
  const ledgerDir = dirName === null ? null : `${ledgerOf(snap, rootKey)}/${dirName}`
  const names = dirName === null ? [] : snap.ledgerFiles?.get(stepId) ?? []
  const cache = new Map()
  const files = {
    get(name) {
      if (!names.includes(name)) return undefined
      if (!cache.has(name)) cache.set(name, softRead(snap, rootKey, `${ledgerDir}/${name}`) ?? undefined)
      return cache.get(name)
    },
  }
  const progress = files.get('progress.md') ?? null
  const ledger = progress === null ? null : readLedger(progress)
  const planText = typeof meta.plan === 'string' ? softRead(snap, rootKey, meta.plan) : null
  const itemText = softRead(snap, rootKey, info.item.file)
  const range = stepRange(meta, snap.flightHeads?.get(stepId))
  let log = null
  if (range !== null) {
    const root = snap.roots[rootKey]
    const k = root + '\0' + range
    if (!memo.has(k)) memo.set(k, logNumstat(root, range))
    const text = memo.get(k)
    if (text !== '') {
      const parsed = parseNumstat(text)
      log = meta.status === 'closed' ? mergeChecked(parsed, meta.commit) : parsed
    }
  }
  return {
    id: stepId, info, meta, rootKey, ledgerDir, names, files, progress, ledger, planText, log,
    sections: itemSections(itemText),
    tasks: planText === null ? [] : planTasks(planText),
  }
}

const ledgerPath = (ctx, name) => (ctx.ledgerDir === null ? null : `${ctx.ledgerDir}/${name}`)
const reviewOf = (ctx, name) => {
  const text = ctx.files.get(name)
  return typeof text === 'string' ? readReview(text) : null
}

// A child step's rung from the tree: its live tasks, and those done by the ledger (review clean).
function treeStepRung(node) {
  const tasks = (node.children ?? []).filter((c) => c.kind === 'task' && c.statusFrom !== 'superseded')
  const clean = tasks.filter((c) => c.status === 'done').length
  return { kind: 'step', ...stepRung({ status: node.status, tasks: { live: tasks.length, counts: { 'review clean': clean } } }) }
}

const childSteps = (snap, id) => (findNode(snap.tree, id)?.children ?? []).filter((c) => c.kind === 'step')

// Each child step's ## Summary, read from its progress.md alone (no plan read, no git call).
function childSummaries(snap, id) {
  return childSteps(snap, id).map((c) => {
    const info = snap.nodes.get(c.id)
    const dir = (snap.ledgerDirs.get(c.id) ?? [])[0]
    const text = info && dir !== undefined ? softRead(snap, info.root, `${ledgerOf(snap, info.root)}/${dir}/progress.md`) : null
    return { id: c.id, summary: text === null ? null : readSummary(text) }
  })
}

// History entries with repo-relative source paths (a fix line names its report, else its first link).
function fixPaths(ctx, entries) {
  return entries.map((e) => {
    if (e.source?.kind !== 'fix') return e
    const name = e.links.includes(e.source.path) ? e.source.path : e.links[0] ?? null
    return { ...e, source: { ...e.source, path: name === null ? null : ledgerPath(ctx, name) } }
  })
}

const T_NAMED = (n) => new RegExp('(?<![A-Za-z0-9_])T' + n + '(?![A-Za-z0-9_])')

function taskTaskRung(ctx, n) {
  return taskRung(n, { ledger: ctx.ledger, files: ctx.names, stepStatus: ctx.meta.status })
}

// Per task, the fix waves whose commits attributeCommits put under it (S31-D20), lowest wave first:
// [{ n, review, report }], review and report the wave's ledger file names when present, else null.
// No log (attributed null) gives an empty Map.
function fixesByTaskOf(ctx, attributed) {
  const out = new Map()
  if (!attributed) return out
  for (const [n, list] of attributed.byTask) {
    const waves = [...new Set(list.map((c) => attributed.fixOf.get(c.sha)).filter((w) => w !== undefined))].sort((a, b) => a - b)
    out.set(n, waves.map((w) => {
      const name = (k) => `fix-wave-${w}-${k}.md`
      return { n: w, review: ctx.names.includes(name('review')) ? name('review') : null, report: ctx.names.includes(name('report')) ? name('report') : null }
    }))
  }
  return out
}

const attributedOf = (ctx, fixList) =>
  ctx.log === null ? null : attributeCommits({ commits: ctx.log, tasks: taskRanges(ctx.progress), fixes: fixList })

function stepRecord(snap, ctx) {
  const { meta, sections, ledger } = ctx
  const progressPath = ledgerPath(ctx, 'progress.md')
  const kids = ctx.tasks.length > 0
    ? ctx.tasks.map((t) => ({ kind: 'task', ...taskTaskRung(ctx, t.n) }))
    : childSteps(snap, ctx.id).map(treeStepRung)
  const own = ctx.tasks.length > 0
    ? stepRung({ status: meta.status, tasks: rollUp(kids, TASK_RUNGS) }).rung
    : stepRung({ status: meta.status }).rung
  const review = reviewOf(ctx, 'branch-review.md')
  const changed = ctx.log === null ? null : changedOf(ctx.log)
  const fixes = fixLines({ fixes: fixRanges(ctx.progress), files: ctx.files, commits: ctx.log ?? undefined })
  const history = historyOf({
    ledgerHistory: ledger?.history ?? [], attempts: ledger?.attempts ?? [],
    decisions: sections.decisions, evidence: sections.evidence,
    commits: ctx.log ?? [], planPath: meta.plan, fixes,
    itemPath: ctx.info.item.file, ledgerPath: progressPath,
  })
  return {
    title: meta.title ?? ctx.id,
    why: whyOf({ kind: 'step', planText: ctx.planText }),
    itemPath: ctx.info.item.file,
    ledgerDir: ctx.ledgerDir,
    summary: {
      kind: 'step', summary: ledger?.summary ?? null, childSummaries: childSummaries(snap, ctx.id),
      decisions: sections.decisions, findings: [{ file: 'branch-review.md', review }],
      carried: carriedMinors(ctx.progress), questions: sections.questions,
      records: itemRecords(snap, ctx.info), progressPath,
      fixesByTask: fixesByTaskOf(ctx, attributedOf(ctx, fixRanges(ctx.progress))),
    },
    ladder: ladderOf({ kind: 'step', rung: own, children: kids }),
    safe: safeOf({ review, changed }),
    changed,
    history: fixPaths(ctx, history),
    links: [
      servable(snap, ctx.rootKey, meta.plan) ? meta.plan : null,
      ctx.names.includes('progress.md') ? progressPath : null,
      ctx.names.includes('branch-review.md') ? ledgerPath(ctx, 'branch-review.md') : null,
      servable(snap, ctx.rootKey, meta.spec) ? meta.spec : null,
    ].filter((p) => p !== null),
  }
}

function taskRecord(snap, ctx, info) {
  const n = info.n
  const { sections, ledger } = ctx
  const task = ctx.tasks.find((t) => t.n === n)
  const section = task && ctx.planText !== null ? ctx.planText.split(/\r?\n/).slice(task.line - 1, task.end - 1).join('\n') : null
  const reviewName = `task-${n}-review.md`
  const review = reviewOf(ctx, reviewName)
  const fixList = fixRanges(ctx.progress)
  const attributed = attributedOf(ctx, fixList)
  const own = attributed?.byTask.get(n)
  const changed = Array.isArray(own) ? changedOf(own) : null
  const waves = new Set((own ?? []).map((c) => attributed.fixOf.get(c.sha)).filter((w) => w !== undefined))
  const fixes = fixLines({ fixes: fixList.filter((f) => waves.has(f.n)), files: ctx.files, commits: ctx.log ?? undefined })
  const named = T_NAMED(n)
  const progressPath = ledgerPath(ctx, 'progress.md')
  const history = historyOf({
    ledgerHistory: (ledger?.history ?? []).filter((h) => named.test(h.text ?? '')),
    attempts: (ledger?.attempts ?? []).filter((a) => a.task === n),
    decisions: decisionsFor(sections.decisions, { kind: 'task', n }), evidence: [],
    fixes, itemPath: ctx.info.item.file, ledgerPath: progressPath,
  })
  const plan = ctx.meta.plan
  return {
    title: info.title,
    why: whyOf({ kind: 'task', taskSection: section }),
    itemPath: ctx.info.item.file,
    ledgerDir: ctx.ledgerDir,
    summary: {
      kind: 'task', n, summary: taskSummary(n, ctx.files), decisions: sections.decisions,
      findings: [{ file: reviewName, review }], carried: carriedMinors(ctx.progress), questions: sections.questions,
      records: itemRecords(snap, snap.nodes.get(info.stepId)), progressPath, fixesByTask: fixesByTaskOf(ctx, attributed),
    },
    ladder: ladderOf({ kind: 'task', rung: taskTaskRung(ctx, n).rung }),
    safe: safeOf({ review, changed }),
    changed,
    history: fixPaths(ctx, history),
    links: [
      ...['brief', 'report', 'review'].map((k) => `task-${n}-${k}.md`).filter((f) => ctx.names.includes(f)).map((f) => ledgerPath(ctx, f)),
      servable(snap, ctx.rootKey, plan) ? plan : null,
    ].filter((p) => p !== null),
  }
}

function criterionRecord(snap, info) {
  const meta = info.item.meta ?? {}
  const sections = itemSections(softRead(snap, info.root, info.item.file))
  return {
    title: meta.title ?? info.id,
    why: null,
    itemPath: info.item.file,
    summary: {
      kind: 'criterion', summary: null, childSummaries: childSummaries(snap, info.id),
      decisions: sections.decisions, questions: sections.questions,
    },
    ladder: ladderOf({ kind: 'criterion', children: childSteps(snap, info.id).map(treeStepRung) }),
    safe: safeOf(null),
    changed: null,
    history: historyOf({ decisions: sections.decisions, evidence: sections.evidence, itemPath: info.item.file }),
    links: [],
  }
}

function recordOf(snap, info, memo) {
  if (info.kind === 'task' && info.plan !== undefined) {
    const ctx = stepContext(snap, info.stepId, memo)
    return ctx === null ? { title: info.title } : taskRecord(snap, ctx, info)
  }
  if (info.item && info.kind === 'step') {
    const ctx = stepContext(snap, info.id, memo)
    return ctx === null ? { title: info.id } : stepRecord(snap, ctx)
  }
  if (info.item && info.kind === 'criterion') return criterionRecord(snap, info)
  if (info.proposal !== undefined) {
    return { title: info.title, ladder: ladderOf({ kind: info.kind === 'part' ? 'part' : 'outline' }), safe: safeOf(null) }
  }
  return { title: info.item?.meta?.title ?? info.title ?? info.id }
}

// → { key, alias, rows } for a node whose kind is in schema.unit.kinds, else null. id is the
// requested id, info its node; alias is the requested id when it differs from info.id, else the
// part id aliased to the node (null when none).
export function unitOf(snap, schema, id, info, memo = new Map(), opts = {}) {
  const kinds = Array.isArray(schema?.unit?.kinds) ? schema.unit.kinds : []
  if (!info || !kinds.includes(info.kind)) return null
  const key = snap.keys?.get(info.id) ?? null
  const alias = id !== info.id ? id : aliasOf(snap, info.id)
  let record
  try {
    record = recordOf(snap, info, memo)
  } catch {
    record = {}
  }
  const rows = paneRows({ ...record, id: info.id, kind: info.kind, key, alias, root: info.root ?? 'main', deferred: itemRecords(snap, info) }, opts)
  return { key, alias, rows }
}

// The node a requested id names → { info, id } or null. A part alias id (a part whose Becomes
// names an existing item) names that item's node, and id stays the requested one (spec 5.1: one
// unit has one pane); unitOf then reports it as unit.alias.
export function resolveNode(snap, id) {
  if (typeof id !== 'string') return null
  const info = snap.nodes.get(id) ?? snap.nodes.get(snap.aliases?.get(id))
  return info ? { info, id } : null
}

function fileBody(state, rootKey, path, from) {
  const snap = state.current()
  const candidates = (from ? linkCandidates(path ?? '', from) : [normaliseRel(path)]).filter((c) => c !== null)
  if (candidates.length === 0) throw new HttpError(403, 'bad path')
  let first = null
  for (const c of candidates) {
    const r = resolveIn(snap, rootKey, c)
    if (r.ok) return { root: rootKey, path: c, html: renderFile(c, readFileSync(r.real, 'utf8')) }
    first ??= r
  }
  throw new HttpError(first.status, first.reason)
}

// → (req, res) => void for the given state, schema and static directory.
export function createHandler({ state, schema, staticDir }) {
  const memo = new Map()
  return (req, res) => {
    try {
      const port = req.socket.localPort
      const host = req.headers.host
      if (host !== `127.0.0.1:${port}` && host !== `localhost:${port}`) return sendJson(res, 403, { error: 'bad host' })
      if (req.method !== 'GET') return sendJson(res, 405, { error: 'method not allowed' })
      let url
      try {
        url = new URL(`http://127.0.0.1:${port}${req.url}`)
      } catch {
        return sendJson(res, 404, { error: 'not found' })
      }
      const q = url.searchParams
      if (Object.hasOwn(STATIC, url.pathname)) {
        const [name, type] = STATIC[url.pathname]
        return send(res, 200, type, readFileSync(join(staticDir, name)))
      }
      if (url.pathname === '/api/tree') return sendJson(res, 200, treeBody(state, schema, q.get('since')))
      if (url.pathname === '/api/now') return sendJson(res, 200, nowBody(state))
      if (url.pathname === '/api/node') return sendJson(res, 200, nodeBody(state, schema, q.get('id'), memo))
      if (url.pathname === '/api/file') return sendJson(res, 200, fileBody(state, q.get('root'), q.get('path'), q.get('from')))
      return sendJson(res, 404, { error: 'not found' })
    } catch (err) {
      if (err instanceof HttpError) return sendJson(res, err.status, { error: err.message })
      if (!res.headersSent) return sendJson(res, 500, { error: 'internal' })
      res.destroy()
    }
  }
}
