#!/usr/bin/env node
// Resume digest of a step ledger: a few short lines, never a whole block, report or diff.
// The digest reads the rebuilt view (lib/ledger-rebuild.mjs: Task lines and Attempts from the review
// pass lines) when the reviews allow it, and progress.md as it is otherwise; a missing progress.md is
// digested from a rebuilt cost skeleton when the reviews allow the rebuild.
// Written for plan 2026-11-25-orchestrator-cost-and-review-gaps (S32, D5). IO only; the lines come
// from lib/resume-digest.mjs.
import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { resumeDigest } from './lib/resume-digest.mjs'
import { rebuildLedger } from '../core/lib/ledger-rebuild.mjs'

const SKELETON = '## Cost\n| step | agent | model | tokens | duration |\n|---|---|---|---|---|\n'

export const USAGE = [
  'usage: step-resume.mjs --ledger <dir> [--plan <path>] [--root <path>]',
  '  --ledger  step ledger directory (progress.md, plan-path, task-<N>-review.md, .markers/)',
  '  --plan    the plan file; default the path in <ledger>/plan-path',
  '  --root    checkout path the plan path is resolved against; default the current directory',
].join('\n')

const FLAGS = new Set(['--ledger', '--plan', '--root'])

export function parseArgs(argv) {
  const o = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!FLAGS.has(a)) return { error: 'unknown flag ' + a }
    if (i + 1 >= argv.length || argv[i + 1].startsWith('--')) return { error: 'missing value for ' + a }
    o[a.slice(2)] = argv[++i]
  }
  if (o.ledger === undefined) return { error: 'missing --ledger' }
  return { opts: o }
}

function readText(p) {
  try {
    return readFileSync(p, 'utf8')
  } catch {
    return null
  }
}

function names(dir, test) {
  try {
    return readdirSync(dir).filter(test).sort()
  } catch {
    return []
  }
}

export function main(argv, env = {}) {
  const p = parseArgs(argv)
  if (p.error) return { code: 2, err: p.error + '\n' + USAGE }
  const dir = p.opts.ledger
  const progressText = readText(join(dir, 'progress.md'))
  const unreadableLedger = { code: 2, err: 'unreadable ledger: ' + dir + '\n' + USAGE }
  const root = p.opts.root ?? env.cwd ?? '.'
  let planPath = p.opts.plan
  if (planPath === undefined) {
    const named = readText(join(dir, 'plan-path'))
    if (named === null || named.trim() === '') {
      return progressText === null ? unreadableLedger : { code: 2, err: 'no --plan and no plan-path in ' + dir + '\n' + USAGE }
    }
    planPath = named.trim()
  }
  const planText = readText(resolve(root, planPath))
  if (planText === null) {
    return progressText === null ? unreadableLedger : { code: 2, err: 'unreadable plan: ' + planPath + '\n' + USAGE }
  }
  const reviews = {}
  const reviewMap = new Map()
  for (const n of names(dir, (f) => /^task-\d+-review\.md$/.test(f))) {
    const k = Number(/^task-(\d+)-/.exec(n)[1])
    reviews[k] = readText(join(dir, n)) ?? ''
    reviewMap.set(k, reviews[k])
  }
  const preps = new Set(names(dir, (f) => /^task-\d+-prep\.md$/.test(f)).map((n) => Number(/^task-(\d+)-/.exec(n)[1])))
  const rebuilt = rebuildLedger({ planText, reviews: reviewMap, preps, progress: progressText ?? SKELETON })
  const progress = rebuilt.text ?? progressText
  if (progress === null || progress === undefined) return unreadableLedger
  const markersDir = join(dir, '.markers')
  const markers = names(markersDir, () => true).map((name) => ({ name, text: readText(join(markersDir, name)) ?? '' }))
  const lines = resumeDigest({ planPath, planText, progress, reviews, branchReview: readText(join(dir, 'branch-review.md')), markers })
  return { code: 0, out: lines.join('\n') }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = main(process.argv.slice(2), { cwd: process.cwd() })
  if (r.out) process.stdout.write(r.out + '\n')
  if (r.err) process.stderr.write(r.err + '\n')
  process.exitCode = r.code
}
