#!/usr/bin/env node
// Builds the per-spawn, per-task and per-review-section tables of the model-routing study (S39).
// Reads: the 2026-11-27 pipeline-measures tables (tasks, passes, steps), three measures.csv ledgers,
// subagent transcripts (numbers only: usage, model, timestamps, agent type), plans, briefs, reviews
// and progress.md at a pinned commit. Writes only data/*.csv here. No transcript text is written:
// spawn descriptions are read in memory to classify a spawn and are dropped.
// Usage: node build.mjs [--at <commit>]
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d }
const REPO = path.resolve(HERE, '../../../..')
const TR = path.join(os.homedir(), '.claude/projects', REPO.replace(/\//g, '-'))
const AT = arg('--at', 'e4f7332')
const OUT = path.join(HERE, '..', 'data')
const S35 = path.join(REPO, 'docs/studies/2026-11-27-pipeline-measures/data')
const { ownUsage } = await import(path.join(REPO, '.claude/tools/lib/transcript-measures.mjs'))
const { readReview } = await import(path.join(REPO, '.claude/tools/lib/unit-record.mjs'))
const { readAttempts } = await import(path.join(REPO, '.claude/tools/lib/ledger-blocks.mjs'))
const { classifySpawn } = await import(path.join(REPO, '.claude/tools/lib/spawn-label.mjs'))
const { kindOfFiles } = await import(path.join(REPO, '.claude/tools/lib/task-commits.mjs'))
// Price table: identical in docs/studies/2026-11-24-cache-health/scripts/cost.mjs and .claude/tools/lib/pass-usage.mjs.
const P = { 'claude-opus-5-5': { in: 4, w5: 5, w1: 8, rd: 0.2, out: 20 }, 'claude-sonnet-5-5': { in: 2, w5: 2.5, w1: 4, rd: 0.1, out: 10 },
  'claude-fable-5-2': { in: 8, w5: 10, w1: 16, rd: 0.2, out: 40 }, 'claude-haiku-5-5': { in: 0.1, w5: 0.125, w1: 0.2, rd: 0.01, out: 0.5 } }
const short = (m) => (m || '').replace(/^claude-/, '').replace(/-\d.*$/, '')

export function parseCsv(text) {
  const rows = []; let row = [], cur = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++ } else if (c === '"') q = false; else cur += c; continue }
    if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = '' } else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = '' } else if (c !== '\r') cur += c
  }
  if (cur || row.length) { row.push(cur); rows.push(row) }
  const [h, ...b] = rows
  return b.filter((r) => r.length > 1).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i] ?? ''])))
}
const toCsv = (rows) => { const h = Object.keys(rows[0]); const esc = (v) => { const s = v === null || v === undefined ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s }; return [h.join(','), ...rows.map((r) => h.map((k) => esc(r[k])).join(','))].join('\n') + '\n' }
const show = (rel) => { try { return execFileSync('git', ['-C', REPO, 'show', AT + ':' + rel], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }) } catch { return null } }
const git = (...a) => execFileSync('git', ['-C', REPO, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 })

// ---------- spawns ----------
const passes = parseCsv(fs.readFileSync(path.join(S35, 'passes.csv'), 'utf8'))
const passKey = new Map(passes.map((p) => [p.session + '|' + p.start, p]))
const spawns = []
for (const s of fs.readdirSync(TR)) {
  const dir = path.join(TR, s, 'subagents')
  if (!fs.existsSync(dir)) continue
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.jsonl')) continue
    let meta = {}; try { meta = JSON.parse(fs.readFileSync(path.join(dir, f.replace(/\.jsonl$/, '.meta.json')), 'utf8')) } catch {}
    const turns = new Map(); let first = null, last = null
    for (const l of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) {
      let o; try { o = JSON.parse(l) } catch { continue }
      const ts = Date.parse(o.timestamp); if (!Number.isNaN(ts)) { first = first === null ? ts : Math.min(first, ts); last = last === null ? ts : Math.max(last, ts) }
      if (o.type !== 'assistant' || !o.message?.usage || o.isVirtual || o.message.model === '<synthetic>') continue
      const id = o.message.id || o.uuid
      if (!turns.has(id)) turns.set(id, { u: o.message.usage, model: o.message.model, ts })
      else turns.get(id).u = o.message.usage // last line of a message carries its final usage
    }
    const list = [...turns.values()].sort((a, b) => a.ts - b.ts)
    if (!list.length) continue
    const t0 = list[0], u0 = ownUsage(t0.u), cc0 = t0.u.cache_creation || {}
    const r = { session: s.slice(0, 8), start: new Date(first).toISOString(), first_ms: first, last_ms: last, agent: meta.agentType || 'other',
      model: short(t0.model), turns: list.length, mixed: new Set(list.map((t) => t.model)).size > 1 ? 1 : 0,
      first_in: u0.input_tokens || 0, first_rd: u0.cache_read_input_tokens || 0, first_w: u0.cache_creation_input_tokens || 0,
      first_w5: cc0.ephemeral_5m_input_tokens || 0, first_w1: cc0.ephemeral_1h_input_tokens || 0,
      tok_in: 0, tok_w: 0, tok_rd: 0, tok_out: 0, usd: 0, adv_n: 0, adv_opus: 0, adv_sonnet: 0, adv_other: 0, adv_tok: 0, adv_usd: 0 }
    for (const t of list) {
      const u = t.u, p = P[t.model] || P['claude-opus-5-5'], cc = u.cache_creation || {}
      const w = u.cache_creation_input_tokens || 0, w5 = cc.ephemeral_5m_input_tokens || 0, w1 = cc.ephemeral_1h_input_tokens || 0
      r.tok_in += u.input_tokens || 0; r.tok_w += w; r.tok_rd += u.cache_read_input_tokens || 0; r.tok_out += u.output_tokens || 0
      r.usd += ((u.input_tokens || 0) * p.in + w5 * p.w5 + w1 * p.w1 + Math.max(0, w - w5 - w1) * p.w5 + (u.cache_read_input_tokens || 0) * p.rd + (u.output_tokens || 0) * p.out) / 1e6
      for (const it of Array.isArray(u.iterations) ? u.iterations : []) {
        if (it?.type !== 'advisor_message') continue
        const ap = P[it.model] || P['claude-opus-5-5']
        r.adv_n++; const m = short(it.model); if (m === 'opus') r.adv_opus++; else if (m === 'sonnet') r.adv_sonnet++; else r.adv_other++
        const n = (it.input_tokens || 0) + (it.cache_creation_input_tokens || 0) + (it.cache_read_input_tokens || 0) + (it.output_tokens || 0)
        r.adv_tok += n
        r.adv_usd += ((it.input_tokens || 0) * ap.in + (it.cache_creation_input_tokens || 0) * ap.w5 + (it.cache_read_input_tokens || 0) * ap.rd + (it.output_tokens || 0) * ap.out) / 1e6
      }
    }
    r.usd = +r.usd.toFixed(4); r.adv_usd = +r.adv_usd.toFixed(4)
    const p35 = passKey.get(r.session + '|' + r.start)
    if (p35) { r.step = p35.step; r.task = p35.task; r.kind = p35.kind; r.source = 's35' }
    else { const c = classifySpawn({ description: String(meta.description || ''), agentType: meta.agentType }); r.step = c.step; r.task = c.task ?? ''; r.kind = c.kind; r.source = 'label' }
    spawns.push(r)
  }
}
spawns.sort((a, b) => a.first_ms - b.first_ms)
const matched = spawns.filter((s) => s.source === 's35').length
if (matched !== passes.length) console.error('WARN matched ' + matched + ' of ' + passes.length + ' S35 passes')

// ---------- cache neighbours (I26) ----------
// For each spawn: was any earlier spawn active within the TTL before its start, by model and agent type?
const TTL = 5 * 60 * 1000
for (const s of spawns) {
  const near = spawns.filter((p) => p !== s && p.first_ms < s.first_ms && p.last_ms >= s.first_ms - TTL)
  s.warm_same = near.some((p) => p.model === s.model && p.agent === s.agent) ? 1 : 0
  s.warm_model = near.some((p) => p.model === s.model) ? 1 : 0
  s.warm_other_model = near.some((p) => p.model !== s.model) ? 1 : 0
  s.overlap = near.some((p) => p.last_ms > s.first_ms) ? 1 : 0
  s.group = s.warm_same ? 'same model+type' : s.warm_model ? 'same model other type' : s.warm_other_model ? 'other model only' : 'none within 5m'
}
fs.mkdirSync(OUT, { recursive: true })
fs.writeFileSync(path.join(OUT, 'spawns.csv'), toCsv(spawns.map(({ first_ms, last_ms, ...r }) => ({ ...r, end: new Date(last_ms).toISOString() }))))

// ---------- steps and tasks ----------
const steps35 = parseCsv(fs.readFileSync(path.join(S35, 'steps.csv'), 'utf8'))
const tasks35 = parseCsv(fs.readFileSync(path.join(S35, 'tasks.csv'), 'utf8'))
const NEW = { S35: '2026-11-27-measure-pipeline-changes', S36: '2026-11-27-backlog-writes-without-orchestrator', S48: '2026-11-27-summary-row-retest', S49: '2026-11-27-readable-pane' }
const ledgerOf = Object.fromEntries(steps35.map((s) => [s.step, s.ledger]))
Object.assign(ledgerOf, NEW)
const stratum = (st) => { const n = +st.slice(1); return n >= 21 && n <= 32 ? 'baseline' : n >= 43 && n <= 47 ? 'recent' : NEW[st] ? 'new' : 'older' }
const measures = {}
for (const [st, l] of Object.entries(NEW)) { const t = show('.superpowers/sdd/' + l + '/measures.csv'); if (t) for (const r of parseCsv(t)) if (r.row === 'task') measures[st + '|' + r.task] = r }

function planTask(planText, n) {
  if (!planText) return null
  const m = planText.split(/^(?=### Task \d+\b)/m).find((x) => new RegExp('^### Task ' + n + '\\b').test(x))
  if (!m) return null
  const sec = m.split(/^(?=## )/m)[0]
  const fi = sec.search(/\*\*Files:?\*\*:?/)
  let files = []
  if (fi >= 0) {
    const lines = sec.slice(fi).split('\n'); const block = [lines[0]]
    for (const l of lines.slice(1)) { if (/^\s*$/.test(l) || /^\*\*/.test(l) || /^#/.test(l) || /^- \[ \]/.test(l)) break; block.push(l) }
    files = [...new Set([...block.join('\n').matchAll(/\x60([^\x60\s]+\.[A-Za-z0-9]+|[^\x60\s]+\/)(?::[\d-]+)?\x60/g)].map((x) => x[1]))]
  }
  return { chars: sec.length, kind: kindOfFiles(files.map((f) => ({ f, a: 1, d: 0 }))), files: files.length, files_claude: files.filter((f) => f.startsWith('.claude/')).length, files_found: fi >= 0 ? 1 : 0, sab_text: /saboteur/i.test(sec) ? 1 : 0 }
}
const planCache = new Map()
function planAt(planPath, ms) {
  const key = planPath + '|' + ms
  if (planCache.has(key)) return planCache.get(key)
  let txt = null
  try { const h = git('rev-list', '-1', '--before=' + new Date(ms).toISOString(), AT, '--', planPath).trim(); if (h) txt = git('show', h + ':' + planPath) } catch {}
  planCache.set(key, txt); return txt
}
function reviewSections(text) {
  if (!text) return []
  const lines = text.split('\n'); const idx = []
  lines.forEach((l, i) => { if (l.trimEnd() === '## Findings') idx.push(i) })
  if (!idx.length) return [{ k: 1, ...fallbackReview(text), method: 'fallback' }]
  return idx.map((s, j) => { const r = readReview(lines.slice(s, idx[j + 1] ?? lines.length).join('\n')); const c = { critical: 0, important: 0, minor: 0 }; for (const f of r.findings) if (c[f.severity] !== undefined) c[f.severity]++; return { k: j + 1, ...c, verdict: r.verdict || '', read: r.read ? 1 : 0, method: 'readReview' } })
}
// Reviews with no "## Findings" heading: count severity-led lines and bullets under severity headings.
// Only the first review: the text before any re-review heading. Contract lines "CRITICAL: <n>" win when present.
function fallbackReview(whole) {
  const cut = whole.search(/^#{1,3} .*re-?review/im)
  const text = cut > 0 ? whole.slice(0, cut) : whole
  const c = { critical: 0, important: 0, minor: 0 }; let sev = null
  const counted = {}
  for (const m of text.matchAll(/^\**(critical|important|minor)\**:\s*(\d+)\s*$/gim)) { const k = m[1].toLowerCase(); if (!(k in counted)) counted[k] = +m[2] }
  for (const l of text.split('\n')) {
    if (/^\**(critical|important|minor)\**:\s*\d+\s*$/i.test(l)) continue
    const h = l.match(/^#{2,4}\s*\**(critical|important|minor)\b/i)
    if (h) { sev = h[1].toLowerCase(); continue }
    if (/^#/.test(l)) { sev = null; continue }
    const lead = l.match(/^\s*[-*]?\s*\**(critical|important|minor)\b\**\s*[:(—-]\s*(.*)$/i)
    if (lead) { if (!/^(none|—|-|n\/a)\b/i.test(lead[2].trim()) && lead[2].trim()) c[lead[1].toLowerCase()]++; continue }
    if (sev && /^\s*(?:[-*]|\d+\.)\s+\S/.test(l) && !/^\s*[-*]\s*none\b/i.test(l)) c[sev]++
  }
  for (const [k, n] of Object.entries(counted)) if (k !== 'minor' || n > c.minor) c[k] = n
  const v = text.match(/verdict:?\**\s*\**(approved|changes_requested)/i)
  return { ...c, verdict: v ? v[1].toLowerCase() : '', read: 0 }
}

const taskRows = [], reviewRows = [], attemptRows = []
const keyTasks = new Map()
for (const t of tasks35) keyTasks.set(t.step + '|' + t.task, { ...t, from: 's35' })
for (const st of Object.keys(NEW)) {
  const nums = [...new Set(spawns.filter((s) => s.step === st && s.task !== '' && s.task !== null).map((s) => +s.task))].sort((a, b) => a - b)
  for (const n of nums) keyTasks.set(st + '|' + n, { step: st, task: String(n), stratum: 'new', from: measures[st + '|' + n] ? 'measures' : 'spawns' })
}
for (const [key, t] of keyTasks) {
  const st = t.step, n = +t.task, ledger = ledgerOf[st]
  const sp = spawns.filter((s) => s.step === st && String(s.task) === String(n))
  const impl = sp.filter((s) => s.kind === 'implement'), fix = sp.filter((s) => s.kind === 'fix')
  const revs = sp.filter((s) => ['review', 'fix-review', 're-review'].includes(s.kind))
  const sab = sp.filter((s) => s.kind === 'saboteur')
  const planPath = (show('.superpowers/sdd/' + ledger + '/plan-path') || '').trim()
  const startMs = impl.length ? impl[0].first_ms : sp.length ? sp[0].first_ms : Date.parse(git('log', '-1', '--format=%cI', AT))
  const pt = planPath ? planTask(planAt(planPath, startMs), n) : null
  const brief = show('.superpowers/sdd/' + ledger + '/task-' + n + '-brief.md')
  const mrow = measures[key]
  const sum = (l, k) => l.reduce((a, x) => a + (+x[k] || 0), 0)
  const row = {
    step: st, task: n, stratum: t.stratum || stratum(st), task_kind: t.task_kind || mrow?.task_kind || '',
    impl_model: t.impl_model ?? (mrow?.impl_model || impl[0]?.model || ''), review_model: t.review_model ?? (mrow?.review_model || revs[0]?.model || ''),
    fix_rounds: t.m2_fix_rounds ?? (mrow ? mrow.fix_rounds : fix.length), fix_model: fix.map((x) => x.model).join(' '),
    branch_fix_touch: t.branch_fix_touch ?? '',
    planned_kind: pt ? pt.kind : '', brief_chars: brief === null ? '' : brief.length, plan_task_chars: pt ? pt.chars : '', plan_files: pt ? pt.files : '', plan_files_claude: pt ? pt.files_claude : '', plan_files_found: pt ? pt.files_found : 0,
    saboteur: sab.length ? 1 : 0, saboteur_in_text: pt ? pt.sab_text : '',
    size_lines: t.size_lines ?? mrow?.size_lines ?? '', files_changed: t.files ?? mrow?.files ?? '',
    // own (non-advisor) tokens and dollars by pass group, from spawns
    impl_turns: sum(impl, 'turns'), impl_rd: sum(impl, 'tok_rd'), impl_w: sum(impl, 'tok_w'), impl_out: sum(impl, 'tok_out'), impl_in: sum(impl, 'tok_in'), impl_usd: +sum(impl, 'usd').toFixed(4),
    rev_turns: revs[0] ? +revs[0].turns : 0, rev_rd: revs[0] ? revs[0].tok_rd : 0, rev_w: revs[0] ? revs[0].tok_w : 0, rev_out: revs[0] ? revs[0].tok_out : 0, rev_in: revs[0] ? revs[0].tok_in : 0, rev_usd: revs[0] ? revs[0].usd : 0,
    fix_usd: +sum(fix, 'usd').toFixed(4), rerev_usd: +sum(revs.slice(1), 'usd').toFixed(4), sab_usd: +sum(sab, 'usd').toFixed(4),
    own_usd: +sum(sp, 'usd').toFixed(4), adv_n: sum(sp, 'adv_n'), adv_opus: sum(sp, 'adv_opus'), adv_sonnet: sum(sp, 'adv_sonnet'), adv_usd: +sum(sp, 'adv_usd').toFixed(4),
    impl_adv_n: sum(impl, 'adv_n'), rev_adv_n: revs[0] ? revs[0].adv_n : 0, s35_usd: t.usd ?? '', passes: sp.length,
  }
  taskRows.push(row)
  const secs = reviewSections(show('.superpowers/sdd/' + ledger + '/task-' + n + '-review.md'))
  for (const s of secs) reviewRows.push({ step: st, task: n, stratum: row.stratum, section: s.k, method: s.method, read: s.read, verdict: s.verdict, critical: s.critical, important: s.important, minor: s.minor,
    pass_model: revs[s.k - 1]?.model || '', pass_kind: revs[s.k - 1]?.kind || '', review_passes: revs.length, impl_model: row.impl_model })
}
for (const st of Object.keys(ledgerOf)) {
  const prog = show('.superpowers/sdd/' + ledgerOf[st] + '/progress.md'); if (!prog) continue
  const a = readAttempts(prog)
  for (const r of a.rows) attemptRows.push({ step: st, task: r.task, try: r.try, kind: r.kind, fault: r.fault || '', prep: r.prep || '' })
}
fs.writeFileSync(path.join(OUT, 'tasks.csv'), toCsv(taskRows))
fs.writeFileSync(path.join(OUT, 'reviews.csv'), toCsv(reviewRows))
fs.writeFileSync(path.join(OUT, 'attempts.csv'), toCsv(attemptRows))
console.log(JSON.stringify({ spawns: spawns.length, matched, s35passes: passes.length, tasks: taskRows.length, reviewSections: reviewRows.length, attempts: attemptRows.length }))
