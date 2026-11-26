#!/usr/bin/env node
// validate-plan: checks a plan file has the sections the pipeline agents read.
//   validate-plan.mjs <plan.md> [--root <dir>]
// exit 0 when valid; exit 1 with one "- ✗ <rule> — <message>" line per problem
// on stdout; exit 2 on a usage error or an unreadable plan. --root names where
// .claude/backlog/items/ is looked up (default: this repo; tests pass a temp dir).
// The rules live in lib/plan-rules.mjs.
// The plan's ## Deferred records section is checked by lib/plan-deferred.mjs.
// --split checks a split proposal against its spec instead (lib/split-rules.mjs).
//   validate-plan.mjs --rules <spec.md>
// checks a spec's #### Rules blocks and **Stages:** line instead (rule-format,
// rule-stage, rule-id, rule-quote; lib/spec-rules.mjs); the path is read as
// given, and --rules with --split or a plan argument is a usage error.

import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, isAbsolute, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadItems, loadRecords } from './lib/backlog-load.mjs'
import { parseItem } from './lib/backlog-parse.mjs'
import { checkPlanDeferred } from './lib/plan-deferred.mjs'
import { checkPlan } from './lib/plan-rules.mjs'
import { checkSpecRules } from './lib/spec-rules.mjs'
import { checkSplit, parseProposal } from './lib/split-rules.mjs'

const USAGE = 'usage: validate-plan.mjs <plan.md> [--split] [--root <dir>] | validate-plan.mjs --rules <spec.md>\n'

function parseArgs(argv) {
  const opts = { file: null, split: false, rules: null, root: join(dirname(fileURLToPath(import.meta.url)), '..', '..') }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--split' && !opts.split) opts.split = true
    else if (a === '--root' && argv[i + 1] !== undefined) opts.root = argv[++i]
    else if (a === '--rules' && opts.rules === null && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) opts.rules = argv[++i]
    else if (!a.startsWith('--') && opts.file === null) opts.file = a
    else return null
  }
  if (opts.rules !== null) return opts.split || opts.file !== null ? null : opts
  return opts.file === null ? null : opts
}

// An item has the id when its file is <id>.md or <id>-<slug>.md, or its
// frontmatter says `id: <id>`.
function itemExists(root, id) {
  const dir = join(root, '.claude', 'backlog', 'items')
  if (!existsSync(dir)) return false
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .some((f) => {
      if (f === `${id}.md` || f.startsWith(`${id}-`)) return true
      return parseItem(readFileSync(join(dir, f), 'utf8'), f).meta.id === id
    })
}

// The plan's **Backlog item:** id (first word after the label, backticks
// stripped), read from the header before the first `## ` line.
function planItemId(text) {
  for (const raw of text.split(/\r?\n/)) {
    if (raw.startsWith('## ')) break
    const m = /^\*\*Backlog item:\*\*\s*(\S+)/.exec(raw)
    if (m) return m[1].replace(/`/g, '')
  }
  return null
}

function deferredFindings(text, root) {
  const id = planItemId(text)
  const found = id === null ? undefined : loadItems(root).find((it) => it.errors.length === 0 && it.meta.id === id)
  const item = found ? { id: found.meta.id, status: found.meta.status, spec: found.meta.spec } : null
  const records = loadRecords(root).flatMap((e) => e.records)
  return checkPlanDeferred(text, { item, records })
}

// --rules: the spec's rules findings; exit 0 (none), 1 (findings), 2 (unreadable).
function rulesMain(path) {
  let text
  try {
    text = readFileSync(path, 'utf8')
  } catch (e) {
    process.stderr.write(`validate-plan: cannot read ${path}: ${e instanceof Error ? e.message : String(e)}\n`)
    return 2
  }
  const findings = checkSpecRules(text)
  for (const f of findings) process.stdout.write(`- ✗ ${f.rule} — ${f.message}\n`)
  return findings.length === 0 ? 0 : 1
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (!opts) {
    process.stderr.write(USAGE)
    return 2
  }
  if (opts.rules !== null) return rulesMain(opts.rules)
  let text
  try {
    text = readFileSync(opts.file, 'utf8')
  } catch (e) {
    process.stderr.write(`validate-plan: cannot read ${opts.file}: ${e instanceof Error ? e.message : String(e)}\n`)
    return 2
  }
  const backlogItemExists = (id) => itemExists(opts.root, id)
  let findings
  if (opts.split) {
    const specPath = parseProposal(text).spec
    let specText = null
    if (specPath !== null && !isAbsolute(specPath) && !specPath.split('/').includes('..')) {
      try {
        specText = readFileSync(join(opts.root, specPath), 'utf8')
      } catch {
        specText = null
      }
    }
    findings = checkSplit(text, { specText, backlogItemExists })
  } else {
    findings = [...checkPlan(text, { backlogItemExists }), ...deferredFindings(text, opts.root)]
  }
  for (const f of findings) process.stdout.write(`- ✗ ${f.rule} — ${f.message}\n`)
  return findings.length === 0 ? 0 : 1
}

process.exitCode = main()
