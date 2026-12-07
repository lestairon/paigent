#!/usr/bin/env node
// Close-out measures: writes <ledger>/measures.csv for one step, from its subagent transcripts, its
// orchestrator session files, git and the ledger. No model tokens.
//
// Reads: every <transcripts>/<session>/subagents/*.jsonl with a turn in the window whose first user
// text names the --match path (with its .meta.json: label, agent type, model); the <session>.jsonl
// files of those sessions (one shared seen Set, so a resumed chain counts a repeated turn once);
// git log and numstat of <base>..HEAD in --root; the ledger's plan-path, progress.md and
// branch-review.md; the plan's "### Task <n>" headings; the item's "Change under test:" line.
//
// Prints numbers only: no transcript text, script code, spawn description or review text is ever
// printed or written. On success stdout is one line of totals.
//
// Exit codes: 0 written; 1 not recorded (no transcripts matched; nothing written); 2 usage error or
// unreadable directory (with the usage text); 3 refused (nothing written).
//
// It never writes over a saved measures.csv with a set that has fewer passes or fewer tokens in a
// saved row, or that lacks a saved row (shrunk in lib/measures-rows.mjs): exit 3, the file unchanged.
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { homedir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { matches, defaultTranscripts, firstTurn } from './step-measures.mjs'
import { parseSession, stepStart, orchestratorMeasures } from './lib/orchestrator-measures.mjs'
import { parseTranscript, rewrites, REWRITE_CAUSES } from './lib/transcript-measures.mjs'
import { passUsage, finalText, shortModel } from './lib/pass-usage.mjs'
import { classifySpawn } from './lib/spawn-label.mjs'
import { mapCommits } from './lib/task-commits.mjs'
import { DEFAULT_PATHS, artifactPaths } from '../core/lib/artifact-paths.mjs'

// The configured roots; a config error leaves the measures on the defaults.
const artifactPathsOr = (root) => { try { return artifactPaths(root) } catch { return DEFAULT_PATHS } }
import { attemptsByTask, reportsLost, branchFindings, survivedOf } from './lib/step-quality.mjs'
import { buildRows, toCsv, parseCsv, shrunk } from './lib/measures-rows.mjs'

export const USAGE = [
  'usage: close-measures.mjs --from <date|ISO> --match <.worktrees/<id>-<slug>> --ledger <dir>',
  '         [--to <date|ISO>] [--root <worktree>] [--base <ref>] [--transcripts <dir>]',
  '  --from         window start; a date alone means 00:00:00Z',
  '  --to           window end; a date alone means 23:59:59.999Z; default now',
  '  --match        keep transcripts whose first user text names this worktree path',
  '  --ledger       step ledger directory (plan-path, progress.md, branch-review.md); measures.csv is written here',
  '  --root         the step worktree; default the current directory',
  '  --base         the ref the branch started from; default main',
  '  --transcripts  transcript root; default ~/.claude/projects/<main checkout, / as ->',
].join('\n')

function parseDate(s, end) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const t = Date.parse(s + (end ? 'T23:59:59.999Z' : 'T00:00:00.000Z'))
    return Number.isNaN(t) ? null : t
  }
  if (!/^\d{4}-\d{2}-\d{2}T/.test(s)) return null
  const t = Date.parse(s)
  return Number.isNaN(t) ? null : t
}

const FLAGS = new Set(['--from', '--to', '--match', '--ledger', '--root', '--base', '--transcripts'])

export function parseArgs(argv) {
  const o = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!FLAGS.has(a)) return { error: 'unknown flag ' + a }
    if (i + 1 >= argv.length) return { error: 'missing value for ' + a }
    o[a.slice(2)] = argv[++i]
  }
  for (const f of ['from', 'match', 'ledger']) if (o[f] === undefined) return { error: 'missing --' + f }
  const from = parseDate(o.from, false)
  if (from === null) return { error: 'unreadable --from' }
  const to = o.to === undefined ? Date.now() : parseDate(o.to, true)
  if (to === null) return { error: 'unreadable --to' }
  o.fromMs = from
  o.toMs = to
  o.base = o.base ?? 'main'
  return { opts: o }
}

function list(dir, test) {
  try {
    return readdirSync(dir).filter(test).sort().map((n) => join(dir, n))
  } catch {
    return []
  }
}

function readText(p) {
  try {
    return readFileSync(p, 'utf8')
  } catch {
    return ''
  }
}

function isDir(p) {
  try {
    return statSync(p).isDirectory()
  } catch {
    return false
  }
}

function least(xs) {
  let min = null
  for (const x of xs) if (Number.isFinite(x) && (min === null || x < min)) min = x
  return min
}

function meta(jsonl) {
  try {
    const m = JSON.parse(readFileSync(jsonl.replace(/\.jsonl$/, '.meta.json'), 'utf8'))
    return m && typeof m === 'object' ? m : {}
  } catch {
    return {}
  }
}

function sumRewrites(r) {
  return REWRITE_CAUSES.reduce((t, c) => ({ events: t.events + (r?.[c]?.events ?? 0), tokens: t.tokens + (r?.[c]?.tokens ?? 0) }), { events: 0, tokens: 0 })
}

// The kept subagent passes and the session files of their sessions.
function collectPasses(o) {
  const passes = []
  const sessions = []
  for (const sess of list(o.transcripts, () => true).filter(isDir)) {
    let kept = false
    for (const f of list(join(sess, 'subagents'), (n) => n.endsWith('.jsonl'))) {
      const text = readText(f)
      const first = firstTurn(text, o.fromMs, o.toMs)
      if (first === null) continue
      const parsed = parseTranscript(text)
      if (!matches(parsed.firstUserText ?? '', o.match)) continue
      const m = meta(f)
      const spawn = classifySpawn({ description: m.description, agentType: m.agentType })
      const usage = passUsage(text)
      const top = Object.entries(usage.models ?? {}).sort((a, b) => b[1] - a[1])[0]?.[0]
      const model = shortModel(typeof m.model === 'string' && m.model !== '' ? m.model : top ?? '')
      passes.push({
        task: spawn.task, kind: spawn.kind, labelled: spawn.labelled, usage,
        rewrites: sumRewrites(rewrites(parsed)),
        survived: spawn.kind === 'saboteur' ? survivedOf(finalText(text)) : null,
        model, firstTurn: first,
      })
      kept = true
    }
    if (kept && existsSync(sess + '.jsonl')) sessions.push(sess + '.jsonl')
  }
  passes.sort((a, b) => a.firstTurn - b.firstTurn)
  return { passes, sessions }
}

const ZERO_ADV = { passes: 0, input: 0, cacheWrite: 0, cacheRead: 0, output: 0, total: 0, usd: 0 }

// The orchestrator's usage, re-writes and session count, or null when there is no session file.
function orchestratorOf(paths, passes, o) {
  if (paths.length === 0) return null
  const texts = paths.map(readText)
  const parsed = texts.map(parseSession)
  const marks = parsed.map((s) => stepStart(s, o.match)).filter((ts) => ts !== null)
  const start = least(marks) ?? least(passes.map((p) => p.firstTurn)) ?? o.fromMs
  const win = { from: Math.max(o.fromMs, start), to: o.toMs }
  const seen = new Set()
  const usage = { input: 0, cacheWrite: 0, cacheRead: 0, output: 0, total: 0, usd: 0, unpriced: 0, advisor: { ...ZERO_ADV }, wallS: 0, version: '' }
  let first = null
  let last = null
  for (const text of texts) {
    const u = passUsage(text, win, seen)
    for (const k of ['input', 'cacheWrite', 'cacheRead', 'output', 'total', 'usd', 'unpriced']) usage[k] += u[k] ?? 0
    for (const k of Object.keys(ZERO_ADV)) usage.advisor[k] += u.advisor?.[k] ?? 0
    if (u.first !== null) first = first === null ? u.first : Math.min(first, u.first)
    if (u.last !== null) last = last === null ? u.last : Math.max(last, u.last)
    if (!usage.version && u.version) usage.version = u.version
  }
  usage.wallS = first === null ? 0 : Math.round((last - first) / 1000)
  const om = orchestratorMeasures(parsed.map((session) => ({ session, window: win })))
  return { sessions: om.sessions, usage, rewrites: sumRewrites(om.rewrites) }
}

function git(root, args) {
  try {
    return execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 })
  } catch {
    return ''
  }
}

function commitsOf(root, base) {
  const out = []
  for (const line of git(root, ['log', '--reverse', '--no-merges', '--format=%H%x09%cI%x09%s', base + '..HEAD']).split('\n')) {
    const [h, when, ...rest] = line.split('\t')
    if (!h || !/^[0-9a-f]{7,40}$/.test(h)) continue
    const files = []
    for (const n of git(root, ['show', '--numstat', '--format=', h]).split('\n')) {
      const m = /^(\d+|-)\t(\d+|-)\t(.+)$/.exec(n)
      if (m) files.push({ path: m[3], added: m[1] === '-' ? 0 : Number(m[1]), deleted: m[2] === '-' ? 0 : Number(m[2]) })
    }
    out.push({ h, ts: Date.parse(when), subject: rest.join('\t'), files })
  }
  return out
}

function taskNumsOf(planText) {
  const nums = [...planText.matchAll(/^### Task (\d+)\b/gm)].map((m) => Number(m[1]))
  return [...new Set(nums)].sort((a, b) => a - b)
}

// The text after "Change under test:" on a line of the item's "## Scope", else ''.
function changeOf(root, id) {
  if (!id) return ''
  const dir = join(root, '.claude', 'backlog', 'items')
  const item = list(dir, (n) => n.startsWith(id + '-') && n.endsWith('.md'))[0]
  if (!item) return ''
  let inScope = false
  for (const line of readText(item).split(/\r?\n/)) {
    if (/^## /.test(line)) {
      inScope = /^## Scope\s*$/.test(line)
      continue
    }
    const m = inScope && /Change under test:\s*(.*?)\s*$/.exec(line)
    if (m) return m[1]
  }
  return ''
}

export function main(argv, env = {}) {
  const p = parseArgs(argv)
  if (p.error) return { code: 2, err: p.error + '\n' + USAGE }
  const o = p.opts
  const root = resolve(o.root ?? env.cwd ?? '.')
  o.transcripts = o.transcripts ?? defaultTranscripts(root, env.home ?? homedir())
  for (const d of [root, o.transcripts, o.ledger]) {
    if (!isDir(d)) return { code: 2, err: 'unreadable directory: ' + d + '\n' + USAGE }
  }
  const { passes, sessions } = collectPasses(o)
  if (passes.length === 0) return { code: 1, out: 'not recorded: no transcripts matched' }

  const id = (/(?:^|\/)(S\d+)-/.exec(o.match) ?? [])[1] ?? ''
  const planRel = readText(join(o.ledger, 'plan-path')).split(/\r?\n/).map((l) => l.trim()).find(Boolean) ?? ''
  const taskNums = planRel ? taskNumsOf(readText(join(root, planRel))) : []
  const progress = readText(join(o.ledger, 'progress.md'))
  const commits = commitsOf(root, o.base)
  const commitMap = mapCommits({ taskNums, commits, progress, paths: artifactPathsOr(root) })
  const branchText = readText(join(o.ledger, 'branch-review.md'))
  const textInForce = git(root, ['log', '-1', '--format=%h', o.base, '--', '.claude/agents', '.claude/skills/step']).trim()
  const startMs = least([commits[0]?.ts, ...passes.map((x) => x.usage.first)])
  const wallH = startMs === null ? null : (o.toMs - startMs) / 3600000

  const rows = buildRows({
    step: id, change: changeOf(root, id), textInForce, taskNums, passes, commitMap,
    attempts: attemptsByTask(progress), lost: reportsLost(progress),
    findings: branchFindings(branchText, { taskNums, fileTasks: commitMap.fileTasks }),
    orchestrator: orchestratorOf(sessions, passes, o), wallH,
  })
  const csvPath = join(o.ledger, 'measures.csv')
  if (existsSync(csvPath)) {
    const keys = shrunk(parseCsv(readText(csvPath)), rows)
    if (keys.length) return { code: 3, err: 'refused: fewer passes or tokens than the saved measures.csv for ' + keys.join(', ') }
  }
  try {
    writeFileSync(csvPath, toCsv(rows))
  } catch {
    return { code: 2, err: 'unreadable directory: ' + o.ledger + '\n' + USAGE }
  }
  const step = rows[rows.length - 1]
  return {
    code: 0,
    out: 'measures.csv: ' + rows.length + ' rows (' + taskNums.length + ' tasks), ' + step.passes + ' passes, ' + step.tok_total +
      ' tokens, ' + step.usd + ' usd, advisor ' + step.advisor_passes + ' passes',
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = main(process.argv.slice(2), { cwd: process.cwd() })
  if (r.out) process.stdout.write(r.out + '\n')
  if (r.err) process.stderr.write(r.err + '\n')
  process.exitCode = r.code
}
