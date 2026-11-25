#!/usr/bin/env node
// Step measures, numbers only. Reads subagent transcripts and a step ledger, prints counts.
// No transcript text (prompts, scripts) is ever printed.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { measureFile, rollUp, REWRITE_CAUSES } from './lib/transcript-measures.mjs'
import { ledgerMeasures } from './lib/ledger-measures.mjs'

export const USAGE = [
  'usage: step-measures.mjs --from <date|ISO> --ledger <dir> (--match <.worktrees/<id>-<slug>> | --all)',
  '         [--to <date|ISO>] [--transcripts <dir>] [--root <path>] [--json | --evidence]',
  '  --from         window start; a date alone means 00:00:00Z',
  '  --to           window end; a date alone means 23:59:59.999Z; default now',
  '  --match        keep transcripts whose first user text names this worktree path',
  '  --all          keep every transcript in the window (not with --match)',
  '  --ledger       step ledger directory (progress.md, *-review.md, *-report.md)',
  '  --transcripts  transcript root; default ~/.claude/projects/<main checkout, / as ->',
  '  --root         checkout path; default the current directory',
  '  --json         the numbers as one JSON object',
  '  --evidence     one summary line',
].join('\n')

export function defaultTranscripts(root, home) {
  const main = String(root).replace(/\/\.worktrees(\/.*)?$/, '')
  return join(home, '.claude', 'projects', main.replace(/\//g, '-'))
}

export function matches(text, match) {
  let i = 0
  for (;;) {
    i = text.indexOf(match, i)
    if (i < 0) return false
    const c = text[i + match.length]
    if (c === undefined || !/[A-Za-z0-9_-]/.test(c)) return true
    i++
  }
}

function parseDate(s, end) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const t = Date.parse(s + (end ? 'T23:59:59.999Z' : 'T00:00:00.000Z'))
    return Number.isNaN(t) ? null : t
  }
  if (!/^\d{4}-\d{2}-\d{2}T/.test(s)) return null
  const t = Date.parse(s)
  return Number.isNaN(t) ? null : t
}

const FLAGS = new Set(['--from', '--to', '--match', '--ledger', '--transcripts', '--root'])
const BOOLS = new Set(['--all', '--json', '--evidence'])

export function parseArgs(argv) {
  const o = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (BOOLS.has(a)) o[a.slice(2)] = true
    else if (FLAGS.has(a)) {
      if (i + 1 >= argv.length) return { error: 'missing value for ' + a }
      o[a.slice(2)] = argv[++i]
    } else return { error: 'unknown flag ' + a }
  }
  if (o.from === undefined) return { error: 'missing --from' }
  if (o.ledger === undefined) return { error: 'missing --ledger' }
  if (!o.all === (o.match === undefined)) return { error: 'give exactly one of --match and --all' }
  if (o.json && o.evidence) return { error: '--json and --evidence exclude each other' }
  const from = parseDate(o.from, false)
  if (from === null) return { error: 'unreadable --from' }
  const to = o.to === undefined ? Date.now() : parseDate(o.to, true)
  if (to === null) return { error: 'unreadable --to' }
  o.fromMs = from
  o.toMs = to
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

function agentType(jsonl) {
  try {
    const t = JSON.parse(readFileSync(jsonl.replace(/\.jsonl$/, '.meta.json'), 'utf8'))?.agentType
    return typeof t === 'string' && t !== '' ? t : 'other'
  } catch {
    return 'other'
  }
}

export function collect(opts) {
  const files = []
  for (const sess of list(opts.transcripts, () => true)) {
    for (const f of list(join(sess, 'subagents'), (n) => n.endsWith('.jsonl'))) {
      const m = measureFile(readText(f), agentType(f), { from: opts.fromMs, to: opts.toMs })
      if (!m.inWindow) continue
      if (!opts.all && !matches(m.firstUserText, opts.match)) continue
      files.push(m)
    }
  }
  return files
}

export function readLedger(dir) {
  return {
    progress: readText(join(dir, 'progress.md')),
    reviews: list(dir, (n) => n.endsWith('-review.md')).map(readText),
    reports: list(dir, (n) => n.endsWith('-report.md')).map(readText),
  }
}

const iso = (ms) => new Date(ms).toISOString()
const k = (n) => (n / 1000).toFixed(1)
const v = (x) => (x === null || x === undefined ? 'n/a' : x)

function kv(o) {
  return Object.entries(o).map(([a, b]) => a + ' ' + b).join(', ')
}

export function render(rollup, ledger, win, mode, transcripts = 0) {
  const lm = ledgerMeasures(ledger)
  const types = Object.entries(rollup.byType).filter(([t]) => t !== 'planner')
  const sum = (f) => types.reduce((n, [, s]) => n + f(s), 0)
  const rewriteEvents = sum((s) => REWRITE_CAUSES.reduce((n, c) => n + s.rewrites[c].events, 0))
  if (mode === 'json') {
    return JSON.stringify({ window: { from: iso(win.from), to: iso(win.to) }, transcripts, ...rollup, ledger: lm })
  }
  if (mode === 'evidence') {
    const att = lm.attempts ? lm.attempts.rows : 'not recorded'
    const apt = sum((s) => s.actions)
    const mt = sum((s) => s.modelTurns)
    return 'measures: ' + sum((s) => s.files) + ' agents, ' + (mt > 0 ? +(apt / mt).toFixed(2) : 'n/a') +
      ' actions/turn, ' + rewriteEvents + ' re-writes, attempts ' + att
  }
  const out = ['## Measures', '- window: ' + iso(win.from) + ' .. ' + iso(win.to) + '; transcripts: ' + transcripts]
  for (const [t, s] of types) {
    const b = s.buckets
    out.push('- ' + t + ': ' + s.files + ' agents, ' + v(s.turnsPerAgent) + ' turns/agent, ' + v(s.actionsPerTurn) +
      ' actions/turn, ' + v(s.innerPerScript) + ' inner/script; scripts 0/1/2-3/4+: ' +
      b['0'] + '/' + b['1'] + '/' + b['2-3'] + '/' + b['4+'])
  }
  const all = { scripts: 0, zero: 0, helper: 0, tool: 0, none: 0 }
  const rw = Object.fromEntries(REWRITE_CAUSES.map((c) => [c, { events: 0, tokens: 0 }]))
  for (const [, s] of types) {
    for (const x of Object.keys(all)) all[x] += s.zeroLogged[x]
    for (const c of REWRITE_CAUSES) {
      rw[c].events += s.rewrites[c].events
      rw[c].tokens += s.rewrites[c].tokens
    }
  }
  out.push('- re-writes: ' + REWRITE_CAUSES.map((c) => c + ' ' + rw[c].events + ' (' + k(rw[c].tokens) + 'k tok)').join('; '))
  out.push('- zero-logged scripts: ' + all.zero + ' of ' + all.scripts + ' (helper ' + all.helper + ', tool ' + all.tool + ', none ' + all.none + ')')
  const a = lm.attempts
  out.push('- attempts: ' + (a
    ? a.rows + ' rows over ' + a.tasks + ' tasks (' + a.unreadable + ' unreadable); kinds: ' + kv(a.byKind) +
      '; faults: ' + kv(a.faults) + '; first-pass clean: ' + a.firstPassClean + '; prep: ' + kv(a.prep)
    : 'not recorded'))
  const f = lm.findings
  out.push('- findings: ' + (f
    ? f.tagged + ' tagged (rule id ' + f.withRuleId + ', rule none ' + f.ruleNone + '; check hard ' + f.checkHard + ', soft ' + f.checkSoft + ')'
    : 'not recorded'))
  out.push('- concerns: ' + lm.concerns.withConcerns + ' of ' + lm.concerns.reports + ' reports')
  out.push('- not recorded yet: summary errors and summary cost (P4), read-ahead time and waste (P8), lanes (P6), untraced rules and rulings (P9)')
  return out.join('\n')
}

export function main(argv, env = {}) {
  const p = parseArgs(argv)
  if (p.error) return { code: 2, err: p.error + '\n' + USAGE }
  const o = p.opts
  const root = o.root ?? env.cwd ?? '.'
  o.transcripts = o.transcripts ?? defaultTranscripts(root, env.home ?? homedir())
  for (const d of [o.transcripts, o.ledger]) {
    try {
      if (!statSync(d).isDirectory()) throw new Error('x')
    } catch {
      return { code: 2, err: 'unreadable directory: ' + d + '\n' + USAGE }
    }
  }
  const files = collect(o)
  if (files.length === 0) return { code: 1, out: 'not recorded: no transcripts matched' }
  const mode = o.json ? 'json' : o.evidence ? 'evidence' : 'text'
  return { code: 0, out: render(rollUp(files), readLedger(o.ledger), { from: o.fromMs, to: o.toMs }, mode, files.length) }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = main(process.argv.slice(2), { cwd: process.cwd() })
  if (r.out) process.stdout.write(r.out + '\n')
  if (r.err) process.stderr.write(r.err + '\n')
  process.exitCode = r.code
}
