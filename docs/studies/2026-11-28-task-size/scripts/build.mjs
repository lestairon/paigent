#!/usr/bin/env node
// Builds the per-task and per-adjacent-pair tables of the task-size study (S51).
// Reads: the 2026-11-28 model-routing tables (tasks, spawns, reviews, attempts), the 2026-11-27
// pipeline-measures tasks table (escaped findings, wall time), the measures.csv of S39 and S40,
// and plans, reviews and ledgers at a pinned commit through git show. No transcript is read.
// Writes only data/*.csv here.
// Usage: node build.mjs [--at <commit>]
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d }
const REPO = path.resolve(HERE, '../../../..')
const AT = arg('--at', '4b17b48')
const OUT = path.join(HERE, '..', 'data')
const MR = path.join(REPO, 'docs/studies/2026-11-28-model-routing/data')
const PM = path.join(REPO, 'docs/studies/2026-11-27-pipeline-measures/data')
const { readReview } = await import(path.join(REPO, '.claude/tools/lib/unit-record.mjs'))
const git = (...a) => execFileSync('git', ['-C', REPO, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 })
const show = (p) => { try { return git('show', AT + ':' + p) } catch { return null } }

export function parseCsv(text) {
  const rows = []; let row = [], cur = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++ } else if (c === '"') q = false; else cur += c; continue }
    if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = '' } else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = '' } else if (c !== '\r') cur += c
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row) }
  const [h, ...rest] = rows
  return rest.filter((r) => r.length > 1).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i] ?? ''])))
}
const csv = (rows) => { const h = Object.keys(rows[0]); const esc = (v) => { const s = v === null || v === undefined ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s }; return [h.join(','), ...rows.map((r) => h.map((k) => esc(r[k])).join(','))].join('\n') + '\n' }
const read = (dir, f) => parseCsv(fs.readFileSync(path.join(dir, f), 'utf8'))

const mrTasks = read(MR, 'tasks.csv'), spawns = read(MR, 'spawns.csv'), reviews = read(MR, 'reviews.csv'), attempts = read(MR, 'attempts.csv')
const pmTasks = read(PM, 'tasks.csv'), pmSteps = read(PM, 'steps.csv')
const pmBy = new Map(pmTasks.map((t) => [t.step + '|' + t.task, t]))
const ledgerOf = Object.fromEntries(pmSteps.map((s) => [s.step, s.ledger]))
Object.assign(ledgerOf, { S35: '2026-11-27-measure-pipeline-changes', S36: '2026-11-27-backlog-writes-without-orchestrator', S48: '2026-11-27-summary-row-retest', S49: '2026-11-27-readable-pane', S39: '2026-11-28-model-routing-from-data', S40: '2026-11-28-progress-from-files' })

// ---------- plan task files (the plan as it stands at AT) ----------
const IGN = (f) => f.startsWith('.superpowers/') || f.startsWith('docs/superpowers/plans/')
function planTasks(text) {
  const out = new Map()
  if (!text) return out
  for (const sec0 of text.split(/^(?=### Task \d+\b)/m)) {
    const m = sec0.match(/^### Task (\d+)\b/); if (!m) continue
    const sec = sec0.split(/^(?=## )/m)[0]
    const fi = sec.search(/\*\*Files:?\*\*:?/)
    let files = []
    if (fi >= 0) {
      const lines = sec.slice(fi).split('\n'); const block = [lines[0]]
      for (const l of lines.slice(1)) { if (/^\s*$/.test(l) || /^\*\*/.test(l) || /^#/.test(l) || /^- \[ \]/.test(l)) break; block.push(l) }
      files = [...new Set([...block.join('\n').matchAll(/\x60([^\x60\s]+\.[A-Za-z0-9]+|[^\x60\s]+\/)(?::[\d-]+)?\x60/g)].map((x) => x[1]))]
    }
    const tests = files.filter((f) => /(^|\/)tests?\/|\.test\.|_test\.|fixtures?\//.test(f))
    out.set(+m[1], { files: files.filter((f) => !IGN(f)), tests, superseded: /\*\*Superseded by:\*\*/.test(sec) ? 1 : 0, chars: sec.length })
  }
  return out
}

// ---------- tasks ----------
const sum = (l, k) => l.reduce((a, x) => a + (+x[k] || 0), 0)
const firstReview = (st, n) => reviews.find((r) => r.step === st && +r.task === n && r.section === '1')
const faults = (st, n) => attempts.filter((a) => a.step === st && +a.task === n && a.fault && a.fault !== '—').map((a) => a.fault)
const rows = []
const plansCache = new Map()
const planOf = (st) => {
  if (plansCache.has(st)) return plansCache.get(st)
  const pp = (show('.superpowers/sdd/' + ledgerOf[st] + '/plan-path') || '').trim()
  const p = { path: pp, tasks: planTasks(pp ? show(pp) : null) }
  plansCache.set(st, p); return p
}
for (const t of mrTasks) {
  if (t.stratum === 'older') continue
  const st = t.step, n = +t.task
  const sp = spawns.filter((s) => s.step === st && +s.task === n && s.task !== '')
  const impl = sp.filter((s) => s.kind === 'implement'), rev = sp.filter((s) => s.kind === 'review')
  const pm = pmBy.get(st + '|' + n) || {}
  const fr = firstReview(st, n) || {}
  const pt = planOf(st).tasks.get(n) || { files: [], tests: [] }
  rows.push({
    step: st, task: n, stratum: t.stratum, task_kind: t.task_kind, impl_model: t.impl_model, review_model: t.review_model,
    size_lines: t.size_lines, files_changed: t.files_changed, plan_files: t.plan_files, plan_paths: pt.files.join(' '), plan_tests: pt.tests.join(' '),
    brief_chars: t.brief_chars, fix_rounds: t.fix_rounds, faults: faults(st, n).join(' '),
    first_critical: fr.critical ?? '', first_important: fr.important ?? '', first_minor: fr.minor ?? '', first_verdict: fr.verdict ?? '',
    branch_fix_touch: t.branch_fix_touch, m3_branch: pm.m3_branch ?? '', m3_total: pm.m3_total ?? '',
    usd: t.s35_usd !== '' ? t.s35_usd : (+t.own_usd + +t.adv_usd).toFixed(4), own_usd: t.own_usd, adv_usd: t.adv_usd,
    impl_usd: t.impl_usd, rev_usd: t.rev_usd, fix_usd: t.fix_usd, rerev_usd: t.rerev_usd,
    impl_turns: t.impl_turns, rev_turns: t.rev_turns,
    impl_first_w: impl[0]?.first_w ?? '', impl_first_rd: impl[0]?.first_rd ?? '', rev_first_w: rev[0]?.first_w ?? '', rev_first_rd: rev[0]?.first_rd ?? '',
    wall_s: pm.wall_s ?? (sp.length ? Math.round(sp.reduce((a, s) => a + (Date.parse(s.end) - Date.parse(s.start)), 0) / 1000) : ''), source: 'model-routing',
  })
}
// S39 and S40, closed since the model-routing tables: their measures.csv
for (const st of ['S39', 'S40']) {
  const led = ledgerOf[st]
  const ms = parseCsv(show('.superpowers/sdd/' + led + '/measures.csv') || '').filter((r) => r.row === 'task')
  for (const m of ms) {
    const n = +m.task
    const rv = show('.superpowers/sdd/' + led + '/task-' + n + '-review.md')
    const c = { critical: 0, important: 0, minor: 0 }
    if (rv) { const first = rv.split(/^(?=## (?:Fix|Re-?review|Scoped))/im)[0]; for (const f of readReview(first).findings || []) if (c[f.severity] !== undefined) c[f.severity]++ }
    const pt = planOf(st).tasks.get(n) || { files: [], tests: [] }
    rows.push({
      step: st, task: n, stratum: 'new', task_kind: m.task_kind, impl_model: m.impl_model, review_model: m.review_model,
      size_lines: m.size_lines, files_changed: m.files, plan_files: pt.files.length, plan_paths: pt.files.join(' '), plan_tests: pt.tests.join(' '),
      brief_chars: (show('.superpowers/sdd/' + led + '/task-' + n + '-brief.md') || '').length || '', fix_rounds: m.fix_rounds, faults: '',
      first_critical: c.critical, first_important: c.important, first_minor: c.minor, first_verdict: rv ? (readReview(rv).verdict || '') : '',
      branch_fix_touch: '', m3_branch: '', m3_total: '',
      usd: m.usd, own_usd: (+m.usd - +m.advisor_usd).toFixed(4), adv_usd: m.advisor_usd,
      impl_usd: '', rev_usd: '', fix_usd: '', rerev_usd: '', impl_turns: '', rev_turns: '',
      impl_first_w: '', impl_first_rd: '', rev_first_w: '', rev_first_rd: '', wall_s: m.wall_s, source: 'measures.csv',
    })
  }
}
rows.sort((a, b) => a.step.localeCompare(b.step, 'en', { numeric: true }) || a.task - b.task)

// ---------- adjacent pairs in each plan ----------
const pairs = []
const bySt = new Map(); for (const r of rows) { if (!bySt.has(r.step)) bySt.set(r.step, []); bySt.get(r.step).push(r) }
for (const [st, list] of bySt) {
  const pl = planOf(st)
  for (let i = 0; i + 1 < list.length; i++) {
    const a = list[i], b = list[i + 1]
    if (b.task !== a.task + 1) continue
    const pa = pl.tasks.get(a.task) || { files: [], tests: [] }, pb = pl.tasks.get(b.task) || { files: [], tests: [] }
    const shared = pa.files.filter((f) => pb.files.includes(f))
    const sharedTests = pa.tests.filter((f) => pb.tests.includes(f))
    const union = [...new Set([...pa.files, ...pb.files])]
    const rust = union.some((f) => f.startsWith('crates/') || f.endsWith('.rs'))
    pairs.push({
      step: st, a: a.task, b: b.task, kind_a: a.task_kind, kind_b: b.task_kind, model_a: a.impl_model, model_b: b.impl_model,
      files_a: pa.files.length, files_b: pb.files.length, shared: shared.length, shared_tests: sharedTests.length, union: union.length, rust: rust ? 1 : 0,
      size_a: a.size_lines, size_b: b.size_lines, size_sum: (+a.size_lines || 0) + (+b.size_lines || 0),
      fix_a: a.fix_rounds, fix_b: b.fix_rounds, usd_a: a.usd, usd_b: b.usd, shared_paths: shared.join(' '),
    })
  }
}
fs.mkdirSync(OUT, { recursive: true })
fs.writeFileSync(path.join(OUT, 'tasks.csv'), csv(rows))
fs.writeFileSync(path.join(OUT, 'pairs.csv'), csv(pairs))
console.log(JSON.stringify({ tasks: rows.length, pairs: pairs.length, steps: bySt.size, noPlan: [...plansCache].filter(([, p]) => !p.tasks.size).map(([s]) => s) }))
