// The backlog view's snapshot: items (main, or a step's worktree while it is
// in flight), named plans, split proposals, ledgers and the tree, tagged with
// a version. Reads item files, plans, split proposals (and their saved previous
// copies), ledger directories, git's worktree list and schema.json; writes nothing. Rebuilt only when the fingerprint (porcelain
// text plus mtime and size of every source) changes. Besides the tree and node map it carries the
// tree's order keys and part aliases, each step's ledger file names (ledgerFiles: the names in its
// progress directory, which is a fingerprint source) and each in-flight step's worktree head
// (flightHeads), for the unit pane. It also carries records: the parsed ## Deferred records of the
// same item files the tree shows (loadRecords on each root, kept by root and file), each with its
// root key and item file, which feed the tree's Deferred node and each item's deferred row.
// It also reads each step's spec: (through the allowlist, memoised per root and path; a refused
// or missing spec gives no rules and is only stat-ed for the fingerprint) and, for a step with a
// parent: whose item has a split:, that parent's split proposal (the part that becomes the step
// gives its covers). The spec and the proposal are fingerprint sources. specRules maps each such
// step id to its stepRules data (or null), which feeds the tree's rules nodes and the routes.
// paths maps each root key to that root's artifact paths (.claude/paths.json, defaults on a
// config error); ledgers are read under it and files are servable under its top segments.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, realpathSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { loadItems, loadRecords } from '../../core/lib/backlog-load.mjs'
import { planTasks } from '../../core/lib/plan-rules.mjs'
import { ledgerCandidates, readLedger } from '../../core/lib/view-ledger.mjs'
import { pickFlights } from '../lib/view-worktrees.mjs'
import { buildTree } from '../lib/view-tree.mjs'
import { changedParts, parseProposal, previousCopyPath } from '../../core/lib/split-rules.mjs'
import { allowedTop, normaliseRel, resolveServable as resolveAny } from '../lib/view-paths.mjs'
import { DEFAULT_PATHS, artifactPaths } from '../../core/lib/artifact-paths.mjs'
import { partCovers } from '../../core/lib/rule-scope.mjs'
import { stepRules } from '../lib/view-rules.mjs'
import { listWorktrees, worktreeText } from './git.mjs'

const ITEMS_DIR = join('.claude', 'backlog', 'items')
const SCHEMA_PATH = join(import.meta.dirname, 'schema.json')

const fileName = (file) => String(file).split('/').pop()

function statLine(abs) {
  try {
    const st = statSync(abs)
    return `${abs}\t${st.mtimeMs}\t${st.size}`
  } catch {
    return `${abs}\tabsent`
  }
}

const fingerprint = (porcelain, sources) => [porcelain, ...sources.map(statLine)].join('\n')
const versionOf = (text) => createHash('sha1').update(text).digest('hex').slice(0, 12)

function itemFiles(dir) {
  try {
    return readdirSync(dir).filter((f) => f.endsWith('.md')).sort().map((f) => join(dir, f))
  } catch {
    return []
  }
}

// The artifact paths of one root; defaults when its config is unreadable.
export function pathsOf(dir) {
  try {
    return artifactPaths(dir)
  } catch {
    return { ...DEFAULT_PATHS }
  }
}

// → the text of a servable file, or null; top: the root's allowed top segments.
function readServable(roots, rootKey, rel, top) {
  const r = resolveAny(roots, rootKey, rel, undefined, top)
  return r.ok ? readFileSync(r.real, 'utf8') : null
}

// → [{ name, planPath, hasProgress }] for the ledger directories under a root.
function ledgerDirsOf(roots, rootKey, ledger, top) {
  let entries
  try {
    entries = readdirSync(join(roots[rootKey], ledger), { withFileTypes: true })
  } catch {
    return []
  }
  return entries
    .filter((e) => e.isDirectory())
    .map((e) => {
      const text = readServable(roots, rootKey, `${ledger}/${e.name}/plan-path`, top)
      let hasProgress = false
      try {
        hasProgress = statSync(join(roots[rootKey], ledger, e.name, 'progress.md')).isFile()
      } catch {
        hasProgress = false
      }
      return { name: e.name, planPath: text === null ? null : text.trim(), hasProgress }
    })
}

// → the sorted file names in a ledger directory ([] when it cannot be listed).
function ledgerNames(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name).sort()
  } catch {
    return []
  }
}

function flightItemsOf(path, id) {
  return loadItems(path).filter((it) => {
    if (it.meta.kind === 'criterion') return false
    if (it.meta.id !== undefined) return it.meta.id === id
    const f = fileName(it.file)
    return f === `${id}.md` || f.startsWith(`${id}-`)
  })
}

function build(root, schema, porcelain) {
  const mainPath = realpathSync(root)
  const worktrees = listWorktrees(root, porcelain)
  const mainItems = loadItems(root)
  const flights = pickFlights(mainItems, worktrees, mainPath)

  const roots = { main: root }
  const entries = mainItems.filter((it) => !flights.has(it.meta.id)).map((item) => ({ item, root: 'main' }))
  for (const [id, flight] of flights) {
    roots[`wt:${id}`] = flight.path
    const found = flightItemsOf(flight.path, id)
    if (found.length === 0) {
      const kept = mainItems.filter((it) => it.meta.id === id)
      entries.push(...kept.map((item) => ({ item, root: 'main' })))
      continue
    }
    entries.push(...found.map((item) => ({ item, root: `wt:${id}`, flight })))
  }

  const paths = Object.fromEntries(Object.entries(roots).map(([k, dir]) => [k, pathsOf(dir)]))
  const tops = Object.fromEntries(Object.entries(paths).map(([k, p]) => [k, allowedTop(p)]))
  // The allowlist check under each root's own configured top segments.
  const resolveServable = (rs, k, rel) => resolveAny(rs, k, rel, undefined, tops[k])
  const sources = []
  for (const [k, dir] of Object.entries(roots)) {
    const items = join(dir, ITEMS_DIR)
    sources.push(items, ...itemFiles(items), join(dir, paths[k].ledger), join(dir, '.claude', 'paths.json'))
  }

  const plans = new Map()
  const ledgers = new Map()
  const ledgerDirs = new Map()
  const ledgerFiles = new Map()
  const dirsByRoot = new Map()
  for (const { item, root: key } of entries) {
    const { id, kind, plan } = item.meta
    if (kind !== 'step' || typeof plan !== 'string' || plan === '' || plans.has(id)) continue
    const r = resolveServable(roots, key, plan)
    const n = normaliseRel(plan)
    if (r.ok) sources.push(r.real)
    else if (n !== null) sources.push(join(roots[key], n))
    plans.set(id, { path: plan, tasks: r.ok ? planTasks(readFileSync(r.real, 'utf8')) : null })

    if (!dirsByRoot.has(key)) dirsByRoot.set(key, ledgerDirsOf(roots, key, paths[key].ledger, tops[key]))
    const dirs = dirsByRoot.get(key)
    const { candidates, progress } = ledgerCandidates(plan, dirs)
    for (const c of candidates) {
      sources.push(join(roots[key], paths[key].ledger, c, 'progress.md'), join(roots[key], paths[key].ledger, c, 'plan-path'))
    }
    ledgerDirs.set(id, candidates.filter((c) => dirs.find((d) => d.name === c)?.hasProgress))
    if (progress !== null) {
      const dir = join(roots[key], paths[key].ledger, progress)
      sources.push(dir)
      ledgerFiles.set(id, ledgerNames(dir))
    }
    const text = progress === null ? null : readServable(roots, key, `${paths[key].ledger}/${progress}/progress.md`, tops[key])
    ledgers.set(id, text === null ? null : readLedger(text))
  }

  // Split proposals: read only through the allowlist; a refused or missing one
  // is only stat-ed (through the joined path) for the fingerprint.
  const proposals = new Map()
  for (const { item, root: key } of entries) {
    const { id, kind, split } = item.meta
    if (kind !== 'step' || typeof split !== 'string' || split === '' || proposals.has(id)) continue
    const r = resolveServable(roots, key, split)
    const n = normaliseRel(split)
    if (r.ok) sources.push(r.real)
    else if (n !== null) sources.push(join(roots[key], n))
    if (!r.ok) {
      proposals.set(id, { path: split, version: null, parts: null, changed: new Set() })
      continue
    }
    const text = readFileSync(r.real, 'utf8')
    const parsed = parseProposal(text)
    const prevRel = previousCopyPath(split, parsed.version, paths[key].ledger)
    let prevText = null
    if (prevRel !== null) {
      const pr = resolveServable(roots, key, prevRel)
      sources.push(pr.ok ? pr.real : join(roots[key], prevRel))
      prevText = pr.ok ? readFileSync(pr.real, 'utf8') : null
    }
    proposals.set(id, { path: split, version: parsed.version, parts: parsed.parts, changed: changedParts(text, prevText) })
  }
  sources.push(SCHEMA_PATH)

  // Step specs and child scopes: each read once per root and path through the allowlist; a
  // refused or missing file is only stat-ed (through the joined path) for the fingerprint.
  const texts = new Map()
  const readSource = (key, rel) => {
    const memo = key + '\0' + rel
    if (texts.has(memo)) return texts.get(memo)
    const r = resolveServable(roots, key, rel)
    const n = normaliseRel(rel)
    if (r.ok) sources.push(r.real)
    else if (n !== null) sources.push(join(roots[key], n))
    const text = r.ok ? readFileSync(r.real, 'utf8') : null
    texts.set(memo, text)
    return text
  }
  const entryOf = new Map()
  for (const e of entries) if (!entryOf.has(e.item.meta.id)) entryOf.set(e.item.meta.id, e)
  const specRules = new Map()
  for (const { item, root: key } of entries) {
    const { id, kind, spec, parent } = item.meta
    if (kind !== 'step' || typeof spec !== 'string' || spec === '' || specRules.has(id)) continue
    const specText = readSource(key, spec)
    if (specText === null) {
      specRules.set(id, null)
      continue
    }
    let covers = null
    if (typeof parent === 'string' && parent !== '') {
      const up = entryOf.get(parent)
      const split = up?.item.meta.split
      const proposalText = typeof split === 'string' && split !== '' ? readSource(up.root, split) : null
      const found = proposalText === null ? null : partCovers(proposalText, id)
      covers = found === null ? 'not-found' : found
    }
    specRules.set(id, stepRules({ specText, specPath: spec, covers }))
  }

  // Deferred records of the item files the tree shows: one loadRecords per root, kept by file.
  const shown = new Set(entries.map(({ item, root: key }) => key + '\0' + item.file))
  const records = []
  for (const key of new Set(entries.map((e) => e.root))) {
    let loaded
    try {
      loaded = loadRecords(roots[key])
    } catch {
      loaded = []
    }
    for (const e of loaded) {
      if (!shown.has(key + '\0' + e.file)) continue
      for (const r of e.records) records.push({ ...r, root: key, file: e.file })
    }
  }

  const { roots: tree, nodes, keys, aliases } = buildTree({ schema, items: entries, plans, ledgers, proposals, records, rules: specRules })
  const flightHeads = new Map([...flights].map(([id, f]) => [id, f.head]))
  const text = fingerprint(porcelain, sources)
  return { snapshot: { version: versionOf(text), roots, paths, tree, nodes, ledgerDirs, keys, aliases, ledgerFiles, flightHeads, records, specRules }, sources, text }
}

// → { current() }: the snapshot for the repo at root, rebuilt at most once per
// call and only when a source changed.
export function createState(root, schema) {
  const abs = resolve(root)
  let last = null
  return {
    current() {
      const porcelain = worktreeText(abs)
      if (last && fingerprint(porcelain, last.sources) === last.text) return last.snapshot
      last = build(abs, schema, porcelain)
      return last.snapshot
    },
  }
}
