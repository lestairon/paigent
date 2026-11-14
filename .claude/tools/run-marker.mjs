#!/usr/bin/env node
// Writes or clears the live-run marker that backlog-check.mjs --summary reads.
//
//   run-marker.mjs write --name S --db S --max-usd N --pid P [--worktree P] [--state-dir P]
//                     [--root D]
//   run-marker.mjs clear [--root D]
//   run-marker.mjs where [--root D]     print the marker path
//
// worktree defaults to `git rev-parse --show-toplevel` in the cwd (the cwd
// itself if that fails); a relative path is stored as given. state_dir is
// stored only when --state-dir is given.
//
// The marker lives in the main checkout, not the worktree the run started
// from: the main checkout is the parent of `git rev-parse --git-common-dir`.
// --root D uses D instead (tests). Exit 2 on a bad argument.

import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'

const USAGE =
  'usage: run-marker.mjs write --name <s> --db <s> --max-usd <n> --pid <int> [--worktree <path>] [--state-dir <path>] [--root <dir>]\n' +
  '       run-marker.mjs clear [--root <dir>]\n' +
  '       run-marker.mjs where [--root <dir>]\n'

const fail = (msg) => {
  process.stderr.write(`run-marker: ${msg}\n${USAGE}`)
  process.exit(2)
}

const [cmd, ...rest] = process.argv.slice(2)
const opts = {}
for (let i = 0; i < rest.length; i++) {
  const a = rest[i]
  if (!a.startsWith('--') || rest[i + 1] === undefined) fail(`bad argument ${a}`)
  opts[a.slice(2)] = rest[++i]
}

function mainCheckout() {
  const r = spawnSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' })
  if (r.status !== 0) fail('not inside a git checkout; pass --root')
  return dirname(r.stdout.trim())
}

if (cmd !== 'write' && cmd !== 'clear' && cmd !== 'where') fail('first argument must be write, clear or where')

const root = opts.root ?? mainCheckout()
const dir = join(root, '.claude', '.cache')
const file = join(dir, 'run.json')

if (cmd === 'where') {
  process.stdout.write(`${file}\n`)
} else if (cmd === 'clear') {
  rmSync(file, { force: true })
} else {
  if (!/^\d+$/.test(opts.pid ?? '') || Number(opts.pid) <= 1) fail('--pid must be an integer greater than 1')
  const maxUsd = Number(opts['max-usd'])
  if (opts['max-usd'] === undefined || opts['max-usd'] === '' || !Number.isFinite(maxUsd)) fail('--max-usd must be a number')
  if (!opts.name) fail('--name is required')
  if (!opts.db) fail('--db is required')
  const top = spawnSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' })
  const worktree = opts.worktree ?? (top.status === 0 && top.stdout.trim() !== '' ? top.stdout.trim() : process.cwd())
  const started = `${new Date().toISOString().slice(0, 16)}Z`
  mkdirSync(dir, { recursive: true })
  writeFileSync(file, `${JSON.stringify({ name: opts.name, db: opts.db, max_usd: maxUsd, started, pid: Number(opts.pid), worktree, ...(opts['state-dir'] === undefined ? {} : { state_dir: opts['state-dir'] }) })}\n`)
}
