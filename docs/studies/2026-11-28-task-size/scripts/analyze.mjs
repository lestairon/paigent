#!/usr/bin/env node
// Reads only data/tasks.csv, data/pairs.csv and the 2026-11-27 steps table; writes data/results.json.
// Usage: node analyze.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const HERE = path.dirname(fileURLToPath(import.meta.url))
const DATA = path.join(HERE, '..', 'data')
const REPO = path.resolve(HERE, '../../../..')
const { parseCsv } = await import('./build-csv.mjs')
const tasks = parseCsv(fs.readFileSync(path.join(DATA, 'tasks.csv'), 'utf8'))
const pairs = parseCsv(fs.readFileSync(path.join(DATA, 'pairs.csv'), 'utf8'))
const steps = parseCsv(fs.readFileSync(path.join(REPO, 'docs/studies/2026-11-27-pipeline-measures/data/steps.csv'), 'utf8'))
const n = (x) => (x === '' || x === undefined ? NaN : +x)
const r2 = (x, d = 2) => (Number.isFinite(x) ? +x.toFixed(d) : null)
const median = (a) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const mean = (a) => { const s = a.filter(Number.isFinite); return s.length ? s.reduce((x, y) => x + y, 0) / s.length : null }
const rank = (a) => { const idx = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]); const r = Array(a.length); for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; for (let k = i; k <= j; k++) r[idx[k][1]] = (i + j) / 2 + 1; i = j + 1 } return r }
const pearson = (x, y) => { const mx = mean(x), my = mean(y); let a = 0, b = 0, c = 0; for (let i = 0; i < x.length; i++) { a += (x[i] - mx) * (y[i] - my); b += (x[i] - mx) ** 2; c += (y[i] - my) ** 2 } return a / Math.sqrt(b * c) }
const spearman = (x, y) => { const ok = x.map((v, i) => Number.isFinite(v) && Number.isFinite(y[i])); const xs = x.filter((_, i) => ok[i]), ys = y.filter((_, i) => ok[i]); return { rho: r2(pearson(rank(xs), rank(ys))), n: xs.length } }
// seeded RNG for the bootstrap
let seed = 51; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }

const pop = tasks.filter((t) => n(t.size_lines) > 0)
const out = { population: { tasks: tasks.length, sized: pop.length, steps: new Set(tasks.map((t) => t.step)).size } }
const outcome = (t) => ({ fix: n(t.fix_rounds) > 0 ? 1 : 0, fixes: n(t.fix_rounds), imp: n(t.first_critical) + n(t.first_important) > 0 ? 1 : 0, minor: n(t.first_minor), bft: t.branch_fix_touch === '' ? NaN : n(t.branch_fix_touch) > 0 ? 1 : 0, m3b: n(t.m3_branch), m3: n(t.m3_total), usd: n(t.usd), wall: n(t.wall_s) })

// ---------- 1. size against outcome ----------
const sizes = pop.map((t) => n(t.size_lines)).sort((a, b) => a - b)
const cut = [0.25, 0.5, 0.75].map((p) => sizes[Math.floor(p * (sizes.length - 1))])
const band = (s) => (s <= cut[0] ? 'Q1' : s <= cut[1] ? 'Q2' : s <= cut[2] ? 'Q3' : 'Q4')
function table(list) {
  const o = list.map(outcome)
  return { n: list.length, size_median: median(list.map((t) => n(t.size_lines))), fix_rate: r2(mean(o.map((x) => x.fix))), fix_n: o.filter((x) => x.fix).length, imp_rate: r2(mean(o.map((x) => x.imp))), imp_n: o.filter((x) => x.imp).length, minor_mean: r2(mean(o.map((x) => x.minor))), branch_fix_rate: r2(mean(o.map((x) => x.bft))), m3_branch_mean: r2(mean(o.map((x) => x.m3b))), m3_total_mean: r2(mean(o.map((x) => x.m3))), usd_median: r2(median(o.map((x) => x.usd))), wall_median: median(o.map((x) => x.wall)) }
}
out.quartile_cuts = cut
out.by_quartile = Object.fromEntries(['Q1', 'Q2', 'Q3', 'Q4'].map((q) => [q, table(pop.filter((t) => band(n(t.size_lines)) === q))]))
out.by_quartile_model = {}
for (const m of ['sonnet', 'opus']) out.by_quartile_model[m] = Object.fromEntries(['Q1', 'Q2', 'Q3', 'Q4'].map((q) => [q, table(pop.filter((t) => t.impl_model === m && band(n(t.size_lines)) === q))]))
out.by_kind = Object.fromEntries([...new Set(pop.map((t) => t.task_kind))].map((k) => [k, table(pop.filter((t) => t.task_kind === k))]))
const corr = {}
for (const k of ['fix', 'imp', 'minor', 'bft', 'm3b', 'm3', 'usd', 'wall']) {
  corr[k] = { lines: spearman(pop.map((t) => n(t.size_lines)), pop.map((t) => outcome(t)[k])), files: spearman(pop.map((t) => n(t.files_changed)), pop.map((t) => outcome(t)[k])) }
  for (const m of ['sonnet', 'opus']) { const l = pop.filter((t) => t.impl_model === m); corr[k]['lines_' + m] = spearman(l.map((t) => n(t.size_lines)), l.map((t) => outcome(t)[k])) }
}
out.spearman = corr
// within step: size rank inside its step (0 smallest .. 1 largest) against outcomes
const bySt = new Map(); for (const t of pop) { if (!bySt.has(t.step)) bySt.set(t.step, []); bySt.get(t.step).push(t) }
const within = []
for (const [, l] of bySt) { if (l.length < 2) continue; const r = rank(l.map((t) => n(t.size_lines))); l.forEach((t, i) => within.push({ t, pr: (r[i] - 1) / (l.length - 1) })) }
out.within_step = { n: within.length }
for (const k of ['fix', 'imp', 'minor', 'm3b', 'usd']) out.within_step[k] = spearman(within.map((x) => x.pr), within.map((x) => outcome(x.t)[k]))
out.within_step.top_half = table(within.filter((x) => x.pr > 0.5).map((x) => x.t))
out.within_step.bottom_half = table(within.filter((x) => x.pr < 0.5).map((x) => x.t))
// step-level bootstrap of the difference in fix rate and important rate, top quartile against the rest
function boot(f, B = 2000) { const st = [...bySt.keys()]; const v = []; for (let b = 0; b < B; b++) { const draw = []; for (let i = 0; i < st.length; i++) draw.push(...bySt.get(st[Math.floor(rnd() * st.length)])); const x = f(draw); if (Number.isFinite(x)) v.push(x) } v.sort((a, b) => a - b); return [r2(v[Math.floor(0.025 * v.length)]), r2(v[Math.floor(0.975 * v.length)])] }
const diff = (k, thr) => (l) => mean(l.filter((t) => n(t.size_lines) > thr).map((t) => outcome(t)[k])) - mean(l.filter((t) => n(t.size_lines) <= thr).map((t) => outcome(t)[k]))
out.boot_top_quartile = {}
for (const k of ['fix', 'imp', 'm3b']) out.boot_top_quartile[k] = { point: r2(diff(k, cut[2])(pop)), ci95: boot(diff(k, cut[2])) }
out.largest = pop.filter((t) => n(t.size_lines) >= 500).sort((a, b) => n(b.size_lines) - n(a.size_lines)).map((t) => ({ step: t.step, task: +t.task, lines: n(t.size_lines), files: n(t.files_changed), model: t.impl_model, kind: t.task_kind, fix: n(t.fix_rounds), faults: t.faults, imp: n(t.first_critical) + n(t.first_important), minor: n(t.first_minor), m3b: t.m3_branch, usd: n(t.usd) }))
out.fixed_tasks = tasks.filter((t) => n(t.fix_rounds) > 0).map((t) => ({ step: t.step, task: +t.task, lines: n(t.size_lines), model: t.impl_model, kind: t.task_kind, fix: n(t.fix_rounds), faults: t.faults, fix_usd: r2(n(t.fix_usd) + n(t.rerev_usd)), usd: n(t.usd) }))
out.fault_by_half = {}
for (const [name, l] of [['small', pop.filter((t) => n(t.size_lines) <= cut[1])], ['large', pop.filter((t) => n(t.size_lines) > cut[1])]]) { const f = l.flatMap((t) => t.faults ? t.faults.split(' ') : []); out.fault_by_half[name] = Object.fromEntries([...new Set(f)].map((k) => [k, f.filter((x) => x === k).length])) }

// ---------- 2. fixed and per-line cost ----------
// within-step least squares of log dollars on log lines and an Opus dummy (step means removed)
function fitLog(list, ycol) {
  const rows = list.filter((t) => n(t[ycol]) > 0 && n(t.size_lines) > 0)
  const g = new Map(); for (const t of rows) { if (!g.has(t.step)) g.set(t.step, []); g.get(t.step).push(t) }
  const X = [], Y = []
  for (const [, l] of g) { const mx = mean(l.map((t) => Math.log(n(t.size_lines)))), mo = mean(l.map((t) => t.impl_model === 'opus' ? 1 : 0)), my = mean(l.map((t) => Math.log(n(t[ycol])))); for (const t of l) { X.push([Math.log(n(t.size_lines)) - mx, (t.impl_model === 'opus' ? 1 : 0) - mo]); Y.push(Math.log(n(t[ycol])) - my) } }
  const s = [[0, 0], [0, 0]], b = [0, 0]; X.forEach((x, i) => { s[0][0] += x[0] * x[0]; s[0][1] += x[0] * x[1]; s[1][1] += x[1] * x[1]; b[0] += x[0] * Y[i]; b[1] += x[1] * Y[i] }); s[1][0] = s[0][1]
  const det = s[0][0] * s[1][1] - s[0][1] * s[1][0]
  return { n: rows.length, lines_exp: r2((b[0] * s[1][1] - b[1] * s[0][1]) / det, 3), opus_factor: r2(Math.exp((s[0][0] * b[1] - s[1][0] * b[0]) / det), 2) }
}
out.cost_fit = { usd: fitLog(pop, 'usd'), impl_usd: fitLog(pop, 'impl_usd'), rev_usd: fitLog(pop, 'rev_usd') }
// linear fixed cost: Theil-Sen line of first implementer + first reviewer dollars on lines, per model
function theil(list, ycol) {
  const pts = list.filter((t) => Number.isFinite(n(t[ycol])) && n(t.size_lines) > 0).map((t) => [n(t.size_lines), n(t[ycol])])
  const sl = []; for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (pts[j][0] !== pts[i][0]) sl.push((pts[j][1] - pts[i][1]) / (pts[j][0] - pts[i][0]))
  const m = median(sl); const c = median(pts.map(([x, y]) => y - m * x))
  return { n: pts.length, fixed_usd: r2(c), per_100_lines_usd: r2(m * 100), median_lines: median(pts.map((p) => p[0])), share_fixed_at_median: r2(c / (c + m * median(pts.map((p) => p[0])))) }
}
for (const t of pop) t.pair_usd = String(n(t.impl_usd) + n(t.rev_usd))
out.fixed_cost = {}
for (const m of ['sonnet', 'opus']) { const l = pop.filter((t) => t.impl_model === m && t.impl_usd !== ''); out.fixed_cost[m] = { impl_plus_review: theil(l, 'pair_usd'), impl: theil(l, 'impl_usd'), review: theil(l, 'rev_usd') } }
// first-turn cache write, a floor on a spawn's startup
out.first_turn = { impl_first_w_median: median(tasks.map((t) => n(t.impl_first_w))), rev_first_w_median: median(tasks.map((t) => n(t.rev_first_w))) }
// orchestrator dollars against tasks, over steps with an orchestrator figure
const os = steps.filter((s) => ['baseline', 'recent'].includes(s.stratum) && s.orch_status === 'whole')
out.orchestrator = { steps: os.length, spearman_tasks: spearman(os.map((s) => n(s.tasks)), os.map((s) => n(s.orch_usd))), theil: (() => { const pts = os.map((s) => [n(s.tasks), n(s.orch_usd)]); const sl = []; for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (pts[j][0] !== pts[i][0]) sl.push((pts[j][1] - pts[i][1]) / (pts[j][0] - pts[i][0])); const m = median(sl); return { per_task_usd: r2(m), fixed_usd: r2(median(pts.map(([x, y]) => y - m * x))) } })() }

// ---------- 3. merge candidates ----------
const tk = new Map(tasks.map((t) => [t.step + '|' + t.task, t]))
const fixRate = mean(pop.map((t) => outcome(t).fix))
const fixCost = median(tasks.filter((t) => n(t.fix_rounds) > 0).map((t) => n(t.fix_usd) + n(t.rerev_usd)))
const exp = out.cost_fit.usd.lines_exp, opusF = out.cost_fit.usd.opus_factor
// expected fix cost per task by size band, from the tasks' own fix-round dollars (fix implementer + re-review)
const BANDS = [[0, cut[0]], [cut[0], cut[1]], [cut[1], cut[2]], [cut[2], 800], [800, Infinity]]
const bandOf = (l) => BANDS.findIndex(([a, b]) => l > a && l <= b)
const fixUsd = (t) => (n(t.fix_rounds) > 0 ? (n(t.fix_usd) || 0) + (n(t.rerev_usd) || 0) : 0)
out.fix_by_band = BANDS.map(([a, b], i) => { const l = pop.filter((t) => bandOf(n(t.size_lines)) === i && t.impl_usd !== ''); return { lines: a + '-' + (b === Infinity ? 'up' : b), n: l.length, fix_rate: r2(mean(l.map((t) => (n(t.fix_rounds) > 0 ? 1 : 0)))), expected_fix_usd: r2(mean(l.map(fixUsd)), 3) } })
const expFix = (l) => out.fix_by_band[bandOf(l)].expected_fix_usd
const MAX_SEEN = Math.max(...pop.map((t) => n(t.size_lines)))
out.max_task_lines = MAX_SEEN
const FC = { sonnet: out.fixed_cost.sonnet.impl_plus_review, opus: out.fixed_cost.opus.impl_plus_review }
const ORCH = Math.max(0, out.orchestrator.theil.per_task_usd)
const routeS39 = (t) => { const p = t.plan_paths ? t.plan_paths.split(' ') : []; return p.length > 3 || p.some((f) => f.startsWith('crates/') || f.endsWith('.rs')) ? 'opus' : 'sonnet' }
function mergeEstimate(list, rule, cap = Infinity) {
  // greedy runs inside one step: task b joins task a's run when the pair (a, b) passes the rule
  const runs = []
  const bys = new Map(); for (const p of list) { if (!bys.has(p.step)) bys.set(p.step, []); bys.get(p.step).push(p) }
  for (const [st, ps] of bys) {
    let run = null
    const flush = () => { if (run && run.tasks.length > 1) runs.push(run); run = null }
    // a pair passes only when both tasks have a size and dollars, so a run is cut at an unmapped task
    const ok = (p) => [p.a, p.b].every((k) => { const t = tk.get(st + '|' + k); return t && n(t.size_lines) > 0 && n(t.usd) > 0 })
    for (const p of ps) { if (rule(p) && ok(p)) { if (run && run.tasks[run.tasks.length - 1] !== +p.a) flush(); if (!run) run = { step: st, tasks: [+p.a] }; run.tasks.push(+p.b) } else flush() }
    flush()
  }
  let saved = 0, savedS39 = 0, removed = 0, toOpus = 0, skipped = 0, actualSum = 0, linSaved = 0, linSavedS39 = 0, orchSaved = 0
  const steps = new Set(), detail = []
  for (const run of runs) {
    const ts = run.tasks.map((k) => tk.get(run.step + '|' + k))
    if (ts.some((t) => !t || !(n(t.size_lines) > 0) || !(n(t.usd) > 0))) { skipped++; continue }
    if (ts.reduce((a, t) => a + n(t.size_lines), 0) > cap) { skipped++; continue }
    const actual = ts.reduce((a, t) => a + n(t.usd), 0)
    const pred = (lines) => Math.pow(lines, exp)
    const sumPred = ts.reduce((a, t) => a + pred(n(t.size_lines)), 0)
    const lines = ts.reduce((a, t) => a + n(t.size_lines), 0)
    // the size law, anchored to the run's own total: merged = actual * pred(sum) / sum(pred)
    const merged = actual * pred(lines) / sumPred
    // a fix round on the merged task re-reads the merged diff: expected extra fix cost
    // expected fix dollars of the merged task (its band) against the sum over the separate tasks (their bands)
    // floored at 0: merging is never credited with fewer fix dollars than the separate tasks had
    const extraFix = Math.max(0, expFix(lines) - ts.reduce((a, t) => a + expFix(n(t.size_lines)), 0))
    const allSonnet = ts.every((t) => t.impl_model === 'sonnet')
    const paths = new Set(ts.flatMap((t) => (t.plan_paths ? t.plan_paths.split(' ') : [])))
    const rust = [...paths].some((f) => f.startsWith('crates/') || f.endsWith('.rs'))
    const opusAfter = paths.size > 3 || rust
    const mergedS39 = allSonnet && opusAfter ? merged * opusF : merged
    if (allSonnet && opusAfter) toOpus++
    saved += actual - merged - extraFix; savedS39 += actual - mergedS39 - extraFix; actualSum += actual
    // linear law: implementer plus first review = fixed(model) + per line(model) * lines; merging drops all fixed parts but one
    const lin = (m, l) => FC[m].fixed_usd + FC[m].per_100_lines_usd * l / 100
    const linActual = ts.reduce((a, t) => a + lin(t.impl_model === 'opus' ? 'opus' : 'sonnet', n(t.size_lines)), 0)
    const mAsPractised = ts.some((t) => t.impl_model === 'opus') ? 'opus' : 'sonnet'
    const mS39 = opusAfter ? 'opus' : 'sonnet'
    linSaved += linActual - lin(mAsPractised, lines) - extraFix
    linSavedS39 += ts.reduce((a, t) => a + lin(routeS39(t), n(t.size_lines)), 0) - lin(mS39, lines) - extraFix
    orchSaved += (ts.length - 1) * ORCH
    removed += ts.length - 1; steps.add(run.step)
    detail.push({ step: run.step, tasks: run.tasks.join('+'), lines, paths: paths.size, models: ts.map((t) => t.impl_model[0]).join(''), fixes: ts.map((t) => n(t.fix_rounds)).join(','), actual: r2(actual), merged: r2(merged), merged_s39: r2(mergedS39), extra_fix: r2(extraFix) })
  }
  return { runs: runs.length - skipped, tasks_removed: removed, steps: steps.size, actual_usd: r2(actualSum), linear_saved_usd: r2(linSaved), linear_saved_usd_under_s39_routing: r2(linSavedS39), orchestrator_saved_usd: r2(orchSaved), power_saved_usd: r2(saved), power_saved_usd_under_s39_routing: r2(savedS39), runs_moved_to_opus: toOpus, skipped_runs: skipped, detail }
}
const nonRust = (p) => !+p.rust
out.apart_reason_fires = { pairs: pairs.filter((p) => +p.shared_tests > 0 && +p.shared > 0).length, steps: new Set(pairs.filter((p) => +p.shared_tests > 0).map((p) => p.step)).size }
out.pairs = { total: pairs.length, shared_path: pairs.filter((p) => +p.shared > 0).length, shared_test: pairs.filter((p) => +p.shared_tests > 0).length, shared_path_same_kind: pairs.filter((p) => +p.shared > 0 && p.kind_a === p.kind_b).length }
out.fix_rate_all = r2(fixRate); out.fix_cost_median = r2(fixCost)
out.merge = {
  shared_test: mergeEstimate(pairs, (p) => +p.shared_tests > 0),
  shared_test_same_kind_no_rust: mergeEstimate(pairs, (p) => +p.shared_tests > 0 && p.kind_a === p.kind_b && !+p.rust),
  shared_test_same_kind_no_rust_in_range: mergeEstimate(pairs, (p) => +p.shared_tests > 0 && p.kind_a === p.kind_b && !+p.rust, MAX_SEEN),
  shared_path_same_kind_in_range: mergeEstimate(pairs, (p) => +p.shared > 0 && p.kind_a === p.kind_b, MAX_SEEN),
  shared_path: mergeEstimate(pairs, (p) => +p.shared > 0),
  shared_path_same_kind: mergeEstimate(pairs, (p) => +p.shared > 0 && p.kind_a === p.kind_b),
}
const totalUsd = pop.reduce((a, t) => a + n(t.usd), 0)
out.task_usd_total_sized = r2(totalUsd)
out.pair_outcomes = {}
for (const [name, f] of [['shared_path', (p) => +p.shared > 0], ['no_shared_path', (p) => +p.shared === 0]]) { const l = pairs.filter(f); out.pair_outcomes[name] = { pairs: l.length, either_fix: r2(mean(l.map((p) => (+p.fix_a > 0 || +p.fix_b > 0) ? 1 : 0))), size_sum_median: median(l.map((p) => +p.size_sum)) } }

// ---------- 4. tasks per plan ----------
out.tasks_per_step = Object.fromEntries([...new Set(tasks.map((t) => t.step))].map((s) => [s, tasks.filter((t) => t.step === s).length]))
// does the count track the work? step-level rank correlation of task count with the step's changed lines
const stl = [...new Set(tasks.map((t) => t.step))].map((s) => { const l = tasks.filter((t) => t.step === s); return { s, k: l.length, lines: l.reduce((a, t) => a + (n(t.size_lines) || 0), 0), usd: l.reduce((a, t) => a + (n(t.usd) || 0), 0) } }).filter((x) => x.lines > 0)
const CHILD = new Set(['S21', 'S22', 'S23', 'S24', 'S25', 'S26', 'S27', 'S28', 'S29', 'S30', 'S31', 'S43', 'S44', 'S45', 'S46'])
out.split_children = { children: median(stl.filter((x) => CHILD.has(x.s)).map((x) => x.lines / x.k)), others: median(stl.filter((x) => !CHILD.has(x.s)).map((x) => x.lines / x.k)), n_children: stl.filter((x) => CHILD.has(x.s)).length, n_others: stl.filter((x) => !CHILD.has(x.s)).length, others_steps: stl.filter((x) => !CHILD.has(x.s)).map((x) => x.s).join(' '), children_tasks_median: median(stl.filter((x) => CHILD.has(x.s)).map((x) => x.k)), others_tasks_median: median(stl.filter((x) => !CHILD.has(x.s)).map((x) => x.k)) }
out.count_vs_work = { steps: stl.length, spearman_tasks_lines: spearman(stl.map((x) => x.k), stl.map((x) => x.lines)), lines_per_task: stl.map((x) => ({ step: x.s, tasks: x.k, lines: x.lines, per_task: Math.round(x.lines / x.k) })).sort((a, b) => a.per_task - b.per_task) }
fs.writeFileSync(path.join(DATA, 'results.json'), JSON.stringify(out, null, 1) + '\n')
console.log(JSON.stringify(out))
