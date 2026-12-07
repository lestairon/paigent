#!/usr/bin/env node
// deferred-backfill: turns the carried and deferred lines of the existing
// ledgers (<ledger>/*/progress.md, ledger from .claude/paths.json) into records under ## Deferred on
// the items that claim them. The rules are lib/deferred-backfill.mjs's.
//
// A one-off for ledgers written before S25; later steps get their records from
// /step close-out, never from this tool.
//
// usage: deferred-backfill.mjs [--write] [--report <file>] [--date YYYY-MM-DD] [--root <dir>]
//   (no flag)        print the counts; no item file changes
//   --write          write the records into the item files
//   --report <file>  write a Markdown report of what was placed, what could not
//                    be and what was not selected (a relative <file> is read
//                    from the working directory)
//   --date D         the date of the new records' state: (default: today, UTC)
//   --root D         act on D instead of this repo
// exit 0; 2 on a usage error, or when git ls-files fails.

import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadItems, loadRecords } from '../core/lib/backlog-load.mjs'
import { artifactPaths } from '../core/lib/artifact-paths.mjs'
import { insertRecords, planBackfill } from './lib/deferred-backfill.mjs'

const USAGE = 'usage: deferred-backfill.mjs [--write] [--report <file>] [--date YYYY-MM-DD] [--root <dir>]\n'

// A real calendar day written YYYY-MM-DD.
function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const day = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(day.getTime()) && day.toISOString().startsWith(value)
}

function parseArgs(argv) {
  const opts = {
    write: false,
    report: null,
    date: new Date().toISOString().slice(0, 10),
    root: join(dirname(fileURLToPath(import.meta.url)), '..', '..'),
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--write') opts.write = true
    else if (a === '--report' && argv[i + 1] !== undefined) opts.report = argv[++i]
    else if (a === '--date' && argv[i + 1] !== undefined && isDate(argv[i + 1])) opts.date = argv[++i]
    else if (a === '--root' && argv[i + 1] !== undefined) opts.root = argv[++i]
    else return null
  }
  return opts
}

// The ledgers on disk, tracked or not, in directory name order.
function readLedgers(root, ledger) {
  const sdd = join(root, ledger)
  if (!existsSync(sdd)) return []
  return readdirSync(sdd)
    .sort()
    .filter((dir) => existsSync(join(sdd, dir, 'progress.md')))
    .map((dir) => ({ dir, text: readFileSync(join(sdd, dir, 'progress.md'), 'utf8') }))
}

function renderReport({ writes, placed, unplaced, unselected }) {
  const section = (title, lines) => ['', `## ${title}`, '', ...(lines.length > 0 ? lines : ['- none'])]
  const skipped = (entries) => entries.map((e) => `- \`${e.ledger}\`:${e.line} — ${e.reason} — ${e.text.trim()}`)
  return [
    '# Back-fill report (S25)',
    ...section('Placed', counts(writes, placed).map(([id, n]) => `- ${id}: ${n}`)),
    ...section('Unplaced', skipped(unplaced)),
    ...section('Not selected', skipped(unselected)),
    '',
  ].join('\n')
}

// [item id, number of new records] per item written.
const counts = (writes, placed) => writes.map((w) => [w.id, placed.filter((p) => p.id.startsWith(`${w.id}-D`)).length])

function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (!opts) {
    process.stderr.write(USAGE)
    return 2
  }
  const git = spawnSync('git', ['-C', opts.root, 'ls-files', '-z'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  if (git.status !== 0) {
    const why = git.error?.message ?? git.stderr.trim()
    process.stderr.write(`deferred-backfill: git ls-files failed in ${opts.root}: ${why}\n`)
    return 2
  }
  let ledger
  try {
    ledger = artifactPaths(opts.root).ledger
  } catch (e) {
    process.stderr.write(`deferred-backfill: ${e.message}\n`)
    return 2
  }
  const result = planBackfill({
    items: loadItems(opts.root),
    loaded: loadRecords(opts.root),
    ledgers: readLedgers(opts.root, ledger),
    ledger,
    files: git.stdout.split('\0').filter(Boolean),
    date: opts.date,
  })
  const { writes, placed, unplaced, unselected } = result
  process.stdout.write(`back-fill: ${placed.length} records on ${writes.length} items; ${unplaced.length} unplaced; ${unselected.length} not selected\n`)
  for (const [id, n] of counts(writes, placed)) process.stdout.write(`  ${id}: ${n}\n`)
  if (opts.write) {
    for (const w of writes) {
      const file = join(opts.root, w.file)
      writeFileSync(file, insertRecords(readFileSync(file, 'utf8'), w.lines))
    }
  }
  if (opts.report !== null) writeFileSync(opts.report, renderReport(result))
  return 0
}

process.exitCode = main()
