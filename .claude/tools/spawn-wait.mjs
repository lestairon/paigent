#!/usr/bin/env node
// Spawn-wait: block until an agent's marker file appears, then say whether its report is usable.
// Handles both report shapes (hand-back and notification; see lib/spawn-wait.mjs, assumptions A1, A2).
// Prints one line: the marker's first word, the marker name and the report path; or LOST; or WAITING.
// Never prints file contents beyond the marker's first word.
// Exit codes: 0 done with a fresh summary, 1 LOST, 2 usage, 3 timeout (WAITING).
import { readFileSync, statSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { waitLine } from './lib/spawn-wait.mjs'

export const USAGE = [
  'USAGE: spawn-wait.mjs --marker <path> --report <path> --since <epoch ms> [--timeout <ms>] [--grace <ms>] [--poll <ms>]',
  '  --marker   file the agent writes when done; its first word is printed',
  '  --report   the agent\'s report file; needs a "## Summary" block with did: written at or after --since',
  '  --since    epoch ms taken before the Agent call (a report older than this is not fresh)',
  '  --timeout  give up waiting for the marker, exit 3; default 540000',
  '  --grace    wait after the marker appears before reading the files; default 20000',
  '  --poll     marker poll interval; default 2000',
].join('\n')

const NUMERIC = new Set(['--since', '--timeout', '--grace', '--poll'])
const FLAGS = new Set(['--marker', '--report', ...NUMERIC])

export function parseArgs(argv) {
  const o = { timeout: 540000, grace: 20000, poll: 2000 }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!FLAGS.has(a)) return { error: 'unknown flag ' + a }
    if (i + 1 >= argv.length) return { error: 'missing value for ' + a }
    const v = argv[++i]
    if (NUMERIC.has(a)) {
      if (!/^\d+$/.test(v)) return { error: 'non-numeric ' + a }
      o[a.slice(2)] = Number(v)
    } else o[a.slice(2)] = v
  }
  for (const r of ['marker', 'report', 'since']) if (o[r] === undefined) return { error: 'missing --' + r }
  if (o.poll < 1) return { error: '--poll must be at least 1' }
  return { opts: o }
}

function readOrNull(p) {
  try {
    return readFileSync(p, 'utf8')
  } catch {
    return null
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export async function main(argv, env = {}) {
  const p = parseArgs(argv)
  if (p.error) return { code: 2, err: p.error + '\n' + USAGE }
  const o = p.opts
  const now = env.now ?? Date.now
  const start = now()
  while (readOrNull(o.marker) === null) {
    const left = o.timeout - (now() - start)
    if (left <= 0) {
      const r = waitLine({ marker: o.marker, markerText: null, report: o.report, reportText: null, reportFresh: false, waitedMs: now() - start })
      return { code: r.code, out: r.line }
    }
    await sleep(Math.min(o.poll, left))
  }
  if (o.grace > 0) await sleep(o.grace)
  const markerText = readOrNull(o.marker) ?? ''
  const reportText = readOrNull(o.report)
  let reportFresh = false
  try {
    reportFresh = statSync(o.report).mtimeMs >= o.since
  } catch {
    reportFresh = false
  }
  const r = waitLine({ marker: o.marker, markerText, report: o.report, reportText, reportFresh, waitedMs: now() - start })
  return { code: r.code, out: r.line }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then((r) => {
    if (r.out) process.stdout.write(r.out + '\n')
    if (r.err) process.stderr.write(r.err + '\n')
    process.exitCode = r.code
  })
}
