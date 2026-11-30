#!/usr/bin/env node
// S64 log parser. Reads the per-run logs written by s64-measure.sh and writes
// two CSVs: one row per phase plus a total row per run, and one row per test
// binary. Plain Node ESM, no dependencies.
//
// Usage: node s64-parse.mjs <logs dir> <runs.csv> <binaries.csv> [--all]
//   --all keeps batch dry and priming runs (n = prime); the CSVs never need it.
// Runs under any aborted-*/ directory are always dropped. Parity and the list
// of failed tests are printed to stdout as JSON.
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

export const RUNS_COLUMNS = ['batch', 'case', 'state', 'runner', 'run', 'side', 'valid', 'phase', 'wall_s', 'exit', 'passed', 'failed', 'ignored', 'binaries', 'bin_max_s', 'bin_sum_s', 'lock_waits', 'target_bytes', 'load1', 'lock_kinds', 'start_s', 'end_s']
export const BINARIES_COLUMNS = ['batch', 'case', 'state', 'runner', 'run', 'side', 'binary', 'tests', 'seconds', 'max_test_s']

// Execution order of the phases, used to sort rows; total comes last.
const PHASE_ORDER = ['fmt', 'clippy', 'wasm32', 'module-clippy', 'module-wasm32', 'module-test', 'tests', 'doc', 'total']
// The phases whose tests the parity identity and the total row count.
const TEST_PHASES = new Set(['tests', 'doc'])
const NEXTEST_PASS = new Set(['PASS', 'LEAK'])
const NEXTEST_IGNORE = new Set(['SLOW', 'SKIP', 'START', 'RUNNING'])

const ANSI = new RegExp(String.fromCharCode(27) + '\\[[0-9;]*[A-Za-z]', 'g')
const RE_RUN = /^S64-RUN (\S+) (\S+) (\S+) (\S+) (\S+) (\S+)\s*$/
const RE_GATE = /^S64-GATE load1=(\S+) others=(\d+)/
const RE_PHASE = /^S64-PHASE (\S+) (start|end) (\d+)\.(\d+)(?: exit=(-?\d+))?/
const RE_DU = /^S64-DU (\S+) (\d+)/
const RE_RUNNING = /^\s*Running (?:unittests )?(\S+) \((.+)\)\s*$/
const RE_DOCTESTS = /^\s*Doc-tests (\S+)\s*$/
const RE_RESULT = /^test result: \w+\. (\d+) passed; (\d+) failed; (\d+) ignored;.*finished in ([\d.]+)s/
const RE_LIBTEST_FAIL = /^test (.+) \.\.\. FAILED\s*$/
const RE_NEXTEST = /^\s*([A-Z][A-Z0-9-]*)\s+\[\s*([\d.]+)s\]\s+(?:\(\s*\d+\s*\/\s*\d+\s*\)\s+)?(\S+)\s+(.+?)\s*$/
const RE_SUMMARY = /^\s*Summary \[\s*([\d.]+)s\]\s+\d+ tests? run: (.*)$/
const RE_LOCK = /Blocking waiting for file lock on (.+?)\s*$/

const nsOf = (s, frac) => BigInt(s) * 1000000000n + BigInt(frac.padEnd(9, '0').slice(0, 9))
const secondsBetween = (a, b) => Number(b - a) / 1e9
const round3 = (x) => Math.round(x * 1000) / 1000
const clause = (text, word) => {
  const m = text.match(new RegExp('(\\d+) ' + word))
  return m ? Number(m[1]) : 0
}

// A binary name for a libtest block: the executable's base name without its
// cargo hash, then the source in parentheses.
function libtestBinary(src, exe) {
  const base = exe.split('/').pop().replace(/-[0-9a-f]{16}$/, '')
  return base + ' (' + src + ')'
}

function newPhase(name, startNs) {
  return { name, startNs, endNs: null, start_raw: '', end_raw: '', exit: null, lines: [] }
}

// Reads one phase's lines into counts, binaries, failures and lock waits.
function readPhase(p) {
  const libBins = []
  let current = null
  const nextest = new Map()
  const seen = new Set()
  const failed = []
  let summary = null
  const locks = new Map()
  for (const line of p.lines) {
    const lock = line.match(RE_LOCK)
    if (lock) { locks.set(lock[1], (locks.get(lock[1]) ?? 0) + 1); continue }
    let m = line.match(RE_RUNNING)
    if (m) { current = { binary: libtestBinary(m[1], m[2]) }; continue }
    m = line.match(RE_DOCTESTS)
    if (m) { current = { binary: 'doc:' + m[1] }; continue }
    m = line.match(RE_RESULT)
    if (m) {
      libBins.push({ binary: current ? current.binary : 'unknown', passed: Number(m[1]), failed: Number(m[2]), ignored: Number(m[3]), seconds: Number(m[4]) })
      current = null
      continue
    }
    m = line.match(RE_LIBTEST_FAIL)
    if (m) { failed.push(m[1]); continue }
    m = line.match(RE_SUMMARY)
    if (m) {
      summary = { passed: clause(m[2], 'passed'), failed: clause(m[2], 'failed') + clause(m[2], 'timed out'), ignored: clause(m[2], 'skipped') }
      continue
    }
    m = line.match(RE_NEXTEST)
    if (m && !NEXTEST_IGNORE.has(m[1])) {
      const key = m[3] + ' ' + m[4]
      if (seen.has(key)) continue
      seen.add(key)
      const secs = Number(m[2])
      const b = nextest.get(m[3]) ?? { binary: m[3], tests: 0, seconds: 0, max_test_s: 0, passed: 0, failed: 0 }
      b.tests += 1
      b.seconds += secs
      b.max_test_s = Math.max(b.max_test_s, secs)
      if (NEXTEST_PASS.has(m[1])) b.passed += 1
      else { b.failed += 1; failed.push(key) }
      nextest.set(m[3], b)
    }
  }
  const binaries = []
  let passed = null
  let failedN = null
  let ignored = null
  if (nextest.size > 0 || summary) {
    for (const b of nextest.values()) binaries.push({ binary: b.binary, tests: b.tests, seconds: round3(b.seconds), max_test_s: round3(b.max_test_s) })
    const fromLines = [...nextest.values()]
    passed = summary ? summary.passed : fromLines.reduce((s, b) => s + b.passed, 0)
    failedN = summary ? summary.failed : fromLines.reduce((s, b) => s + b.failed, 0)
    ignored = summary ? summary.ignored : 0
  }
  if (libBins.length > 0) {
    for (const b of libBins) binaries.push({ binary: b.binary, tests: b.passed + b.failed + b.ignored, seconds: b.seconds, max_test_s: null })
    passed = (passed ?? 0) + libBins.reduce((s, b) => s + b.passed, 0)
    failedN = (failedN ?? 0) + libBins.reduce((s, b) => s + b.failed, 0)
    ignored = (ignored ?? 0) + libBins.reduce((s, b) => s + b.ignored, 0)
  }
  const lockKinds = [...locks.entries()].sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0))
  return {
    name: p.name,
    wall_s: p.endNs === null ? null : round3(secondsBetween(p.startNs, p.endNs)),
    exit: p.exit,
    startNs: p.startNs,
    endNs: p.endNs,
    start_raw: p.start_raw,
    end_raw: p.end_raw,
    passed,
    failed: failedN,
    ignored,
    binaries,
    failures: failed,
    lock_waits: lockKinds.reduce((s, e) => s + e[1], 0),
    lock_kinds: lockKinds.map((e) => e[0] + ':' + e[1]).join(';'),
  }
}

// Parses one run log. → run object, or null when the log has no S64-RUN line.
export function parseLog(text, file) {
  let id = null
  let gate = null
  let open = null
  const phases = []
  const du = []
  for (const raw of text.split('\n')) {
    const line = raw.replace(ANSI, '').replace(/\r$/, '')
    let m = line.match(RE_RUN)
    if (m) { id = { batch: m[1], case: m[2], state: m[3], runner: m[4], run: m[5], side: m[6] }; continue }
    m = line.match(RE_GATE)
    if (m) { gate = { load1: m[1], others: Number(m[2]) }; continue }
    m = line.match(RE_PHASE)
    if (m) {
      const ns = nsOf(m[3], m[4])
      if (m[2] === 'start') { open = newPhase(m[1], ns); open.start_raw = m[3] + '.' + m[4] } else if (open && open.name === m[1]) {
        open.endNs = ns
        open.end_raw = m[3] + '.' + m[4]
        open.exit = m[5] === undefined ? null : Number(m[5])
        phases.push(readPhase(open))
        open = null
      }
      continue
    }
    m = line.match(RE_DU)
    if (m) { du.push({ dir: m[1], bytes: Number(m[2]) }); continue }
    if (open) open.lines.push(line)
  }
  if (!id) return null
  if (open) phases.push(readPhase(open))
  const testPhases = phases.filter((p) => TEST_PHASES.has(p.name))
  const sumOf = (key) => (testPhases.some((p) => p[key] !== null) ? testPhases.reduce((s, p) => s + (p[key] ?? 0), 0) : null)
  const allBins = testPhases.flatMap((p) => p.binaries)
  const ended = phases.filter((p) => p.endNs !== null)
  const starts = phases.map((p) => p.startNs)
  const ends = ended.map((p) => p.endNs)
  const firstStart = starts.length ? starts.reduce((a, b) => (b < a ? b : a)) : null
  const lastEnd = ends.length ? ends.reduce((a, b) => (b > a ? b : a)) : null
  const nonzero = phases.find((p) => p.exit !== 0)
  const locks = new Map()
  for (const p of phases) for (const k of p.lock_kinds ? p.lock_kinds.split(';') : []) {
    const [name, n] = k.split(':')
    locks.set(name, (locks.get(name) ?? 0) + Number(n))
  }
  const total = {
    name: 'total',
    wall_s: firstStart !== null && lastEnd !== null ? round3(secondsBetween(firstStart, lastEnd)) : null,
    exit: nonzero ? nonzero.exit : 0,
    start_raw: phases.length ? phases.find((p) => p.startNs === firstStart).start_raw : '',
    end_raw: ended.length ? ended.find((p) => p.endNs === lastEnd).end_raw : '',
    passed: sumOf('passed'),
    failed: sumOf('failed'),
    ignored: sumOf('ignored'),
    binaries: allBins,
    failures: [],
    lock_waits: phases.reduce((s, p) => s + p.lock_waits, 0),
    lock_kinds: [...locks.entries()].sort((x, y) => (x[0] < y[0] ? -1 : 1)).map((e) => e[0] + ':' + e[1]).join(';'),
  }
  return {
    ...id,
    file,
    valid: gate !== null && gate.others === 0 ? 1 : 0,
    load1: gate ? gate.load1 : '',
    target_bytes: du.length ? du[du.length - 1].bytes : null,
    phases,
    total,
  }
}

// Run numbers sort by their number, then by any suffix (2 before 2r); prime last.
function runKey(run) {
  const m = run.match(/^(\d+)(.*)$/)
  return m ? [Number(m[1]), m[2]] : [Number.MAX_SAFE_INTEGER, run]
}
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
function compareRuns(x, y) {
  for (const k of ['batch', 'case', 'state', 'runner']) { const c = cmp(x[k], y[k]); if (c) return c }
  const [xn, xs] = runKey(x.run)
  const [yn, ys] = runKey(y.run)
  return cmp(xn, yn) || cmp(xs, ys) || cmp(x.side, y.side) || cmp(x.file, y.file)
}

function listLogs(dir) {
  const out = []
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) {
      if (name.startsWith('aborted-')) continue
      out.push(...listLogs(path))
    } else if (name.endsWith('.log')) out.push(path)
  }
  return out
}

// Every run log under dir, parsed and sorted. Drops batch dry and priming runs
// unless opts.all.
export function collect(dir, opts = {}) {
  const runs = []
  for (const path of listLogs(dir)) {
    const run = parseLog(readFileSync(path, 'utf8'), relative(dir, path))
    if (!run) continue
    if (!opts.all && (run.batch === 'dry' || run.run === 'prime')) continue
    runs.push(run)
  }
  return runs.sort(compareRuns)
}

const cell = (v) => (v === null || v === undefined ? '' : String(v))
const fixed = (v) => (v === null || v === undefined ? '' : v.toFixed(3))

export function runsCsv(runs) {
  const rows = [RUNS_COLUMNS.join(',')]
  for (const r of runs) {
    const ordered = [...r.phases].sort((a, b) => PHASE_ORDER.indexOf(a.name) - PHASE_ORDER.indexOf(b.name))
    for (const p of [...ordered, r.total]) {
      const bins = p.binaries
      const isTotal = p.name === 'total'
      rows.push([
        r.batch, r.case, r.state, r.runner, r.run, r.side, r.valid, p.name,
        fixed(p.wall_s), cell(p.exit), cell(p.passed), cell(p.failed), cell(p.ignored),
        bins.length ? bins.length : '',
        bins.length ? fixed(Math.max(...bins.map((b) => b.seconds))) : '',
        bins.length ? fixed(bins.reduce((s, b) => s + b.seconds, 0)) : '',
        p.lock_waits, isTotal ? cell(r.target_bytes) : '', r.load1, p.lock_kinds, p.start_raw, p.end_raw,
      ].map(cell).join(','))
    }
  }
  return rows.join('\n') + '\n'
}

export function binariesCsv(runs) {
  const rows = [BINARIES_COLUMNS.join(',')]
  for (const r of runs) {
    for (const p of r.phases.filter((x) => TEST_PHASES.has(x.name))) {
      const bins = [...p.binaries].sort((a, b) => cmp(a.binary, b.binary))
      for (const b of bins) rows.push([r.batch, r.case, r.state, r.runner, r.run, r.side, b.binary, b.tests, fixed(b.seconds), fixed(b.max_test_s)].map(cell).join(','))
    }
  }
  return rows.join('\n') + '\n'
}

// (a)'s tests phase (doctests included) against (b)'s tests plus doc phases,
// pairing runs by batch, case, state, run and side (state is ignored for dry,
// whose (b) run follows the cold (a) run on the same dir).
export function parity(runs) {
  const keyOf = (r) => [r.batch, r.case, r.batch === 'dry' ? '*' : r.state, r.run, r.side].join('|')
  const groups = new Map()
  for (const r of runs) {
    const g = groups.get(keyOf(r)) ?? {}
    g[r.runner] = r
    groups.set(keyOf(r), g)
  }
  const out = []
  for (const g of groups.values()) {
    if (!g.a || !g.b) continue
    const a = g.a.total
    const b = g.b.total
    out.push({
      batch: g.a.batch, case: g.a.case, state: g.a.state, run: g.a.run, side: g.a.side,
      a_passed: a.passed, b_passed: b.passed, a_failed: a.failed, b_failed: b.failed, a_ignored: a.ignored, b_ignored: b.ignored,
      ok: a.passed === b.passed && a.ignored === b.ignored && a.failed === b.failed,
    })
  }
  return out
}

export function failures(runs) {
  const out = []
  for (const r of runs) for (const p of r.phases) for (const t of [...p.failures].sort()) {
    out.push({ batch: r.batch, case: r.case, state: r.state, runner: r.runner, run: r.run, side: r.side, phase: p.name, test: t })
  }
  return out
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2).filter((a) => a !== '--all')
  if (args.length !== 3) {
    process.stderr.write('usage: node s64-parse.mjs <logs dir> <runs.csv> <binaries.csv> [--all]\n')
    process.exit(2)
  }
  const runs = collect(args[0], { all: process.argv.includes('--all') })
  writeFileSync(args[1], runsCsv(runs))
  writeFileSync(args[2], binariesCsv(runs))
  process.stdout.write(JSON.stringify({ runs: runs.length, invalid: runs.filter((r) => !r.valid).map((r) => r.file), parity: parity(runs), failures: failures(runs) }, null, 2) + '\n')
}
