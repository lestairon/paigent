#!/usr/bin/env node
// S65 discovery, point 5: what reusing a proven check saves now that the full check runs under nextest.
// Read only: it reads the timing logs, the backlog items, the plans and the ledgers, and runs
// s65-passes.mjs (read only) for the pass ordinals. It prints one JSON object, never transcript text.
//
//   node s65-saving.mjs <logs-dir> [--sdd .superpowers/sdd] [--plans docs/superpowers/plans]
//        [--items .claude/backlog/items] [--exclude <ledger-dir>] [--overlap 0,33] [--since S53]
//
// <logs-dir> holds the timed runs, one file each, written by the shell as
//   { echo START=$(date +%s.%N); <check>; e=$?; echo END=$(date +%s.%N); echo EXIT=$e; } > <name>.log 2>&1
// named rust-prime (uncounted), rust-<n>, node-<n>.
import { readdirSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
const opt = (name, dflt) => { const i = args.indexOf(name); return i < 0 ? dflt : args[i + 1] }
const logsDir = args.find((a, i) => !a.startsWith('--') && (i === 0 || !args[i - 1].startsWith('--')))
if (!logsDir) { console.error('usage: s65-saving.mjs <logs-dir> [options]'); process.exit(2) }
const sdd = opt('--sdd', '.superpowers/sdd')
const plansDir = opt('--plans', 'docs/superpowers/plans')
const itemsDir = opt('--items', '.claude/backlog/items')
const exclude = opt('--exclude', '2026-11-30-reviewer-reuses-a-proven-check')
const [OV_LO, OV_HI] = opt('--overlap', '0,33').split(',').map(Number)
const since = opt('--since', 'S53')
const here = dirname(fileURLToPath(import.meta.url))

const rd = (p) => { try { return readFileSync(p, 'utf8') } catch { return null } }
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const n = s.length; return n === 0 ? null : n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2 }
const r1 = (x) => (x === null ? null : Math.round(x * 10) / 10)
const r2 = (x) => (x === null ? null : Math.round(x * 100) / 100)

// ------------------------------------------------------------ 1. the timed runs
function parseLog(name, text) {
  const num = (re) => { const m = text.match(re); return m ? Number(m[1]) : null }
  const start = num(/^START=([\d.]+)/m), end = num(/^END=([\d.]+)/m), exit = num(/^EXIT=(\d+)\s*$/m)
  const o = { name, wallS: start !== null && end !== null ? r1(end - start) : null, exit, compilingLines: (text.match(/^\s*Compiling /gm) || []).length }
  const ns = text.match(/Summary \[\s*([\d.]+)s\]\s+(\d+) tests? run: (\d+) passed(?:[^,\n]*)?, (\d+) skipped/)
  if (ns) o.nextest = { runS: Number(ns[1]), run: Number(ns[2]), passed: Number(ns[3]), skipped: Number(ns[4]) }
  const docs = [...text.matchAll(/^test result: \w+\. (\d+) passed; (\d+) failed; (\d+) ignored/gm)]
  if (docs.length) o.docTests = { passed: docs.reduce((a, m) => a + Number(m[1]), 0), failed: docs.reduce((a, m) => a + Number(m[2]), 0), ignored: docs.reduce((a, m) => a + Number(m[3]), 0), binaries: docs.length }
  const np = [...text.matchAll(/^[ℹ#]\s+pass (\d+)/gm)].map((m) => Number(m[1]))
  const nf = [...text.matchAll(/^[ℹ#]\s+fail (\d+)/gm)].map((m) => Number(m[1]))
  if (np.length) o.nodeTest = { invocations: np.length, pass: np, fail: nf }
  return o
}
const logNames = readdirSync(logsDir).filter((f) => f.endsWith('.log')).sort()
const logs = logNames.map((f) => parseLog(f.replace(/\.log$/, ''), rd(join(logsDir, f)) ?? ''))
const timed = (kind) => logs.filter((l) => l.name.startsWith(kind + '-') && l.name !== kind + '-prime')
const med = { rust: median(timed('rust').map((l) => l.wallS)), node: median(timed('node').map((l) => l.wallS)) }
const runsOk = (kind) => timed(kind).every((l) => l.exit === 0)

// ------------------------------------------------------------ 2. which steps run which check
const frontOf = (t) => { const m = t.match(/^---\n([\s\S]*?)\n---/); const o = {}; if (m) for (const l of m[1].split('\n')) { const k = l.match(/^(\w+):\s*(.*)$/); if (k) o[k[1]] = k[2].replace(/^"|"$/g, '') } return o }
const items = readdirSync(itemsDir).filter((f) => f.endsWith('.md')).map((f) => ({ f, ...frontOf(rd(join(itemsDir, f)) ?? '') }))
const sinceItem = items.find((i) => i.id === since)
const sincePlan = sinceItem && sinceItem.plan ? sinceItem.plan.split('/').pop() : null
const cutoff = sincePlan ? sincePlan.slice(0, 10) : null
function checkBullet(planText) {
  const gc = planText.match(/^## Global Constraints\s*\n([\s\S]*?)(?=^## )/mi)
  if (!gc) return null
  const ls = gc[1].split('\n')
  const at = ls.findIndex((l) => /^- /.test(l) && /full check/i.test(l))
  if (at < 0) return null
  let end = at + 1
  while (end < ls.length && !/^- /.test(ls[end])) end++
  return ls.slice(at, end).join('\n')
}
const steps = []
for (const it of items) {
  if (it.kind !== 'step' || it.status !== 'closed' || !it.plan) continue
  const pf = it.plan.split('/').pop()
  if (!cutoff || pf.slice(0, 10) < cutoff) continue
  const t = rd(join(plansDir, pf))
  if (t === null) { steps.push({ id: it.id, plan: pf, kind: 'plan missing' }); continue }
  const bullet = checkBullet(t)
  const cargo = bullet ? [...bullet.matchAll(/cargo (?:test|clippy|fmt|build|nextest|check|run)\b(?: [a-z-]+)?/g)].map((m) => m[0]) : []
  steps.push({
    id: it.id, plan: pf, tasks: (t.match(/^### Task \d+/gm) || []).length,
    kind: bullet === null ? 'unclassified' : cargo.length ? 'rust' : 'node',
    cargoCommands: [...new Set(cargo)].slice(0, 6),
  })
}
steps.sort((a, b) => a.plan.localeCompare(b.plan))
const kinds = {}
for (const s of steps) { const k = (kinds[s.kind] ??= { steps: 0, tasks: 0 }); k.steps++; k.tasks += s.tasks || 0 }
for (const k of Object.values(kinds)) k.tasksPerStep = r2(k.tasks / k.steps)

// ------------------------------------------------------------ 3. the saving
let ord = null
try {
  const out = execFileSync('node', [join(here, 's65-passes.mjs'), sdd, '--exclude', exclude], { encoding: 'utf8', maxBuffer: 1 << 28 })
  ord = JSON.parse(out).step1.ordinals
} catch (e) { ord = { error: String(e.message).slice(0, 200) } }
const fixRate = ord && ord.taskFirstReviews ? ord.taskLaterScopedReReviews / ord.taskFirstReviews : null
const sav = (m, o) => (m === null ? null : Math.max(0, m - o))
const saving = {}
for (const k of ['rust', 'node']) {
  const row = {}
  for (const [lab, o] of [['hi', OV_LO], ['lo', OV_HI]]) {
    const perReview = sav(med[k], o)
    const perStepTasks = kinds[k] ? kinds[k].tasksPerStep : null
    row[lab] = { overlapS: o, perTaskReviewS: r1(perReview), perScopedReReviewS: r1(perReview), perStepS: perStepTasks === null || fixRate === null ? null : r1(perStepTasks * (perReview + fixRate * perReview)) }
  }
  saving[k] = row
}
const nSteps = steps.filter((s) => s.kind === 'rust' || s.kind === 'node').length
const weighted = {}
for (const lab of ['hi', 'lo']) {
  let tot = 0, ok = true
  for (const k of ['rust', 'node']) { const w = (kinds[k] ? kinds[k].steps : 0) / nSteps; const v = saving[k][lab].perStepS; if (v === null) ok = false; else tot += w * v }
  weighted[lab] = ok ? r1(tot) : null
}

// ------------------------------------------------------------ comparators: cited figures, not measured here
const s75 = rd(join(sdd, '2026-11-30-adopt-nextest-full-check', 'progress.md')) ?? ''
const s75Rows = [...s75.matchAll(/^\|\s*(T\d+ review|branch review)\s*\|\s*\w+\s*\|\s*\w+\s*\|\s*\d+\s*\|\s*(\d+) s\s*\|/gm)].map((m) => ({ row: m[1], seconds: Number(m[2]) }))
const comparators = {
  s75ReviewRows: { source: sdd + '/2026-11-30-adopt-nextest-full-check/progress.md', rows: s75Rows },
  s64: { source: 'bench/results/2026-11-29-parallel-test-binaries.md; figures quoted at .claude/backlog/items/S64-measure-parallel-test-binaries.md:16', wholeCheckWarmNextestS: 83.8, wholeCheckWarmCargoTestS: 200.0, wholeCheckColdNextestS: 182.2, wholeCheckColdCargoTestS: 301.2 },
  s55T1: { source: 'docs/studies/2026-11-29-task-wall-clock/study.md:46', readsDoneByS: 33, waitedOnCheckS: 174 },
  oldStudy: { source: '.claude/backlog/items/S65-reviewer-reuses-a-proven-check.md:13 and docs/studies/2026-11-29-task-wall-clock/study.md:83', perTaskS: 180, afterL1S: 40 },
}

console.log(JSON.stringify({
  logs, medianWallS: med, allTimedRunsExitZero: { rust: runsOk('rust'), node: runsOk('node') },
  cutoff: { item: since, plan: sincePlan, date: cutoff },
  steps, kinds, ordinals: ord, scopedReReviewsPerFirstReview: fixRate === null ? null : r2(fixRate),
  overlapRangeS: [OV_LO, OV_HI], saving, weightedPerStepS: weighted, comparators,
}, null, 1))
