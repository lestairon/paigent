#!/usr/bin/env node
// Analysis for the pipeline-measures study. Reads only data/tasks.csv and data/steps.csv.
// Prints data/results.json. Seeded, so a rerun gives the same numbers.
// Usage: node analyze.mjs [--boot 1000] [--sims 200]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const HERE = path.dirname(fileURLToPath(import.meta.url))
const DATA = path.join(HERE, '..', 'data')
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? +process.argv[i + 1] : d }
const BOOT = arg('--boot', 1000), SIMS = arg('--sims', 200)

function parseCsv(t) {
  const L = t.trim().split('\n'); const H = L[0].split(',')
  return L.slice(1).map((l) => { const c = []; let cur = '', q = false
    for (let i = 0; i < l.length; i++) { const ch = l[i]; if (q) { if (ch === '"' && l[i + 1] === '"') { cur += '"'; i++ } else if (ch === '"') q = false; else cur += ch } else if (ch === '"') q = true; else if (ch === ',') { c.push(cur); cur = '' } else cur += ch }
    c.push(cur); return Object.fromEntries(H.map((h, i) => [h, c[i]])) })
}
const tasks = parseCsv(fs.readFileSync(path.join(DATA, 'tasks.csv'), 'utf8'))
const steps = parseCsv(fs.readFileSync(path.join(DATA, 'steps.csv'), 'utf8'))
for (const t of tasks) for (const k of Object.keys(t)) if (t[k] !== '' && !isNaN(+t[k]) && !['step', 'text_in_force', 'version', 'prep', 'impl_model', 'review_model', 'task_kind', 'commit_map', 'stratum'].includes(k)) t[k] = +t[k]
for (const s of steps) for (const k of Object.keys(s)) if (s[k] !== '' && !isNaN(+s[k]) && !['step', 'text_in_force', 'ledger', 'versions', 'orch_model', 'orch_status', 'step_kind', 'stratum', 'start', 'merged'].includes(k)) s[k] = +s[k]
const order = Object.fromEntries(steps.map((s) => [s.step, s.order]))

// seeded random (mulberry32)
let seed = 20261127
const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const pick = (a) => a[Math.floor(rnd() * a.length)]
const sorted = (a) => [...a].sort((x, y) => x - y)
const q = (a, p) => { const s = sorted(a); if (!s.length) return null; const i = (s.length - 1) * p; const lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo) }
const median = (a) => q(a, 0.5)
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null)
const sd = (a) => { const m = mean(a); return a.length > 1 ? Math.sqrt(a.reduce((n, x) => n + (x - m) ** 2, 0) / (a.length - 1)) : null }
const r3 = (x) => (x === null || x === undefined || Number.isNaN(x) ? null : Math.round(x * 1000) / 1000)

// ---------- marks ----------
// M1: usd (price-weighted), tok_total, wall_s. M2: m2_fix_rounds. M3: m3_total, and m3_branch (branch review only).
const MARKS = {
  M1_usd: { get: (t) => t.usd, stat: median },
  M1_tokens: { get: (t) => t.tok_total, stat: median },
  M1_wall_s: { get: (t) => t.wall_s, stat: median },
  M1_adj: { get: (t) => t.usd_adj, stat: median },
  M2_fix_rounds: { get: (t) => t.m2_fix_rounds, stat: mean },
  M3_escaped: { get: (t) => t.m3_total, stat: mean },
  M3_branch_only: { get: (t) => t.m3_branch, stat: mean },
}
const PER100 = (t) => Math.max(t.size_lines, 1) / 100
// Expected cost from size and implementer model: least squares of log(usd) on log(lines+1), log(files+1) and opus (0/1),
// fitted on the population tasks (baseline and recent). M1_adj is usd over that expectation (1 = as expected).
function ols(X, y) { // normal equations, small k
  const k = X[0].length; const A = Array.from({ length: k }, () => Array(k + 1).fill(0))
  for (let i = 0; i < X.length; i++) for (let a = 0; a < k; a++) { for (let b = 0; b < k; b++) A[a][b] += X[i][a] * X[i][b]; A[a][k] += X[i][a] * y[i] }
  for (let c = 0; c < k; c++) { let p = c; for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]
    for (let r = 0; r < k; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let j = c; j <= k; j++) A[r][j] -= f * A[c][j] } }
  return A.map((row, i) => row[k] / row[i])
}
const feat = (t) => [1, Math.log(t.size_lines + 1), Math.log(t.files + 1), t.impl_model === 'opus' ? 1 : 0]
const FIT_ROWS = tasks.filter((t) => t.stratum !== 'older' && t.usd > 0)
const BETA = ols(FIT_ROWS.map(feat), FIT_ROWS.map((t) => Math.log(t.usd)))
for (const t of tasks) t.usd_adj = t.usd > 0 ? Math.exp(Math.log(t.usd) - feat(t).reduce((n, x, i) => n + x * BETA[i], 0)) : null
const groupSteps = (rows) => { const g = {}; for (const t of rows) (g[t.step] ??= []).push(t); return Object.values(g) }

// nested bootstrap: resample steps, then tasks within each resampled step
function nestedStat(groups, get, stat) {
  const vals = []
  for (let i = 0; i < groups.length; i++) { const g = pick(groups); for (let j = 0; j < g.length; j++) { const v = get(pick(g)); if (v !== null && v !== undefined) vals.push(v) } }
  return stat(vals)
}
function ci(groups, get, stat, B = BOOT) {
  const bs = []; for (let b = 0; b < B; b++) bs.push(nestedStat(groups, get, stat))
  return [q(bs, 0.025), q(bs, 0.975)]
}
function describe(rows, get, stat) {
  const v = rows.map(get).filter((x) => x !== '' && x !== null && !Number.isNaN(x))
  const groups = groupSteps(rows)
  const stepVals = groups.map((g) => stat(g.map(get)))
  const c = ci(groups, get, stat)
  return { tasks: v.length, steps: groups.length, median: r3(median(v)), mean: r3(mean(v)), iqr: [r3(q(v, 0.25)), r3(q(v, 0.75))], cv: r3(sd(v) / mean(v)),
    zero_share: r3(v.filter((x) => x === 0).length / v.length), ci95_center: [r3(c[0]), r3(c[1])],
    per_step: { median: r3(median(stepVals)), iqr: [r3(q(stepVals, 0.25)), r3(q(stepVals, 0.75))], cv: r3(sd(stepVals) / mean(stepVals)) } }
}

// rank correlation (Spearman, average ranks)
function ranks(a) { const idx = a.map((x, i) => [x, i]).sort((x, y) => x[0] - y[0]); const r = Array(a.length); for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; for (let k = i; k <= j; k++) r[idx[k][1]] = (i + j) / 2 + 1; i = j + 1 } return r }
function spearman(x, y) { const rx = ranks(x), ry = ranks(y); const mx = mean(rx), my = mean(ry); let n = 0, dx = 0, dy = 0; for (let i = 0; i < x.length; i++) { n += (rx[i] - mx) * (ry[i] - my); dx += (rx[i] - mx) ** 2; dy += (ry[i] - my) ** 2 } return n / Math.sqrt(dx * dy) }
// share of between-step variance (one-way ICC on log values; method of moments)
function icc(rows, get) {
  const groups = groupSteps(rows).map((g) => g.map(get).filter((x) => x > 0).map(Math.log)).filter((g) => g.length > 1)
  const all = groups.flat(); const gm = mean(all); const k = groups.length; const N = all.length
  const ssb = groups.reduce((n, g) => n + g.length * (mean(g) - gm) ** 2, 0), ssw = groups.reduce((n, g) => n + g.reduce((m, x) => m + (x - mean(g)) ** 2, 0), 0)
  const msb = ssb / (k - 1), msw = ssw / (N - k); const n0 = (N - groups.reduce((n, g) => n + g.length ** 2, 0) / N) / (k - 1)
  const vb = Math.max(0, (msb - msw) / n0)
  return r3(vb / (vb + msw))
}

// difference test: after vs before, nested bootstrap of the after/before ratio (M1) or difference (M2, M3)
function compare(before, after, mark, B = BOOT) {
  const { get, stat } = MARKS[mark]; const gb = groupSteps(before), ga = groupSteps(after)
  const ratio = mark.startsWith('M1')
  const point = ratio ? stat(after.map(get)) / stat(before.map(get)) : stat(after.map(get)) - stat(before.map(get))
  const bs = []
  for (let b = 0; b < B; b++) { const x = nestedStat(gb, get, stat), y = nestedStat(ga, get, stat); bs.push(ratio ? y / x : y - x) }
  const lo = q(bs, 0.025), hi = q(bs, 0.975), nul = ratio ? 1 : 0
  // lower is better for every mark
  const verdict = hi < nul ? 'better' : lo > nul ? 'worse' : "can't tell"
  return { point: r3(point), ci95: [r3(lo), r3(hi)], verdict, before_steps: gb.length, after_steps: ga.length, before_tasks: before.length, after_tasks: after.length }
}

const POP = tasks.filter((t) => t.stratum !== 'older')
const BASE = tasks.filter((t) => t.stratum === 'baseline'), RECENT = tasks.filter((t) => t.stratum === 'recent'), OLDER = tasks.filter((t) => t.stratum === 'older')
const out = { built_from: { tasks: tasks.length, steps: steps.length }, boot: BOOT, sims: SIMS }

// 1. noise
out.noise = {}
for (const [name, set] of Object.entries({ baseline: BASE, recent: RECENT, pooled: POP, older: OLDER })) {
  out.noise[name] = {}
  for (const [m, def] of Object.entries(MARKS)) out.noise[name][m] = describe(set, def.get, def.stat)
}
out.icc_log = { M1_usd: icc(POP, MARKS.M1_usd.get), M1_tokens: icc(POP, MARKS.M1_tokens.get), M1_wall_s: icc(POP, MARKS.M1_wall_s.get) }

// 2. size
const sized = POP.filter((t) => t.size_lines > 0 && t.task_kind !== 'trial')
out.size = { tasks_with_size: sized.length, tasks_without: POP.length - sized.length }
for (const [m, def] of Object.entries(MARKS)) {
  const v = sized.map(def.get)
  const norm = sized.map((t) => def.get(t) / PER100(t))
  out.size[m] = { spearman_lines: r3(spearman(v, sized.map((t) => t.size_lines))), spearman_files: r3(spearman(v, sized.map((t) => t.files))),
    cv_raw: r3(sd(v) / mean(v)), cv_per100lines: r3(sd(norm) / mean(norm)),
    log_cv_raw: m.startsWith('M1') ? r3(sd(v.map(Math.log))) : null, log_sd_per100: m.startsWith('M1') ? r3(sd(norm.map(Math.log))) : null }
}
out.size.model_fit = { beta: BETA.map(r3), terms: ['const', 'log(lines+1)', 'log(files+1)', 'opus'], log_sd_raw: r3(sd(FIT_ROWS.map((t) => Math.log(t.usd)))), log_sd_residual: r3(sd(FIT_ROWS.map((t) => Math.log(t.usd_adj)))),
  log_sd_residual_size_only: (() => { const X = FIT_ROWS.map((t) => feat(t).slice(0, 3)); const b = ols(X, FIT_ROWS.map((t) => Math.log(t.usd))); return r3(sd(FIT_ROWS.map((t, i) => Math.log(t.usd) - X[i].reduce((n, x, j) => n + x * b[j], 0)))) })(),
  log_sd_residual_model_only: (() => { const X = FIT_ROWS.map((t) => [1, feat(t)[3]]); const b = ols(X, FIT_ROWS.map((t) => Math.log(t.usd))); return r3(sd(FIT_ROWS.map((t, i) => Math.log(t.usd) - X[i].reduce((n, x, j) => n + x * b[j], 0)))) })(),
  icc_adj: icc(POP, (t) => t.usd_adj) }
// size-normalised description for M1 usd
out.noise.pooled.M1_usd_per100lines = describe(sized, (t) => t.usd / PER100(t), median)

// 3. confounders on M1 usd (pooled population)
const by = (rows, key) => { const g = {}; for (const t of rows) (g[t[key] || 'none'] ??= []).push(t.usd); return Object.fromEntries(Object.entries(g).map(([k, v]) => [k, { n: v.length, median_usd: r3(median(v)) }])) }
out.confounders = {
  impl_model: by(POP, 'impl_model'), task_kind: by(POP, 'task_kind'), commit_map: by(POP, 'commit_map'),
  harness_versions: [...new Set(POP.map((t) => t.version))],
  text_in_force: [...new Set(POP.map((t) => t.text_in_force))].length,
  plan_size_vs_usd: r3(spearman(groupSteps(POP).map((g) => g.length), groupSteps(POP).map((g) => median(g.map((t) => t.usd))))),
  advisor: { tasks_with: POP.filter((t) => t.advisor_passes > 0).length, tasks: POP.length, usd_share: r3(POP.reduce((n, t) => n + t.advisor_usd, 0) / POP.reduce((n, t) => n + t.usd, 0)),
    by_stratum: Object.fromEntries(['baseline', 'recent'].map((s) => { const r = POP.filter((t) => t.stratum === s); return [s, { tasks_with: r.filter((t) => t.advisor_passes > 0).length, tasks: r.length, usd_share: r3(r.reduce((n, t) => n + t.advisor_usd, 0) / r.reduce((n, t) => n + t.usd, 0)) }] })) },
  plan_size_vs_task_index: r3(spearman(POP.map((t) => t.task), POP.map((t) => t.usd))),
}

// 4. false signals with no change claimed
const popSteps = steps.filter((s) => s.stratum !== 'older').sort((a, b) => a.order - b.order).map((s) => s.step)
const rowsOf = (ids) => POP.filter((t) => ids.includes(t.step))
const FS_MARKS = ['M1_usd', 'M1_adj', 'M2_fix_rounds', 'M3_escaped']
out.false_signals = { random: {}, consecutive: {} }
for (const k of [1, 3, 5, 8]) {
  out.false_signals.random['after_' + k] = {}
  for (const m of FS_MARKS) {
    let flagged = 0
    for (let s = 0; s < SIMS; s++) {
      const shuffled = [...popSteps].sort(() => rnd() - 0.5)
      const r = compare(rowsOf(shuffled.slice(k)), rowsOf(shuffled.slice(0, k)), m, 300)
      if (r.verdict !== "can't tell") flagged++
    }
    out.false_signals.random['after_' + k][m] = r3(flagged / SIMS)
  }
}
for (const m of FS_MARKS) {
  const list = []
  for (let i = 1; i < popSteps.length; i++) { const r = compare(rowsOf(popSteps.slice(0, i)), rowsOf(popSteps.slice(i)), m, 500); list.push({ split_before: popSteps[i], ...r }) }
  out.false_signals.consecutive[m] = { flagged_share: r3(list.filter((x) => x.verdict !== "can't tell").length / list.length), splits: list }
}

// 5. smallest detectable effect against the baseline: draw k "after" steps from the baseline, scale their mark by (1+d)
const DELTAS_DOWN = [-0.1, -0.2, -0.3, -0.4, -0.5, -0.6, -0.7, -0.8, -0.9]
const DELTAS_UP = [0.1, 0.2, 0.3, 0.5, 0.75, 1, 1.5, 2, 3]
const baseGroups = groupSteps(BASE)
function power(m, k, d) {
  const { get, stat } = MARKS[m]; const ratio = m.startsWith('M1'); let hit = 0
  for (let s = 0; s < SIMS; s++) {
    const ga = []; for (let i = 0; i < k; i++) { const g = pick(baseGroups); ga.push(g.map((t) => ({ v: get(t) * (1 + d) }))) }
    const gb = baseGroups.map((g) => g.map((t) => ({ v: get(t) })))
    const bs = []
    for (let b = 0; b < 300; b++) { const x = nestedStat(gb, (o) => o.v, stat), y = nestedStat(ga, (o) => o.v, stat); bs.push(ratio ? y / x : y - x) }
    const lo = q(bs, 0.025), hi = q(bs, 0.975), nul = ratio ? 1 : 0
    if (d < 0 ? hi < nul : lo > nul) hit++
  }
  return hit / SIMS
}
out.mde = {}
for (const m of ['M1_usd', 'M1_adj', 'M1_tokens', 'M2_fix_rounds', 'M3_escaped']) {
  out.mde[m] = {}
  for (const k of [1, 3, 5, 10]) {
    const down = DELTAS_DOWN.find((d) => power(m, k, d) >= 0.8) ?? null
    const up = DELTAS_UP.find((d) => power(m, k, d) >= 0.8) ?? null
    out.mde[m]['after_' + k] = { smallest_drop: down, smallest_rise: up }
  }
}

// 6. worked example, prompt #178: S28's change takes effect from the next step started after S28 (by start order)
const s28 = order.S28
const before28 = POP.filter((t) => order[t.step] <= s28 && t.stratum === 'baseline'), after28 = POP.filter((t) => order[t.step] > s28 && t.stratum === 'baseline')
const after28all = POP.filter((t) => order[t.step] > s28)
out.s28 = { before_steps: [...new Set(before28.map((t) => t.step))], after_steps_baseline: [...new Set(after28.map((t) => t.step))], after_steps_all: [...new Set(after28all.map((t) => t.step))] }
for (const m of ['M1_usd', 'M1_adj', 'M1_tokens', 'M1_wall_s', 'M2_fix_rounds', 'M3_branch_only', 'M3_escaped']) {
  out.s28[m] = { baseline_only: compare(before28, after28, m), with_recent: compare(before28, after28all, m) }
}
// size-normalised M1 for the same split
const n100 = (rows) => rows.filter((t) => t.size_lines > 0).map((t) => ({ ...t, usd: t.usd / PER100(t) }))
out.s28.M1_usd_per100lines = { baseline_only: compare(n100(before28), n100(after28), 'M1_usd'), with_recent: compare(n100(before28), n100(after28all), 'M1_usd') }
// extra, labelled: within steps after S28, tasks whose prep note was used against tasks with no note
const afterSteps = POP.filter((t) => order[t.step] > s28)
const used = afterSteps.filter((t) => t.prep === 'used'), none = afterSteps.filter((t) => t.prep === '' && t.task > 1)
out.s28.extra_prep_used_vs_no_note = {
  used: { n: used.length, first_pass_clean: r3(mean(used.map((t) => t.first_pass_clean))), median_usd: r3(median(used.map((t) => t.usd))), median_wall_s: r3(median(used.map((t) => t.wall_s))) },
  no_note_not_task1: { n: none.length, first_pass_clean: r3(mean(none.map((t) => t.first_pass_clean))), median_usd: r3(median(none.map((t) => t.usd))), median_wall_s: r3(median(none.map((t) => t.wall_s))) },
  usd_ratio_used_over_none: compare(none, used, 'M1_usd'),
}

// 7. per-step parts and the side-by-side cost estimate
out.step_parts = steps.filter((s) => s.stratum !== 'older').sort((a, b) => a.order - b.order).map((s) => {
  const tu = POP.filter((t) => t.step === s.step).reduce((n, t) => n + t.usd, 0)
  return { step: s.step, order: s.order, tasks: s.tasks, kind: s.step_kind, task_usd: r3(tu), planner_usd: s.planner_usd, branch_review_usd: s.branch_review_usd, branch_fix_usd: s.branch_fix_usd,
    unassigned_usd: s.unassigned_usd, orchestrator_usd: s.orch_status === 'missing' ? null : s.orch_usd, orchestrator: s.orch_status, orch_model: s.orch_model, wall_h: s.wall_h, branch_fix_waves: s.branch_fix_waves }
})
const stepTotals = out.step_parts.map((s) => s.task_usd + s.planner_usd + s.branch_review_usd + s.branch_fix_usd)
out.side_by_side = { median_step_usd_without_orchestrator: r3(median(stepTotals)), iqr: [r3(q(stepTotals, 0.25)), r3(q(stepTotals, 0.75))],
  median_task_usd: r3(median(POP.map((t) => t.usd))) }
fs.writeFileSync(path.join(DATA, 'results.json'), JSON.stringify(out, null, 1))
console.log('ok')
