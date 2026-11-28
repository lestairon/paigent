#!/usr/bin/env node
// Reads only data/*.csv of this study (built by build.mjs) and the 2026-11-27 escapes.csv; writes data/results.json.
// Every number in study.md comes from results.json. Usage: node analyze.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const HERE = path.dirname(fileURLToPath(import.meta.url))
const D = path.join(HERE, '..', 'data')
const csv = (f) => { const [h, ...b] = fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => l.split(',')); return b.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i] ?? '']))) }
const P = { opus: { in: 4, w5: 5, rd: 0.2, out: 20 }, sonnet: { in: 2, w5: 2.5, rd: 0.1, out: 10 }, haiku: { in: 0.1, w5: 0.125, rd: 0.01, out: 0.5 } }
const by = (a, f) => a.reduce((m, x) => { const k = f(x); (m[k] ??= []).push(x); return m }, {})
const sum = (a, f) => a.reduce((s, x) => s + (typeof f === 'string' ? +x[f] || 0 : f(x)), 0)
const qt = (a, p) => { const s = a.map(Number).sort((x, y) => x - y); return s.length ? s[Math.round((s.length - 1) * p)] : null }
const med = (a) => qt(a, 0.5)
const r2 = (x) => Math.round(x * 100) / 100
const rate = (k, n) => ({ k, n, pct: n ? Math.round((1000 * k) / n) / 10 : null })
const POP = new Set(['baseline', 'recent', 'new'])
const all = csv(path.join(D, 'tasks.csv')), tasks = all.filter((t) => POP.has(t.stratum))
const reviews = csv(path.join(D, 'reviews.csv')).filter((r) => POP.has(r.stratum))
const spawns = csv(path.join(D, 'spawns.csv'))
const cases = csv(path.join(D, 'cases.csv'))
const escapes = csv(path.join(HERE, '../../2026-11-27-pipeline-measures/data/escapes.csv'))
const popSteps = new Set(tasks.map((t) => t.step))
const K = { planner: 'plan', plan: 'plan', 'fix-review': 're-review', 're-review': 're-review', 'branch-fix-review': 'branch-re-review', 'branch-re-review': 'branch-re-review' }
const kindOf = (s) => K[s.kind] || s.kind
const popSpawns = spawns.filter((s) => popSteps.has(s.step))
const first = Object.fromEntries(reviews.filter((r) => r.section === '1').map((r) => [r.step + '|' + r.task, r]))
const ci = (t) => { const r = first[t.step + '|' + t.task]; return r ? +r.critical + +r.important : 0 }
// fix rounds that were not a fix of the task's own work: S31 T8 (owner stopped try 1; try 2 is a first try), S35 T1 (pre-existing red test on main)
const NOT_FIX = new Set(['S31|8', 'S35|1'])
const fixed = (t) => +t.fix_rounds > 0 && !NOT_FIX.has(t.step + '|' + t.task)
const R = {}

// ---- 0. population and the stated rule ----
R.population = { tasks: tasks.length, steps: popSteps.size, by_stratum: Object.fromEntries(Object.entries(by(tasks, (t) => t.stratum)).map(([k, v]) => [k, v.length])),
  brief_present: tasks.filter((t) => t.brief_chars !== '').length, files_parsed: tasks.filter((t) => t.plan_files_found === '1').length,
  brief_chars: { p10: qt(tasks.map((t) => t.brief_chars), 0.1), med: med(tasks.map((t) => t.brief_chars)), p90: qt(tasks.map((t) => t.brief_chars), 0.9), max: Math.max(...tasks.map((t) => +t.brief_chars)), over_12k: tasks.filter((t) => +t.brief_chars > 12000).length },
  plan_files: Object.fromEntries(Object.entries(by(tasks, (t) => +t.plan_files >= 6 ? '6+' : t.plan_files)).map(([k, v]) => [k, v.length])),
  plan_files_claude_ge3: tasks.filter((t) => +t.plan_files_claude >= 3).length,
  planned_kind: Object.fromEntries(Object.entries(by(tasks, (t) => t.planned_kind)).map(([k, v]) => [k, v.length])),
  saboteur_tasks: tasks.filter((t) => t.saboteur === '1').length, saboteur_in_text: tasks.filter((t) => t.saboteur_in_text === '1').length,
  pairs: Object.fromEntries(Object.entries(by(tasks, (t) => t.impl_model + '/' + t.review_model)).map(([k, v]) => [k, v.length])) }
const rulePred = (t) => (+t.plan_files_claude >= 3 || +t.brief_chars > 12000 ? 'opus' : 'sonnet')
R.rule = { agree: tasks.filter((t) => rulePred(t) === t.impl_model).length, n: tasks.length,
  table: Object.fromEntries(Object.entries(by(tasks, (t) => 'rule ' + rulePred(t) + ' -> used ' + t.impl_model)).map(([k, v]) => [k, v.length])) }
R.spawn_features_by_model = Object.fromEntries(Object.entries(by(tasks, (t) => t.impl_model)).map(([m, v]) => [m, { n: v.length, brief_med: med(v.map((t) => t.brief_chars)), files_med: med(v.map((t) => t.plan_files)), claude_files_med: med(v.map((t) => t.plan_files_claude)), size_med_hindsight: med(v.filter((t) => +t.size_lines > 0).map((t) => t.size_lines)) }]))

// ---- 1. fix rounds and findings by implementer model ----
R.q1 = {}
for (const [m, v] of Object.entries(by(tasks, (t) => t.impl_model))) {
  R.q1[m] = { tasks: v.length, fix_any_raw: rate(v.filter((t) => +t.fix_rounds > 0).length, v.length), fix_own: rate(v.filter(fixed).length, v.length),
    fix_rounds_total: sum(v, 'fix_rounds'), first_review_imp_plus: rate(v.filter((t) => ci(t) > 0).length, v.length),
    branch_fix_touch: v.filter((t) => +t.branch_fix_touch > 0).length }
}
// first-try faults from Attempts (cases.csv), own fix rounds only
R.q1_faults = Object.fromEntries(Object.entries(by(cases.filter((c) => +c.fix_rounds > 0 && !NOT_FIX.has(c.step + '|' + c.task)), (c) => c.impl_model)).map(([m, v]) => [m, by(v, (c) => c.faults.split(' ')[0])]).map(([m, g]) => [m, Object.fromEntries(Object.entries(g).map(([k, x]) => [k, x.length]))]))
// within-step: steps in which both models implemented at least two tasks
const ws = []
for (const [st, v] of Object.entries(by(tasks, (t) => t.step))) {
  const s = v.filter((t) => t.impl_model === 'sonnet'), o = v.filter((t) => t.impl_model === 'opus')
  if (s.length >= 2 && o.length >= 2) ws.push({ step: st, sonnet: s.length, sonnet_fix: s.filter(fixed).length, sonnet_ci: s.filter((t) => ci(t) > 0).length, opus: o.length, opus_fix: o.filter(fixed).length, opus_ci: o.filter((t) => ci(t) > 0).length,
    sonnet_brief_med: med(s.map((t) => t.brief_chars)), opus_brief_med: med(o.map((t) => t.brief_chars)), sonnet_files_med: med(s.map((t) => t.plan_files)), opus_files_med: med(o.map((t) => t.plan_files)) })
}
R.q1_within_step = { steps: ws, totals: { sonnet: sum(ws, 'sonnet'), sonnet_fix: sum(ws, 'sonnet_fix'), sonnet_ci: sum(ws, 'sonnet_ci'), opus: sum(ws, 'opus'), opus_fix: sum(ws, 'opus_fix'), opus_ci: sum(ws, 'opus_ci') } }
// features of fix-round tasks against the rest, per model
R.q1_case_features = Object.fromEntries(['sonnet', 'opus'].map((m) => { const v = tasks.filter((t) => t.impl_model === m); const c = v.filter((t) => fixed(t) || ci(t) > 0), n = v.filter((t) => !(fixed(t) || ci(t) > 0))
  const f = (a) => ({ n: a.length, brief_med: med(a.map((t) => t.brief_chars)), files_med: med(a.map((t) => t.plan_files)), claude_files_med: med(a.map((t) => t.plan_files_claude)) })
  return [m, { cases: f(c), rest: f(n) }] }))

// ---- 2. token volumes and downgrade pricing ----
const terc = [qt(tasks.map((t) => t.brief_chars), 1 / 3), qt(tasks.map((t) => t.brief_chars), 2 / 3)]
const bin = (t) => (+t.brief_chars <= terc[0] ? 'small' : +t.brief_chars <= terc[1] ? 'mid' : 'large')
R.brief_bins = terc
const vol = (v, pre) => ({ n: v.length, turns_med: med(v.map((t) => t[pre + '_turns'])), rd_med: med(v.map((t) => t[pre + '_rd'])), w_med: med(v.map((t) => t[pre + '_w'])), out_med: med(v.map((t) => t[pre + '_out'])), usd_med: r2(med(v.map((t) => t[pre + '_usd']))), usd_mean: r2(sum(v, pre + '_usd') / v.length) })
R.q2_volumes = {}
for (const pre of ['impl', 'rev']) for (const [k, v] of Object.entries(by(tasks.filter((t) => +t[pre + '_turns'] > 0), (t) => bin(t) + ' ' + (pre === 'impl' ? t.impl_model : t.review_model)))) R.q2_volumes[pre + ' ' + k] = vol(v, pre)
R.q2_pairs = Object.fromEntries(['sonnet/sonnet', 'opus/opus'].map((p) => { const v = tasks.filter((t) => t.impl_model + '/' + t.review_model === p); return [p, { n: v.length, own_usd: r2(sum(v, 'own_usd')), own_usd_med: r2(med(v.map((t) => t.own_usd))), adv_usd: r2(sum(v, 'adv_usd')), adv_n: sum(v, 'adv_n'), impl: vol(v, 'impl'), rev: vol(v, 'rev') }] }))
// advisor by agent model
R.q2_advisor = {}
for (const [k, v] of Object.entries(by(popSpawns.filter((s) => ['implementer', 'reviewer'].includes(s.agent) && ['sonnet', 'opus'].includes(s.model)), (s) => s.agent + ' ' + s.model)))
  R.q2_advisor[k] = { spawns: v.length, with_advisor: v.filter((s) => +s.adv_n > 0).length, calls: sum(v, 'adv_n'), on_opus: sum(v, 'adv_opus'), on_sonnet: sum(v, 'adv_sonnet'), adv_usd: r2(sum(v, 'adv_usd')), own_usd: r2(sum(v, 'usd')), adv_usd_per_spawn: r2(sum(v, 'adv_usd') / v.length) }
// downgrade candidates: Opus implementer, own fix 0, first review no critical/important, no branch fix touch, size within p75 of clean Sonnet tasks, planned kind Sonnet handled clean >= 3 times
const sClean = tasks.filter((t) => t.impl_model === 'sonnet' && !fixed(t) && ci(t) === 0)
const sizeCap = qt(sClean.filter((t) => +t.size_lines > 0).map((t) => t.size_lines), 0.75)
const okKinds = Object.entries(by(sClean, (t) => t.planned_kind)).filter(([, v]) => v.length >= 3).map(([k]) => k)
const cand = tasks.filter((t) => t.impl_model === 'opus' && !fixed(t) && ci(t) === 0 && !(+t.branch_fix_touch > 0) && +t.size_lines > 0 && +t.size_lines <= sizeCap && okKinds.includes(t.planned_kind))
const sGroup = (pre, b) => tasks.filter((t) => (pre === 'impl' ? t.impl_model : t.review_model) === 'sonnet' && +t[pre + '_turns'] > 0 && bin(t) === b)
let saveLo = 0, saveHi = 0, obs = 0
for (const t of cand) {
  for (const pre of ['impl', 'rev']) {
    if ((pre === 'impl' ? t.impl_model : t.review_model) !== 'opus') continue
    const g = sGroup(pre, bin(t)); const m = med(g.map((x) => x[pre + '_usd'])), mean = sum(g, pre + '_usd') / g.length
    obs += +t[pre + '_usd']; saveLo += +t[pre + '_usd'] - Math.max(m, mean); saveHi += +t[pre + '_usd'] - Math.min(m, mean)
  }
}
const naive = sum(cand, (t) => (+t.impl_usd + (t.review_model === 'opus' ? +t.rev_usd : 0)) * 0.5)
R.q2_downgrade = { size_cap_lines_hindsight: sizeCap, kinds: okKinds, candidates: cand.length, of_opus_impl: tasks.filter((t) => t.impl_model === 'opus').length,
  list: cand.map((t) => t.step + ' T' + t.task), observed_usd: r2(obs), saving_usd: [r2(saveLo), r2(saveHi)], naive_price_ratio_saving: r2(naive),
  adv_usd_on_candidates: r2(sum(cand, 'adv_usd')), spawn_time_features: { brief_med: med(cand.map((t) => t.brief_chars)), files_med: med(cand.map((t) => t.plan_files)), claude_files_med: med(cand.map((t) => t.plan_files_claude)) } }
R.q2_sonnet_failures = cases.filter((c) => c.impl_model === 'sonnet').map((c) => ({ task: c.step + ' T' + c.task, kind: c.task_kind, review: c.review_model, fix: +c.fix_rounds, ci: +c.first_critical + +c.first_important, brief: +c.brief_chars, files: +c.plan_files, claude: +c.plan_files_claude, faults: c.faults, not_own_fix: NOT_FIX.has(c.step + '|' + c.task) }))
R.q2_opus_failures = cases.filter((c) => c.impl_model === 'opus').map((c) => ({ task: c.step + ' T' + c.task, kind: c.task_kind, review: c.review_model, fix: +c.fix_rounds, ci: +c.first_critical + +c.first_important, brief: +c.brief_chars, files: +c.plan_files, claude: +c.plan_files_claude, faults: c.faults }))

// ---- 3. reviews ----
// first-try fault (proposed by the reviewer) against the first reviewer's model, own fix rounds only
R.q3_fault_by_reviewer = Object.fromEntries(Object.entries(by(cases.filter((c) => +c.fix_rounds > 0 && !NOT_FIX.has(c.step + '|' + c.task)), (c) => 'review ' + c.review_model)).map(([m, v]) => [m, Object.fromEntries(Object.entries(by(v, (c) => c.faults.split(' ')[0])).map(([k, x]) => [k, x.length]))]))
R.q3_first_review = Object.fromEntries(Object.entries(by(tasks.filter((t) => first[t.step + '|' + t.task]), (t) => t.review_model)).map(([m, v]) => [m, { reviews: v.length, imp_plus: rate(v.filter((t) => ci(t) > 0).length, v.length), changes_requested: v.filter((t) => first[t.step + '|' + t.task].verdict === 'changes_requested').length, minor_mean: r2(sum(v, (t) => +first[t.step + '|' + t.task].minor) / v.length) }]))
R.q3_by_pair = Object.fromEntries(Object.entries(by(tasks.filter((t) => first[t.step + '|' + t.task]), (t) => t.impl_model + '/' + t.review_model)).map(([m, v]) => [m, rate(v.filter((t) => ci(t) > 0).length, v.length)]))
R.q3_parse = Object.fromEntries(Object.entries(by(reviews.filter((r) => r.section === '1'), (r) => r.method + ' read ' + r.read)).map(([k, v]) => [k, v.length]))
// escapes: branch-review findings and later records, attributed to tasks
const tk = Object.fromEntries(tasks.map((t) => [t.step + '|' + t.task, t]))
const escRows = []
for (const e of escapes) for (const n of e.tasks.split(' ').filter(Boolean)) { const t = tk[e.step + '|' + n]; if (t) escRows.push({ ...e, task: n, review_model: t.review_model, impl_model: t.impl_model }) }
R.q3_escapes = Object.fromEntries(Object.entries(by(escRows, (e) => e.source + ' ' + e.severity)).map(([k, v]) => [k, Object.fromEntries(Object.entries(by(v, (e) => 'review ' + e.review_model)).map(([m, x]) => [m, x.length]))]))
R.q3_escape_findings = {}
for (const e of escapes) {
  const ts = e.tasks.split(' ').filter(Boolean).map((n) => tk[e.step + '|' + n]).filter(Boolean)
  if (!popSteps.has(e.step)) continue
  const ms = [...new Set(ts.map((t) => t.review_model))].sort().join('+') || 'unattributed'
  const k = e.source + ' ' + e.severity; (R.q3_escape_findings[k] ??= {})[ms] = ((R.q3_escape_findings[k] ??= {})[ms] || 0) + 1
}
R.q3_escape_important_findings = escapes.filter((e) => popSteps.has(e.step) && e.severity === 'important').map((e) => e.step + ' tasks[' + e.tasks + '] by ' + e.attributed_by + ' reviews ' + e.tasks.split(' ').filter(Boolean).map((n) => tk[e.step + '|' + n]?.review_model || '?').join('/'))
R.q3_escape_important = escRows.filter((e) => e.severity === 'important').map((e) => e.step + ' T' + e.task + ' impl ' + e.impl_model + ' review ' + e.review_model + ' (' + e.attributed_by + ')')
R.q3_tasks_by_review_model = Object.fromEntries(Object.entries(by(tasks, (t) => t.review_model)).map(([k, v]) => [k, v.length]))
R.q3_escapes_steps_covered = [...new Set(escapes.map((e) => e.step))].filter((s) => popSteps.has(s)).length
// mechanical review passes
const mech = popSpawns.filter((s) => ['re-review', 'branch-re-review'].includes(kindOf(s)) || /catch-up/.test(s.kind))
R.q3_mechanical = Object.fromEntries(Object.entries(by(mech, (s) => kindOf(s) + ' ' + s.model)).map(([k, v]) => [k, { n: v.length, own_usd: r2(sum(v, 'usd')), adv_usd: r2(sum(v, 'adv_usd')), turns_med: med(v.map((s) => s.turns)) }]))
// a task re-review "found" a blocking issue when another fix round followed it: fix_rounds - 1 per task with fix rounds (approved at the end)
R.q3_rereview_found = { tasks_with_rereview: tasks.filter((t) => +t.fix_rounds > 0).length, rereviews: sum(tasks, (t) => Math.max(0, +t.fix_rounds)), followed_by_another_fix: sum(tasks, (t) => Math.max(0, +t.fix_rounds - 1)) }
R.q3_rereview_sections = reviews.filter((r) => +r.section >= 2).map((r) => r.step + ' T' + r.task + ' s' + r.section + ' ' + r.pass_model + ' c' + r.critical + ' i' + r.important + ' m' + r.minor + ' ' + r.verdict)

// ---- 4. Haiku ----
R.q4_price_ratio = { haiku_over_sonnet: { in: P.haiku.in / P.sonnet.in, w5: P.haiku.w5 / P.sonnet.w5, rd: P.haiku.rd / P.sonnet.rd, out: P.haiku.out / P.sonnet.out }, haiku_over_opus: { in: P.haiku.in / P.opus.in, w5: P.haiku.w5 / P.opus.w5, rd: P.haiku.rd / P.opus.rd, out: P.haiku.out / P.opus.out } }
const asHaiku = (s) => (+s.tok_in * P.haiku.in + +s.tok_w * P.haiku.w5 + +s.tok_rd * P.haiku.rd + +s.tok_out * P.haiku.out) / 1e6
R.q4_candidates = Object.fromEntries(Object.entries(by(popSpawns, (s) => kindOf(s))).map(([k, v]) => [k, { n: v.length, by_model: Object.fromEntries(Object.entries(by(v, (s) => s.model)).map(([m, x]) => [m, x.length])), own_usd: r2(sum(v, 'usd')), adv_usd: r2(sum(v, 'adv_usd')), same_tokens_at_haiku: r2(sum(v, asHaiku)) }]))

// ---- 5. cache cost of switching ----
const roles = spawns.filter((s) => ['implementer', 'reviewer', 'planner', 'saboteur'].includes(s.agent) && ['opus', 'sonnet'].includes(s.model))
const ft = (s) => { const p = P[s.model]; return (+s.first_rd * p.rd + +s.first_w * p.w5 + +s.first_in * p.in) / 1e6 }
R.q5_first_turn = Object.fromEntries(Object.entries(by(roles, (s) => s.agent + ' ' + s.model + ' | ' + s.group)).sort().map(([k, v]) => [k, { n: v.length, rd_med: med(v.map((s) => s.first_rd)), rd_p10: qt(v.map((s) => s.first_rd), 0.1), rd_p90: qt(v.map((s) => s.first_rd), 0.9), w_med: med(v.map((s) => s.first_w)), usd_med: Math.round(1e4 * med(v.map(ft))) / 1e4, overlap: v.filter((s) => s.overlap === '1').length }]))
R.q5_ttl = { first_turn_write_5m: sum(spawns, 'first_w5'), first_turn_write_1h: sum(spawns, 'first_w1') }
// price of a cold first turn against a warm one, per model and agent
R.q5_switch_cost = {}
for (const ag of ['implementer', 'reviewer']) for (const m of ['opus', 'sonnet']) {
  const g = (grp) => roles.filter((s) => s.agent === ag && s.model === m && s.group === grp)
  const cold = [...g('other model only'), ...g('none within 5m')], warm = g('same model+type'), half = g('same model other type')
  R.q5_switch_cost[ag + ' ' + m] = { cold_n: cold.length, warm_n: warm.length, half_n: half.length, cold_usd: Math.round(1e4 * med(cold.map(ft))) / 1e4, warm_usd: Math.round(1e4 * med(warm.map(ft))) / 1e4, other_type_usd: Math.round(1e4 * med(half.map(ft))) / 1e4 }
}
// per step: consecutive task-role spawns (by start) that change model
const sw = {}
let switches = 0, pairs = 0
for (const st of popSteps) {
  const v = popSpawns.filter((s) => ['implementer', 'reviewer', 'saboteur'].includes(s.agent) && ['opus', 'sonnet'].includes(s.model)).sort((a, b) => a.start.localeCompare(b.start))
    .filter((s) => s.step === st)
  let n = 0; for (let i = 1; i < v.length; i++) if (v[i].model !== v[i - 1].model) n++
  sw[st] = { spawns: v.length, switches: n }; switches += n; pairs += Math.max(0, v.length - 1)
}
R.q5_switches = { per_step: sw, switches, consecutive_pairs: pairs, cold_by_other_model_in_pop: popSpawns.filter((s) => s.group === 'other model only' && ['implementer', 'reviewer'].includes(s.agent)).length,
  cold_first_turn_excess_usd_in_pop: r2(sum(popSpawns.filter((s) => ['implementer', 'reviewer'].includes(s.agent) && ['opus', 'sonnet'].includes(s.model) && s.group === 'other model only'), (s) => ft(s) - R.q5_switch_cost[s.agent + ' ' + s.model].other_type_usd)) }
R.q5_task_cost_med = { own_plus_adv_med: r2(med(tasks.map((t) => +t.own_usd + +t.adv_usd))), own_med: r2(med(tasks.map((t) => t.own_usd))) }
// impl -> review of the same task: model pair and the reviewer's group
R.q5_impl_to_review = Object.fromEntries(Object.entries(by(tasks.filter((t) => t.review_model), (t) => (t.impl_model === t.review_model ? 'same model' : 'switch'))).map(([k, v]) => [k, v.length]))

// ---- 6. proposed routing, priced on observed bins ----
// Routing variants, priced on observed bins (brief-size terciles) of the other model. Population S21-S47 (128 tasks).
const p6 = tasks.filter((t) => t.stratum !== 'new')
const files3 = (t) => +t.plan_files <= 3 && t.saboteur !== '1' && t.planned_kind !== 'rust' ? 'sonnet' : 'opus'
const VARIANTS = {
  A_files_le3_same_reviewer: (t) => ({ impl: files3(t), rev: files3(t) }),
  B_stated_rule: (t) => { const m = +t.plan_files_claude >= 3 || +t.brief_chars > 12000 ? 'opus' : 'sonnet'; return { impl: m, rev: m } },
  C_all_sonnet_but_rust_saboteur: (t) => { const m = t.saboteur !== '1' && t.planned_kind !== 'rust' ? 'sonnet' : 'opus'; return { impl: m, rev: m } },
  D_files_le3_opus_review: (t) => ({ impl: files3(t), rev: 'opus' }),
}
const grp = (pre, model, b) => tasks.filter((x) => (pre === 'impl' ? x.impl_model : x.review_model) === model && +x[pre + '_turns'] > 0 && bin(x) === b)
R.q6 = { population: p6.length, own_usd: r2(sum(p6, 'own_usd')), adv_usd: r2(sum(p6, 'adv_usd')), impl_plus_first_review_usd: r2(sum(p6, (t) => +t.impl_usd + +t.rev_usd)), variants: {} }
for (const [name, route] of Object.entries(VARIANTS)) {
  let lo = 0, hi = 0; const moved = {}
  for (const t of p6) {
    const r = route(t)
    for (const [pre, now, want] of [['impl', t.impl_model, r.impl], ['rev', t.review_model, r.rev]]) {
      if (!['opus', 'sonnet'].includes(now) || now === want) continue
      moved[pre + ' to ' + want] = (moved[pre + ' to ' + want] || 0) + 1
      const g = grp(pre, want, bin(t)); const a = med(g.map((x) => x[pre + '_usd'])), b2 = sum(g, pre + '_usd') / g.length
      lo += Math.min(a, b2) - +t[pre + '_usd']; hi += Math.max(a, b2) - +t[pre + '_usd']
    }
  }
  const toS = p6.filter((t) => route(t).impl === 'sonnet' && t.impl_model === 'opus'), toO = p6.filter((t) => route(t).impl === 'opus' && t.impl_model === 'sonnet')
  R.q6.variants[name] = { moved, delta_usd: [r2(lo), r2(hi)], delta_per_step: [r2(lo / 17), r2(hi / 17)], impl_sonnet: p6.filter((t) => route(t).impl === 'sonnet').length,
    moved_to_sonnet_had_fix: toS.filter(fixed).length, moved_to_sonnet_had_ci: toS.filter((t) => ci(t) > 0).length, moved_to_opus_had_fix: toO.filter(fixed).length, moved_to_opus_had_ci: toO.filter((t) => ci(t) > 0).length }
}
fs.writeFileSync(path.join(D, 'results.json'), JSON.stringify(R, null, 1) + '\n')
console.log(JSON.stringify(R))
