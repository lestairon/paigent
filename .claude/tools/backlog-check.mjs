#!/usr/bin/env node
// backlog-check: verifies .claude/backlog/items/*.md against the repo and
// keeps the generated index in .claude/backlog.md.
//   (no flag)  rewrite the index region, then report as --check
//   --check    report contradictions; exit 1 on any error, else 0; warnings print as `- ! ` lines
//   --summary  at most 8 lines, no git, no writes, always exit 0; may end the current and
//              next lines with the step's last ## History line, read by path from its
//              worktree ledger
//   --root D   act on D instead of this repo (tests)
// exit 2 on a usage error. Parsing, rules and rendering live in lib/.
// deferred records (## Deferred) are checked by lib/deferred-rules.mjs

import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadItems, loadRecords } from './lib/backlog-load.mjs'
import { parseItem } from './lib/backlog-parse.mjs'
import { lastHistory } from './lib/view-ledger.mjs'
import { checkItems } from './lib/backlog-rules.mjs'
import { orderFindings } from './lib/backlog-order.mjs'
import { deferredFindings } from './lib/deferred-rules.mjs'
import { renderIndex, renderSummary, reportLines } from './lib/backlog-render.mjs'

const BEGIN = '<!-- backlog:index:begin -->'
const END = '<!-- backlog:index:end -->'
// Keys duplicated on main when S21 landed, 2026-11-25: none. A duplicate listed
// here warns, any other errors.
const KNOWN_DUPLICATE_KEYS = []

const USAGE = 'usage: backlog-check.mjs [--check | --summary] [--root <dir>]\n'

function parseArgs(argv) {
  const opts = { mode: 'write', root: join(dirname(fileURLToPath(import.meta.url)), '..', '..') }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--check' && opts.mode === 'write') opts.mode = 'check'
    else if (a === '--summary' && opts.mode === 'write') opts.mode = 'summary'
    else if (a === '--root' && argv[i + 1] !== undefined) opts.root = argv[++i]
    else return null
  }
  return opts
}

function gitFacts(root) {
  const git = (...args) => spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' })
  const usable = git('rev-parse', '--verify', '--quiet', 'refs/heads/main').status === 0
  return (commit) => {
    if (!usable) return null
    if (git('rev-parse', '--verify', '--quiet', `${commit}^{commit}`).status !== 0) return 'missing'
    return git('merge-base', '--is-ancestor', commit, 'refs/heads/main').status === 0
  }
}

// The main checkout of a worktree root, read from files only (no git, so
// --summary stays git-free): <root>/.git is a file `gitdir: X`, X/commondir
// names the common git dir (relative to X), and its parent is the checkout.
// → a path, or null when root is not a worktree or anything cannot be read.
function mainCheckoutOf(root) {
  try {
    const dotGit = join(root, '.git')
    if (!statSync(dotGit).isFile()) return null
    const m = /^gitdir:\s*(.+?)\s*$/m.exec(readFileSync(dotGit, 'utf8'))
    if (!m) return null
    const gitdir = resolve(root, m[1])
    const common = readFileSync(join(gitdir, 'commondir'), 'utf8').trim()
    if (common === '') return null
    return dirname(resolve(gitdir, common))
  } catch {
    return null
  }
}

function readLiveRun(dir) {
  try {
    const run = JSON.parse(readFileSync(join(dir, '.claude', '.cache', 'run.json'), 'utf8'))
    // 0 and negative pids address process groups and pid 1 is always alive:
    // none of them can show that this run is.
    if (!Number.isInteger(run.pid) || run.pid <= 1) return null
    process.kill(run.pid, 0)
    return run
  } catch {
    return null
  }
}

// The root's own marker first, then the main checkout's, where run-marker.mjs
// writes it.
function liveRun(root) {
  const own = readLiveRun(root)
  if (own) return own
  const main = mainCheckoutOf(root)
  return main ? readLiveRun(main) : null
}

// A step's last ## History line, read from files only (no git, so --summary
// stays git-free). Under <main checkout>/.worktrees (the root itself when it is
// not a worktree), every directory named <id>-* in name order: its item file
// <id>.md or <id>-*.md whose id is the step's, that item's plan: stem, then
// .superpowers/sdd/<stem>/progress.md. The first directory that yields a line
// wins. → (id) => string | null; any failure reads as null.
function historyLookup(root) {
  const worktrees = join(mainCheckoutOf(root) ?? root, '.worktrees')
  const fromDir = (dir, id) => {
    const itemsDir = join(dir, '.claude', 'backlog', 'items')
    const files = readdirSync(itemsDir)
      .filter((f) => f === `${id}.md` || (f.startsWith(`${id}-`) && f.endsWith('.md')))
      .sort()
    for (const f of files) {
      try {
        const { meta } = parseItem(readFileSync(join(itemsDir, f), 'utf8'), f)
        if (meta?.id !== id || typeof meta.plan !== 'string') continue
        const stem = basename(meta.plan).replace(/\.md$/, '')
        const line = lastHistory(readFileSync(join(dir, '.superpowers', 'sdd', stem, 'progress.md'), 'utf8'))
        if (line !== null) return line
      } catch {
        // this item file gives nothing; try the next
      }
    }
    return null
  }
  return (id) => {
    try {
      const dirs = readdirSync(worktrees).filter((d) => d.startsWith(`${id}-`)).sort()
      for (const d of dirs) {
        try {
          const line = fromDir(join(worktrees, d), id)
          if (line !== null) return line
        } catch {
          // this directory gives nothing; try the next
        }
      }
      return null
    } catch {
      return null
    }
  }
}

// → { start, end } of the generated region, null when the file has no markers
// at all, or 'broken' when it has one without the other or in the wrong order.
function indexRegion(text) {
  const a = text.indexOf(BEGIN)
  const b = text.indexOf(END)
  if (a === -1 && b === -1) return null
  if (a === -1 || b === -1 || b < a) return 'broken'
  return { start: a + BEGIN.length, end: b }
}

const isFile = (p) => {
  try {
    return statSync(p).isFile()
  } catch {
    return false
  }
}

function writeIndex(file, index) {
  const block = `\n${index}\n`
  if (!existsSync(file)) {
    writeFileSync(file, `# Backlog\n\n${BEGIN}${block}${END}\n`)
    return
  }
  const text = readFileSync(file, 'utf8')
  const region = indexRegion(text)
  if (region === 'broken') return
  const next = region ? text.slice(0, region.start) + block + text.slice(region.end) : `${text.trimEnd()}\n\n${BEGIN}${block}${END}\n`
  if (next !== text) writeFileSync(file, next)
}

function indexFinding(file, index) {
  const stale = (message) => [{ id: 'backlog.md', rule: 'index-stale', message }]
  if (!existsSync(file)) return stale('.claude/backlog.md does not exist; run backlog-check.mjs to generate it')
  const text = readFileSync(file, 'utf8')
  const region = indexRegion(text)
  if (region === 'broken') {
    return [{ id: 'backlog.md', rule: 'index-markers', message: `.claude/backlog.md needs both ${BEGIN} and ${END}, in that order; nothing was written` }]
  }
  if (!region) return stale('.claude/backlog.md has no generated region; run backlog-check.mjs')
  return text.slice(region.start, region.end).trim() === index.trim() ? [] : stale('the generated index differs from the items; run backlog-check.mjs')
}

function summary(root) {
  try {
    const items = loadItems(root)
    if (items.length === 0) return ['backlog: no items']
    const exists = (p) => existsSync(join(root, p))
    const findings = [
      ...checkItems(items, { exists, onMain: () => null }),
      ...orderFindings(items, { known: KNOWN_DUPLICATE_KEYS }),
      ...deferredFindings(loadRecords(root), items, { exists }),
    ]
    return renderSummary(items, findings, liveRun(root), historyLookup(root))
  } catch (e) {
    return [`backlog: unreadable — ${e instanceof Error ? e.message : String(e)}`]
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (!opts) {
    process.stderr.write(USAGE)
    return 2
  }
  if (opts.mode === 'summary') {
    process.stdout.write(`${summary(opts.root).join('\n')}\n`)
    return 0
  }
  const items = loadItems(opts.root)
  const index = renderIndex(items)
  const file = join(opts.root, '.claude', 'backlog.md')
  if (opts.mode === 'write') writeIndex(file, index)
  const findings = [
    ...checkItems(items, {
      exists: (p) => existsSync(join(opts.root, p)),
      isFile: (p) => isFile(join(opts.root, p)),
      onMain: gitFacts(opts.root),
      requireGit: true,
    }),
    ...orderFindings(items, { known: KNOWN_DUPLICATE_KEYS }),
    ...deferredFindings(loadRecords(opts.root), items, { exists: (p) => existsSync(join(opts.root, p)) }),
    ...indexFinding(file, index),
  ]
  const { lines, exitCode } = reportLines(findings, items.length)
  for (const line of lines) process.stdout.write(`${line}\n`)
  return exitCode
}

process.exitCode = main()
