// The backlog view's HTTP handler: the page's three static files and the
// read-only JSON API (/api/tree, /api/node, /api/file). Reads the snapshot,
// the static files, and repo files only through resolveServable's real path;
// writes nothing.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { backtickPaths } from '../lib/backlog-parse.mjs'
import { planTasks } from '../lib/plan-rules.mjs'
import { parseProposal } from '../lib/split-rules.mjs'
import { bodyOf, renderFile, renderMarkdown } from '../lib/view-markdown.mjs'
import { linkCandidates, normaliseRel, resolveServable } from '../lib/view-paths.mjs'
import { statusDisplay } from '../lib/view-schema.mjs'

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
const LABELS = { spec: 'spec', plan: 'plan', evidence: 'evidence', backticks: 'mentioned', ledger: 'ledger', proposal: 'split proposal' }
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
const sendJson = (res, status, obj) => send(res, status, 'application/json; charset=utf-8', JSON.stringify(obj))

function readOrFail(roots, rootKey, rel) {
  const r = resolveServable(roots, rootKey, rel)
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

const ledgerPaths = (snap, stepId) =>
  (snap.ledgerDirs.get(stepId) ?? []).map((d) => `.superpowers/sdd/${d}/progress.md`)

function linksOf(snap, rootKey, entries) {
  const seen = new Set()
  const out = []
  for (const [type, paths] of entries) {
    for (const p of paths) {
      if (typeof p !== 'string' || seen.has(p)) continue
      seen.add(p)
      out.push({ label: LABELS[type], root: rootKey, path: p, servable: resolveServable(snap.roots, rootKey, p).ok })
    }
  }
  return out
}

function itemPane(snap, schema, info) {
  const { item, root } = info
  const meta = item.meta ?? {}
  const text = readOrFail(snap.roots, root, item.file)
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
  const text = readOrFail(snap.roots, info.root, info.plan)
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
  const text = readOrFail(snap.roots, info.root, info.proposal)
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

function nodeBody(state, schema, id) {
  const snap = state.current()
  const info = typeof id === 'string' ? snap.nodes.get(id) : undefined
  if (!info) throw new HttpError(404, 'unknown node')
  if (info.item) return itemPane(snap, schema, info)
  if (info.plan !== undefined) return taskPane(snap, info)
  if (info.proposal !== undefined) return partPane(snap, info)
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

function fileBody(state, rootKey, path, from) {
  const snap = state.current()
  const candidates = (from ? linkCandidates(path ?? '', from) : [normaliseRel(path)]).filter((c) => c !== null)
  if (candidates.length === 0) throw new HttpError(403, 'bad path')
  let first = null
  for (const c of candidates) {
    const r = resolveServable(snap.roots, rootKey, c)
    if (r.ok) return { root: rootKey, path: c, html: renderFile(c, readFileSync(r.real, 'utf8')) }
    first ??= r
  }
  throw new HttpError(first.status, first.reason)
}

// → (req, res) => void for the given state, schema and static directory.
export function createHandler({ state, schema, staticDir }) {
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
      if (url.pathname === '/api/node') return sendJson(res, 200, nodeBody(state, schema, q.get('id')))
      if (url.pathname === '/api/file') return sendJson(res, 200, fileBody(state, q.get('root'), q.get('path'), q.get('from')))
      return sendJson(res, 404, { error: 'not found' })
    } catch (err) {
      if (err instanceof HttpError) return sendJson(res, err.status, { error: err.message })
      if (!res.headersSent) return sendJson(res, 500, { error: 'internal' })
      res.destroy()
    }
  }
}
