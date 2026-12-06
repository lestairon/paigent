#!/usr/bin/env node
// backlog-write: the /step orchestrator's fixed-form backlog writes as one call.
// Every edit of a call (one op, or every op of a batch) is applied in memory,
// the index in .claude/backlog.md is re-rendered, and backlog-check's rules run
// on the result; only an error finding the files on disk did not already have
// fails the call. On success the changed files are written (temp file and
// rename), then --commit commits them; nothing is printed. On failure one JSON
// line {"op","file","error"} goes to stdout, exit 1, and no file is changed;
// a usage error prints the usage to stderr, exit 2. The edits live in
// lib/backlog-write-*.mjs; an op is one entry of OPS.

import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseItem } from './lib/backlog-parse.mjs'
import { renderIndex } from './lib/backlog-render.mjs'
import { spliceIndex } from './lib/backlog-index.mjs'
import { repoFacts } from './lib/backlog-facts.mjs'
import { introducedErrors } from './lib/backlog-write-check.mjs'
import { addDecision, addEvidence, appendEvidence, closeTree, evidenceLine, ownerLine, rulingLine, setFields } from './lib/backlog-write-item.mjs'
import { addRecord, applyPlanLines, dismissRecord } from './lib/backlog-write-deferred.mjs'
import { initLedger, addPreflight } from './lib/backlog-write-ledger-init.mjs'
import { ledgerDir } from './lib/backlog-write-path.mjs'
import { planTasks } from './lib/plan-rules.mjs'
import { rebuildLedger } from './lib/ledger-rebuild.mjs'
import { addAttempt, addCost, addHistory, addMeasures, addSuperseded, addTaskLine, setOwner } from './lib/backlog-write-ledger.mjs'

const ITEMS = '.claude/backlog/items'
const INDEX = '.claude/backlog.md'

const USAGE_HEAD = [
  'usage: backlog-write.mjs [--root <dir>] [--date <YYYY-MM-DD>] [--time <HH:MM>] [--commit <message> [--paths <p> …]] <op> …',
  '  global options come before the op; --paths (repo-relative) only with --commit',
  'ops:',
]
const USAGE_OPS = [
  '  item <id> --set <key>=<value> … [--unset <key> …]',
  '  evidence <id> --line <text> [--link <path>]',
  '  evidence <id> --append <text>',
  '  decision <id> --ruling --what <w> --why <y> --cost <c>',
  '  decision <id> --owner <text>',
  '  close <id> --sha <sha>',
  '  deferred <step id> --from-plan <plan path>',
  '  deferred <item id> --add --what <w> --from <path>[:<line>] --touches <t>[,<t>…] [--rule <r>]',
  '  deferred <record id> --dismiss <reason>',
  '  ledger <dir> init --plan <path> --branch <b> --worktree <w> --created <iso> --written <date>',
  '  ledger <dir> preflight --scope <s> --what <w> --finding <f>',
  '  ledger <dir> cost --step <s> --agent <a> --model <m> --tokens <n> --seconds <n>',
  '  ledger <dir> task --n <N> --range <a>..<b> [--review <file>]',
  '  ledger <dir> superseded --n <N> --by <M>,<K>',
  '  ledger <dir> attempt --task <N> --try <t> --kind <k> [--fault <f>] [--prep <p>] --why <w> --review <file>',
  '  ledger <dir> rebuild   (the Task lines and ## Attempts, from plan-path, the plan and the task-<N>-review.md passes)',
  '  ledger <dir> history --unit <u> --event <e> --why <w> --source <s>',
  '  ledger <dir> measures --text <step-measures output> --sha <sha>',
  '  ledger <dir> owner <yes|no>',
  '  (<dir>: the ledger directory, repo-relative under --root or absolute under it; it must hold progress.md, except for init, which creates it and fails when it exists)',
  '  batch --json <JSON array of argv arrays> | batch <JSON file>',
]
const USAGE_TAIL = [
  'exit 0 and no output on success; on failure one JSON line {"op","file","error"} on stdout, exit 1, no file changed;',
  'exit 2 and this text on a usage error.',
  '--commit: after the write, git add and git commit only the changed files, .claude/backlog.md and the --paths;',
  'if that git step fails the files stay written and uncommitted, and the call prints {"op":"commit",…} and exits 1',
  '(the one exit 1 that leaves files changed).',
]
const usage = () => [...USAGE_HEAD, ...USAGE_OPS, ...USAGE_TAIL].join('\n') + '\n'

class UsageError extends Error {}
const fail = (msg) => {
  throw new UsageError(msg)
}

// argv after the op name → { pos, flags }. spec: flag → 'one' (one value),
// 'many' (values up to the next --flag) or 'bool'. Throws UsageError.
function parseFlags(op, argv, spec, positional) {
  const pos = []
  const flags = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!a.startsWith('--')) {
      pos.push(a)
      continue
    }
    const name = a.slice(2)
    const kind = spec[name]
    if (!kind) fail(`${op}: unknown flag ${a}`)
    if (kind === 'bool') flags[name] = true
    else if (kind === 'one') {
      if (argv[i + 1] === undefined) fail(`${op}: ${a} needs a value`)
      if (flags[name] !== undefined) fail(`${op}: ${a} given twice`)
      flags[name] = argv[++i]
    } else {
      const vals = []
      while (argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) vals.push(argv[++i])
      if (vals.length === 0) fail(`${op}: ${a} needs a value`)
      flags[name] = [...(flags[name] ?? []), ...vals]
    }
  }
  if (pos.length !== positional) fail(`${op}: expected ${positional} argument${positional === 1 ? '' : 's'}, got ${pos.length}`)
  return { pos, flags }
}

const isItemPath = (p) => p.startsWith(`${ITEMS}/`) && p.endsWith('.md') && !p.slice(ITEMS.length + 1).includes('/')
const itemFiles = (state) => [...state.files.keys()].filter(isItemPath).sort()

// The file of the item with this id, or null.
function itemFile(state, id) {
  for (const f of itemFiles(state)) if (parseItem(state.files.get(f), f).meta.id === id) return f
  return null
}

const put = (state, path, text) => {
  if (state.files.get(path) !== text) {
    state.files.set(path, text)
    state.changed.add(path)
  }
  return state
}

// One edit of one item's text: (text) → { text } | { error }.
function editItem(state, id, edit) {
  const file = itemFile(state, id)
  if (!file) return { error: `no item has id ${id}`, file: null }
  const r = edit(state.files.get(file))
  if (r.error) return { error: r.error, file }
  return put(state, file, r.text)
}

// name → (state, argv, ctx) → state | { error, file }. ctx: { root, date,
// time, read(rel) → text | null (the in-memory text, else the file on disk) }.
// A usage error throws UsageError.
const OPS = {
  item(state, argv) {
    const { pos, flags } = parseFlags('item', argv, { set: 'many', unset: 'many' }, 1)
    if (!flags.set && !flags.unset) fail('item: needs --set or --unset')
    const set = {}
    for (const kv of flags.set ?? []) {
      const at = kv.indexOf('=')
      if (at <= 0) fail(`item: --set takes <key>=<value>, got ${kv}`)
      set[kv.slice(0, at)] = kv.slice(at + 1)
    }
    return editItem(state, pos[0], (t) => setFields(t, set, flags.unset ?? []))
  },
  evidence(state, argv, ctx) {
    const { pos, flags } = parseFlags('evidence', argv, { line: 'one', link: 'one', append: 'one' }, 1)
    if ((flags.line === undefined) === (flags.append === undefined)) fail('evidence: needs exactly one of --line and --append')
    if (flags.link !== undefined && flags.line === undefined) fail('evidence: --link goes with --line')
    if (flags.append !== undefined) return editItem(state, pos[0], (t) => appendEvidence(t, flags.append))
    return editItem(state, pos[0], (t) => addEvidence(t, evidenceLine(ctx.date, flags.line, flags.link)))
  },
  decision(state, argv, ctx) {
    const { pos, flags } = parseFlags('decision', argv, { ruling: 'bool', what: 'one', why: 'one', cost: 'one', owner: 'one' }, 1)
    if (flags.ruling) {
      if (flags.owner !== undefined) fail('decision: --ruling and --owner are exclusive')
      if (flags.what === undefined || flags.why === undefined || flags.cost === undefined) fail('decision: --ruling needs --what, --why and --cost')
      return editItem(state, pos[0], (t) => addDecision(t, rulingLine(ctx.date, flags.what, flags.why, flags.cost)))
    }
    if (flags.owner === undefined || flags.what !== undefined || flags.why !== undefined || flags.cost !== undefined) fail('decision: needs --ruling --what --why --cost, or --owner')
    return editItem(state, pos[0], (t) => addDecision(t, ownerLine(ctx.date, flags.owner)))
  },
  close(state, argv, ctx) {
    const { pos, flags } = parseFlags('close', argv, { sha: 'one' }, 1)
    if (flags.sha === undefined) fail('close: needs --sha <sha>')
    const files = itemFiles(state)
    const r = closeTree(new Map(files.map((f) => [f, state.files.get(f)])), pos[0], flags.sha, ctx.date)
    if (r.error) return { error: r.error, file: itemFile(state, pos[0]) }
    for (const [f, t] of r.texts) put(state, f, t)
    return state
  },
  deferred(state, argv, ctx) {
    const spec = { 'from-plan': 'one', add: 'bool', what: 'one', from: 'one', touches: 'one', rule: 'one', dismiss: 'one' }
    const { pos, flags } = parseFlags('deferred', argv, spec, 1)
    const modes = [flags['from-plan'] !== undefined, flags.add === true, flags.dismiss !== undefined].filter(Boolean).length
    if (modes !== 1) fail('deferred: needs exactly one of --from-plan, --add and --dismiss')
    const addOnly = ['what', 'from', 'touches', 'rule'].filter((k) => flags[k] !== undefined)
    if (!flags.add && addOnly.length > 0) fail(`deferred: --${addOnly[0]} goes with --add`)
    if (flags.add) {
      if (flags.what === undefined || flags.from === undefined || flags.touches === undefined) fail('deferred: --add needs --what, --from and --touches')
      const m = /^(.*?):([1-9]\d*)$/.exec(flags.from)
      const fields = {
        item: pos[0],
        what: flags.what,
        from: m ? m[1] : flags.from,
        line: m ? Number(m[2]) : null,
        touches: flags.touches.split(','),
        rule: flags.rule ?? null,
        date: ctx.date,
      }
      return editItem(state, pos[0], (t) => addRecord(t, fields))
    }
    if (flags.dismiss !== undefined) {
      const m = /^([A-Za-z][A-Za-z0-9]*)-D[1-9]\d*$/.exec(pos[0])
      if (!m) fail(`deferred: --dismiss takes a record id (<item>-D<n>), got ${pos[0]}`)
      return editItem(state, m[1], (t) => dismissRecord(t, pos[0], flags.dismiss, ctx.date))
    }
    const planPath = flags['from-plan']
    const plan = ctx.read(planPath)
    if (plan === null) return { error: `no plan file ${planPath}`, file: planPath }
    const files = itemFiles(state)
    const r = applyPlanLines(new Map(files.map((f) => [f, state.files.get(f)])), plan, pos[0], ctx.date)
    if (r.error) return { error: r.error, file: planPath }
    for (const [f, t] of r.texts) put(state, f, t)
    return state
  },
  ledger(state, argv, ctx) {
    const [dir, sub, ...rest] = argv
    if (dir === undefined || dir.startsWith('--') || sub === undefined) fail('ledger: takes <dir> <init|preflight|cost|task|superseded|attempt|rebuild|history|measures|owner> …')
    const subs = {
      init: [{ plan: 'one', branch: 'one', worktree: 'one', created: 'one', written: 'one' }, 0, (p, f) => initLedger(f)],
      preflight: [{ scope: 'one', what: 'one', finding: 'one' }, 0, (p, f) => addPreflight(p, f)],
      cost: [{ step: 'one', agent: 'one', model: 'one', tokens: 'one', seconds: 'one' }, 0, (p, f) => addCost(p, f)],
      task: [{ n: 'one', range: 'one', review: 'one' }, 0, (p, f) => addTaskLine(p, f)],
      superseded: [{ n: 'one', by: 'one' }, 0, (p, f) => addSuperseded(p, f)],
      attempt: [{ task: 'one', try: 'one', kind: 'one', fault: 'one', prep: 'one', why: 'one', review: 'one' }, 0, (p, f) => addAttempt(p, f)],
      rebuild: [{}, 0, null],
      history: [{ unit: 'one', event: 'one', why: 'one', source: 'one' }, 0, (p, f) => addHistory(p, { ...f, date: ctx.date, time: ctx.time })],
      measures: [{ text: 'one', sha: 'one' }, 0, (p, f) => addMeasures(p, f)],
      owner: [{}, 1, (p, f, pos) => setOwner(p, { owner: pos[0] })],
    }
    if (!Object.hasOwn(subs, sub)) fail(`ledger: unknown write ${sub}`)
    const [flagSpec, positional, apply] = subs[sub]
    const { pos, flags } = parseFlags(`ledger ${sub}`, rest, flagSpec, positional)
    const required = {
      init: ['plan', 'branch', 'worktree', 'created', 'written'],
      preflight: ['scope', 'what', 'finding'],
      cost: ['step', 'agent', 'model', 'tokens', 'seconds'],
      task: ['n', 'range'],
      superseded: ['n', 'by'],
      attempt: ['task', 'try', 'kind', 'why', 'review'],
      history: ['unit', 'event', 'why', 'source'],
      measures: ['text', 'sha'],
      rebuild: [],
      owner: [],
    }[sub]
    const missing = required.filter((k) => flags[k] === undefined)
    if (missing.length > 0) fail(`ledger ${sub}: needs ${missing.map((k) => `--${k}`).join(', ')}`)
    if (sub === 'owner' && pos[0] !== 'yes' && pos[0] !== 'no') fail('ledger owner: takes yes or no')
    const d = ledgerDir(ctx.root, dir)
    if (d.error) return { error: d.error, file: dir }
    const path = `${d.dir}/progress.md`
    const text = ctx.read(path)
    if (sub === 'init' ? text !== null : text === null) return { error: sub === 'init' ? `${path} already exists` : `no ${path}`, file: path }
    if (sub === 'rebuild') {
      const pathFile = `${d.dir}/plan-path`
      const planPath = (ctx.read(pathFile) ?? '').trim()
      if (planPath === '') return { error: `no ${pathFile}`, file: pathFile }
      const planText = ctx.read(planPath)
      if (planText === null) return { error: `no plan file ${planPath}`, file: planPath }
      const reviews = new Map()
      const preps = new Set()
      for (const n of new Set(planTasks(planText).map((t) => t.n))) {
        const review = ctx.read(`${d.dir}/task-${n}-review.md`)
        if (review !== null) reviews.set(n, review)
        if (ctx.read(`${d.dir}/task-${n}-prep.md`) !== null) preps.add(n)
      }
      const rebuilt = rebuildLedger({ planText, reviews, preps, progress: text })
      if (rebuilt.error) return { error: rebuilt.error, file: path }
      return put(state, path, rebuilt.text)
    }
    const r = apply(text, flags, pos)
    if (r.error) return { error: r.error, file: path }
    return put(state, path, r.text)
  },
}

const pad = (n) => String(n).padStart(2, '0')

// → { root, date, time, commit, paths, op, rest }. Throws UsageError.
function parseGlobal(argv) {
  const now = new Date()
  const g = {
    root: join(dirname(fileURLToPath(import.meta.url)), '..', '..'),
    date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    time: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
    commit: null,
    paths: [],
  }
  let i = 0
  const value = (flag) => {
    if (argv[i + 1] === undefined) fail(`${flag} needs a value`)
    return argv[++i]
  }
  for (; i < argv.length && argv[i].startsWith('--'); i++) {
    const a = argv[i]
    if (a === '--root') g.root = value(a)
    else if (a === '--date') {
      g.date = value(a)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(g.date)) fail('--date takes YYYY-MM-DD')
    } else if (a === '--time') {
      g.time = value(a)
      if (!/^\d{2}:\d{2}$/.test(g.time)) fail('--time takes HH:MM')
    } else if (a === '--commit') g.commit = value(a)
    else if (a === '--paths') {
      while (argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') && !Object.hasOwn(OPS, argv[i + 1]) && argv[i + 1] !== 'batch') g.paths.push(argv[++i])
      if (g.paths.length === 0) fail('--paths needs at least one path')
    } else fail(`unknown option ${a}`)
  }
  if (g.paths.length > 0 && g.commit === null) fail('--paths goes with --commit')
  if (i >= argv.length) fail('no op')
  return { ...g, op: argv[i], rest: argv.slice(i + 1) }
}

// The op's argv → a list of argv arrays (one, or a batch's). Throws UsageError.
function opList(op, rest) {
  if (op !== 'batch') return [[op, ...rest]]
  let json
  if (rest[0] === '--json' && rest.length === 2) json = rest[1]
  else if (rest.length === 1 && !rest[0].startsWith('--')) {
    try {
      json = readFileSync(resolve(rest[0]), 'utf8')
    } catch (e) {
      fail(`batch: cannot read ${rest[0]}: ${e instanceof Error ? e.message : String(e)}`)
    }
  } else fail('batch: takes --json <json> or one file path')
  let list
  try {
    list = JSON.parse(json)
  } catch {
    fail('batch: not JSON')
  }
  if (!Array.isArray(list) || list.length === 0 || !list.every((a) => Array.isArray(a) && a.length > 0 && a.every((s) => typeof s === 'string'))) {
    fail('batch: a non-empty JSON array of argv arrays of strings')
  }
  return list
}

function readState(root) {
  const files = new Map()
  const dir = join(root, ITEMS)
  if (existsSync(dir)) {
    for (const f of readdirSync(dir).filter((f) => f.endsWith('.md')).sort()) files.set(`${ITEMS}/${f}`, readFileSync(join(dir, f), 'utf8'))
  }
  const index = join(root, INDEX)
  if (existsSync(index)) files.set(INDEX, readFileSync(index, 'utf8'))
  return { files, changed: new Set() }
}

const checked = (state) => ({
  items: new Map(itemFiles(state).map((f) => [f, state.files.get(f)])),
  index: state.files.get(INDEX) ?? null,
})

// Every changed file to a temp file beside it, then each renamed into place.
function writeAll(root, state) {
  const temps = []
  try {
    for (const p of state.changed) {
      const abs = join(root, p)
      mkdirSync(dirname(abs), { recursive: true })
      const tmp = `${abs}.backlog-write-${process.pid}.tmp`
      writeFileSync(tmp, state.files.get(p))
      temps.push([tmp, abs])
    }
  } catch (e) {
    for (const [tmp] of temps) {
      try {
        unlinkSync(tmp)
      } catch {
        // already gone
      }
    }
    return e instanceof Error ? e.message : String(e)
  }
  for (const [tmp, abs] of temps) renameSync(tmp, abs)
  return null
}

function commit(root, message, paths) {
  const git = (...args) => spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' })
  const add = git('add', '--', ...paths)
  if (add.status !== 0) return `git add: ${(add.stderr || add.stdout).trim()}`
  const c = git('commit', '-q', '-m', message, '--', ...paths)
  if (c.status !== 0) return `git commit: ${(c.stderr || c.stdout).trim()}`
  return null
}

const report = (op, file, error) => {
  process.stdout.write(`${JSON.stringify({ op, file, error })}\n`)
  return 1
}

function main(argv) {
  let g
  let list
  try {
    g = parseGlobal(argv)
    if (g.op !== 'batch' && !Object.hasOwn(OPS, g.op)) fail(`unknown op ${g.op}`)
    list = opList(g.op, g.rest)
    for (const [name] of list) if (!Object.hasOwn(OPS, name)) fail(`unknown op ${name}`)
  } catch (e) {
    if (!(e instanceof UsageError)) throw e
    process.stderr.write(`backlog-write: ${e.message}\n${usage()}`)
    return 2
  }

  const state = readState(g.root)
  const before = checked(state)
  const ctx = {
    root: g.root,
    date: g.date,
    time: g.time,
    read: (rel) => {
      if (state.files.has(rel)) return state.files.get(rel)
      const abs = join(g.root, rel)
      if (!existsSync(abs)) return null
      const text = readFileSync(abs, 'utf8')
      state.files.set(rel, text)
      return text
    },
  }
  for (const [name, ...args] of list) {
    let r
    try {
      r = OPS[name](state, args, ctx)
    } catch (e) {
      if (!(e instanceof UsageError)) throw e
      process.stderr.write(`backlog-write: ${e.message}\n${usage()}`)
      return 2
    }
    if (r && typeof r.error === 'string') return report(name, r.file ?? null, r.error)
  }

  if ([...state.changed].some(isItemPath)) {
    const items = itemFiles(state).map((f) => parseItem(state.files.get(f), f))
    const next = spliceIndex(state.files.get(INDEX) ?? null, renderIndex(items))
    if (next !== null) put(state, INDEX, next)
  }

  const errors = introducedErrors(before, checked(state), repoFacts(g.root))
  if (errors.length > 0) {
    const files = itemFiles(state)
    const fileOf = (id) => files.find((f) => parseItem(state.files.get(f), f).meta.id === id) ?? (id === 'backlog.md' ? INDEX : null)
    const op = g.op === 'batch' ? 'batch' : g.op
    return report(op, fileOf(errors[0].id), errors.map((f) => `${f.id}: ${f.rule} — ${f.message}`).join('; '))
  }

  const failed = writeAll(g.root, state)
  if (failed !== null) return report('write', null, failed)

  if (g.commit !== null) {
    const paths = [...new Set([...state.changed, ...(existsSync(join(g.root, INDEX)) ? [INDEX] : []), ...g.paths])]
    const err = commit(g.root, g.commit, paths)
    if (err !== null) return report('commit', null, err)
  }
  return 0
}

process.exitCode = main(process.argv.slice(2))
