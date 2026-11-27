#!/usr/bin/env node
// Builds data/tasks.csv, data/steps.csv, data/passes.csv and data/escapes.csv for the
// pipeline-measures study (docs/studies/2026-11-27-pipeline-measures/study.md).
// Numbers and metadata only. Spawn descriptions and transcript text are read in process to
// classify a pass and are never written. Read-only on the repo, git and transcripts.
// Usage: node build-tasks.mjs [--at <commit>] [--repo <checkout>] [--transcripts <dir>] [--force] [--out <dir>]
// --at pins git, items and ledgers to one commit (default 1683c7d, the main tip this study used), so new steps do not change
// the table. It refuses to overwrite data/tasks.csv without --force, and refuses any rebuild in which a step has fewer
// passes than the saved steps.csv (transcripts pruned since), so a later run cannot write zero costs over good rows.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d }
const REPO = arg('--repo', path.resolve(HERE, '../../../..'))
const TR = arg('--transcripts', path.join(os.homedir(), '.claude/projects', REPO.replace(/\//g, '-')))
const AT = arg('--at', '1683c7d')
const OUT = arg('--out', path.join(HERE, '..', 'data'))
const FORCE = process.argv.includes('--force')
const { parseSession, stepStart } = await import(path.join(REPO, '.claude/tools/lib/orchestrator-measures.mjs'))

// List prices per million tokens, copied from docs/studies/2026-11-24-cache-health/scripts/cost.mjs
// (as that study read them on 2026-11-24). A model not in this table is reported unpriced.
const P = { 'claude-opus-5-5': { in: 4, w5: 5, w1: 8, rd: 0.2, out: 20 }, 'claude-sonnet-5-5': { in: 2, w5: 2.5, w1: 4, rd: 0.1, out: 10 },
  'claude-fable-5-2': { in: 8, w5: 10, w1: 16, rd: 0.2, out: 40 }, 'claude-haiku-5-5': { in: 0.1, w5: 0.125, w1: 0.2, rd: 0.01, out: 0.5 } }

const git = (...a) => execFileSync('git', ['-C', REPO, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 })
const read = (p) => { try { return fs.readFileSync(p, 'utf8') } catch { return '' } }
// repo files as they were at AT
const show = (rel) => { try { return execFileSync('git', ['-C', REPO, 'show', AT + ':' + rel], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }) } catch { return '' } }
const lsAt = (relDir) => git('ls-tree', '--name-only', AT + ':' + relDir).trim().split('\n').filter(Boolean)
const STRATUM = (n) => (n >= 21 && n <= 32 ? 'baseline' : n >= 43 && n <= 47 ? 'recent' : 'older')
const BT = String.fromCharCode(96)

// ---------- steps: merges of step/S<n> branches into main that carry a ledger ----------
const merges = git('log', '--merges', '--first-parent', AT, '--format=%H%x09%cI%x09%s')
  .trim().split('\n').map((l) => { const [h, d, s] = l.split('\t'); const m = s.match(/step\/(S(\d+)[-\w]*)/); return m ? { h, mergedAt: Date.parse(d), branch: m[1], step: 'S' + m[2], n: +m[2] } : null })
  .filter(Boolean).filter((m) => m.n >= 13)
const itemsDir = '.claude/backlog/items'
const itemFiles = lsAt(itemsDir)
const items = Object.fromEntries(itemFiles.map((f) => [f.split('-')[0], show(itemsDir + '/' + f)]))
const sdd = (d, f) => show('.superpowers/sdd/' + d + '/' + f)
const ledgerOf = {}
for (const d of lsAt('.superpowers/sdd')) { const pp = sdd(d, 'plan-path').trim(); if (pp) ledgerOf[pp] = d }
const steps = []
for (const m of merges) {
  const item = items[m.step] || ''
  let plan = (item.match(/^plan:\s*(\S+)/m) || [])[1]
  let ledger = plan && ledgerOf[plan]
  if (!ledger) {
    const files = git('diff', '--name-only', m.h + '^1', m.h).split('\n')
    plan = files.find((f) => f.startsWith('docs/superpowers/plans/') && ledgerOf[f])
    ledger = plan && ledgerOf[plan]
  }
  if (!ledger) continue // split-only merges (S20, S33) and steps with no ledger
  let planText = ''; try { planText = git('show', m.h + ':' + plan) } catch {}
  const taskNums = [...new Set([...planText.matchAll(/^###\s+Task\s+(\d+)\b/gm)].map((x) => +x[1]))].sort((a, b) => a - b)
  steps.push({ ...m, plan, ledger, taskNums, stratum: STRATUM(m.n) })
}

// ---------- commits per task ----------
// Size excludes ledgers and context packs (.superpowers/), plan text, and any generated backlog index.
const EXCL = [/^\.superpowers\//, /^docs\/superpowers\/plans\//, /(^|\/)backlog\/index[^/]*$/]
function numstat(h) {
  const rows = []
  for (const l of git('show', '--numstat', '--format=', h).split('\n')) {
    const [a, d, f] = l.split('\t'); if (!f) continue
    if (EXCL.some((r) => r.test(f))) continue
    rows.push({ a: a === '-' ? 0 : +a, d: d === '-' ? 0 : +d, f })
  }
  return rows
}
const SKIP_SUBJ = /close-?out|^plan\(|: plan\b|plan rev|ruling|^backlog\(|item in.progress|^Merge /i
function taskOfSubject(s) { const m = s.match(/\bT(\d+)\b/) || s.match(/\bTask (\d+)\b/i) || s.match(/\btask-(\d+)\b/); return m ? +m[1] : null }
for (const st of steps) {
  const list = git('log', '--reverse', '--no-merges', '--format=%h%x09%cI%x09%s', st.h + '^1..' + st.h + '^2').trim().split('\n')
    .map((l) => { const [h, d, s] = l.split('\t'); return { h, at: Date.parse(d), s } })
  st.commits = list
  st.firstCommitAt = list.length ? list[0].at : st.mergedAt
  const progress = sdd(st.ledger, 'progress.md')
  st.progress = progress
  const byTask = Object.fromEntries(st.taskNums.map((t) => [t, { commits: [], method: null }]))
  for (const c of list) { // 1. subject tags
    if (SKIP_SUBJ.test(c.s)) continue
    const t = taskOfSubject(c.s); if (t !== null && byTask[t]) { byTask[t].commits.push(c); byTask[t].method = 'subject' }
  }
  for (const t of st.taskNums) { // 2. ledger ranges
    if (byTask[t].commits.length) continue
    const line = progress.split('\n').find((l) => new RegExp('^\\W*Task ' + t + ':').test(l)) || ''
    const r = line.match(/([0-9a-f]{7,})\.\.([0-9a-f]{7,})/); const one = line.match(/\(([0-9a-f]{7,})[,)]/)
    let hs = []
    if (r) { try { hs = git('rev-list', '--no-merges', r[1] + '..' + r[2]).trim().split('\n').map((x) => x.slice(0, 7)) } catch {} } else if (one) hs = [one[1].slice(0, 7)]
    const cs = list.filter((c) => hs.some((h) => c.h.startsWith(h) || h.startsWith(c.h)) && !SKIP_SUBJ.test(c.s))
    if (cs.length) { byTask[t].commits = cs; byTask[t].method = 'ledger-range' }
  }
  for (const t of st.taskNums) { // 3. shas named in the task's own report or review
    if (byTask[t].commits.length) continue
    const txt = sdd(st.ledger, 'task-' + t + '-report.md') + sdd(st.ledger, 'task-' + t + '-review.md')
    const shas = new Set([...txt.matchAll(/\b[0-9a-f]{7,40}\b/g)].map((x) => x[0].slice(0, 7)))
    const taken = new Set(Object.values(byTask).flatMap((x) => x.commits.map((c) => c.h)))
    const cs = list.filter((c) => shas.has(c.h.slice(0, 7)) && !SKIP_SUBJ.test(c.s) && !taken.has(c.h))
    if (cs.length) { byTask[t].commits = cs; byTask[t].method = 'report-sha' }
  }
  // 4. order fallback, only when the remaining work commits and tasks are equal in number
  const remT = st.taskNums.filter((t) => !byTask[t].commits.length)
  const taken = new Set(Object.values(byTask).flatMap((x) => x.commits.map((c) => c.h)))
  const remC = list.filter((c) => !taken.has(c.h) && !SKIP_SUBJ.test(c.s) && !/^fix\(|fix wave|fix round/i.test(c.s))
  if (remT.length && remT.length === remC.length) remT.forEach((t, i) => { byTask[t].commits = [remC[i]]; byTask[t].method = 'order' })
  for (const t of remT) if (!byTask[t].commits.length) byTask[t].method = 'none'
  st.byTask = byTask
  st.fileTasks = {}
  for (const t of st.taskNums) for (const c of byTask[t].commits) { c.ns = c.ns || numstat(c.h); for (const r of c.ns) (st.fileTasks[r.f] ??= new Set()).add(t) }
}

// ---------- passes (subagent transcripts) ----------
function usageOf(file) {
  const turns = new Map(); let first = null, last = null, version = ''
  for (const l of read(file).split('\n')) {
    let o; try { o = JSON.parse(l) } catch { continue }
    if (!version && typeof o.version === 'string') version = o.version
    const ts = Date.parse(o.timestamp); if (!Number.isNaN(ts)) { first = first === null ? ts : Math.min(first, ts); last = last === null ? ts : Math.max(last, ts) }
    if (o.type !== 'assistant' || !o.message?.usage || o.isVirtual || o.message.model === '<synthetic>') continue
    turns.set(o.message.id || o.uuid, { u: o.message.usage, model: o.message.model })
  }
  return { turns: [...turns.values()], first, last, version }
}
function sumUsage(turns) {
  const s = { turns: 0, in: 0, w5: 0, w1: 0, w: 0, rd: 0, out: 0, usd: 0, unpriced: 0, models: {}, adv: 0, adv_tok: 0, adv_usd: 0 }
  for (const t of turns) {
    const u = t.u, cc = u.cache_creation || {}
    const w5 = cc.ephemeral_5m_input_tokens || 0, w1 = cc.ephemeral_1h_input_tokens || 0, w = u.cache_creation_input_tokens || 0
    const x = { in: u.input_tokens || 0, rd: u.cache_read_input_tokens || 0, out: u.output_tokens || 0 }
    s.turns++; s.in += x.in; s.w += w; s.w5 += w5; s.w1 += w1; s.rd += x.rd; s.out += x.out
    s.models[t.model] = (s.models[t.model] || 0) + 1
    const p = P[t.model]
    if (!p) { s.unpriced += x.in + w + x.rd + x.out; continue }
    s.usd += (x.in * p.in + (w5 * p.w5 + w1 * p.w1 + Math.max(0, w - w5 - w1) * p.w5) + x.rd * p.rd + x.out * p.out) / 1e6
  }
  // Advisor passes: a turn's top-level usage holds only its own passes; each advisor pass is an 'advisor_message'
  // entry in usage.iterations with its own model. They are added to the totals and also kept apart.
  for (const t of turns) for (const it of Array.isArray(t.u.iterations) ? t.u.iterations : []) {
    if (it?.type !== 'advisor_message') continue
    const a = { in: it.input_tokens || 0, w: it.cache_creation_input_tokens || 0, rd: it.cache_read_input_tokens || 0, out: it.output_tokens || 0 }
    const n = a.in + a.w + a.rd + a.out
    s.adv++; s.adv_tok += n; s.in += a.in; s.w += a.w; s.rd += a.rd; s.out += a.out
    const p = P[it.model]
    if (!p) { s.unpriced += n; continue }
    const c = (a.in * p.in + a.w * p.w5 + a.rd * p.rd + a.out * p.out) / 1e6
    s.usd += c; s.adv_usd += c
  }
  return s
}
const shortModel = (m) => (m || '').replace(/^claude-/, '').replace(/-\d.*$/, '')
const passes = []
for (const s of fs.readdirSync(TR)) {
  const dir = path.join(TR, s, 'subagents')
  if (!fs.existsSync(dir)) continue
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.jsonl')) continue // subagents/workflows/ is a directory and is skipped
    let meta = {}; try { meta = JSON.parse(read(path.join(dir, f.replace(/\.jsonl$/, '.meta.json')))) } catch {}
    const u = usageOf(path.join(dir, f))
    if (!u.turns.length) continue
    const desc = String(meta.description || '')
    const sm = desc.match(/\bS(\d+)\b/)
    const tm = desc.match(/\bT(\d+)\b/) || desc.match(/\bTask (\d+)/i) || desc.match(/\btask[- ](\d+)/i)
    const type = meta.agentType || 'other'
    let kind
    if (type === 'planner' || /^plan\b|planner/i.test(desc)) kind = 'planner'
    else if (/answerer|judge|re-run questions|re-run \(/i.test(desc)) kind = 'trial'
    else if (/fix wave|fix-\d|final fix|branch fix/i.test(desc)) kind = /review/i.test(desc) ? 'branch-fix-review' : 'branch-fix'
    else if (/branch|Tbranch/i.test(desc) && !tm) kind = /^fix|fix\b/i.test(desc) && type === 'implementer' ? 'branch-fix' : (/re-review/i.test(desc) ? 'branch-fix-review' : 'branch-review')
    else if (type === 'saboteur' || /saboteur/i.test(desc)) kind = 'saboteur'
    else if (/re-?review/i.test(desc)) kind = 'fix-review'
    else if (/repair/i.test(desc)) kind = 'repair'
    else if (/\bfix\b|round \d|try [2-9]|narrow/i.test(desc) && type !== 'reviewer') kind = 'fix'
    else if (type === 'reviewer' || /review/i.test(desc)) kind = /try [2-9]/i.test(desc) ? 'fix-review' : 'review'
    else if (type === 'implementer' || /implement/i.test(desc)) kind = 'implement'
    else kind = 'other'
    const su = sumUsage(u.turns)
    const tops = Object.entries(su.models).sort((a, b) => b[1] - a[1])
    passes.push({ session: s.slice(0, 8), step: sm ? 'S' + sm[1] : '', task: tm ? +tm[1] : '', kind, agentType: type,
      metaModel: meta.model || '', turnModel: shortModel(tops[0]?.[0]), mixedModels: tops.length > 1 ? 1 : 0,
      first: u.first, last: u.last, wall_s: Math.round((u.last - u.first) / 1000), version: u.version, ...su })
  }
}
// spawns with no step id: the step whose [first spawn, merge] window holds them, in the same session
for (const p of passes) {
  if (p.step || !['implementer', 'reviewer', 'saboteur', 'planner'].includes(p.agentType)) continue
  const hit = steps.find((st) => {
    const own = passes.filter((q) => q.step === st.step)
    if (!own.length) return false
    const a = Math.min(...own.map((q) => q.first))
    return p.first >= a && p.first <= st.mergedAt && own.some((q) => q.session === p.session)
  })
  if (hit) { p.step = hit.step; p.stepBy = 'window' }
}
const isStep = new Set(steps.map((s) => s.step))
const stepPasses = passes.filter((p) => isStep.has(p.step))

// ---------- ledger tables ----------
function costRows(progress) {
  const i = progress.indexOf('## Cost'); if (i < 0) return []
  const rows = []
  for (const l of progress.slice(i).split('\n').slice(1)) {
    if (/^## /.test(l)) break
    if (!/^\|/.test(l) || /\|\s*-{3}|^\|\s*step\s*\|/.test(l)) continue
    const c = l.split('|').map((x) => x.trim())
    const t = c[1].match(/^T(\d+)\b/) || c[1].match(/^task (\d+)\b/i)
    rows.push({ task: t ? +t[1] : null, agent: c[2], model: c[3] })
  }
  return rows
}
function attempts(progress) {
  const i = progress.indexOf('## Attempts'); if (i < 0) return null
  const rows = []
  for (const l of progress.slice(i).split('\n').slice(1)) {
    if (/^## /.test(l)) break
    const c = l.split('|').map((x) => x.trim())
    const t = (c[1] || '').match(/^T(\d+)$/); if (!t) continue
    rows.push({ task: +t[1], try: +c[2], kind: c[3], fault: c[4], prep: c[5], branch: /branch/i.test(c[6] || '') })
  }
  return rows
}

// ---------- escaped findings ----------
const SEV = /^(?:#+\s*|\*\*|-\s*)?(critical|important|minor)\b/i
function attribute(st, text) {
  const ts = [...text.matchAll(/\b(?:T|Task |task-?)(\d+)\b/g)].map((m) => +m[1]).filter((n) => st.taskNums.includes(n))
  if (ts.length) return { tasks: [...new Set(ts)], by: 'named' }
  const paths = [...text.matchAll(/[\w./-]+\.(?:mjs|md|rs|js|css|json|toml)\b/g)].map((m) => m[0])
  const hit = new Set()
  for (const p of paths) for (const [f, set] of Object.entries(st.fileTasks)) if (f === p || f.endsWith('/' + p)) for (const x of set) hit.add(x)
  if (hit.size) return { tasks: [...hit], by: 'path' }
  return { tasks: [], by: 'none' }
}
function branchFindings(st) {
  const t = sdd(st.ledger, 'branch-review.md')
  const out = []
  const i = t.search(/^#+\s*(Findings|Issues)\b/mi)
  if (i < 0) return { parsed: false, out }
  let sev = null
  for (const l of t.slice(i).split('\n').slice(1)) {
    if (/^##\s/.test(l) && !SEV.test(l.replace(/^#+\s*/, ''))) break
    if (/^(verdict|pinned_values|fault|amend|full check)\b/i.test(l)) break
    const head = l.match(/^(?:#+\s*|\*\*)?(critical|important|minor)\b[*:]*\s*(.*)$/i)
    if (head) { sev = head[1].toLowerCase(); const rest = head[2].trim(); if (rest && !/^(none|—|-)?\.?$/i.test(rest)) out.push({ sev, text: rest }); continue }
    const lead = l.match(/^-\s*(critical|important|minor):\s*(.*)$/i)
    if (lead) { out.push({ sev: lead[1].toLowerCase(), text: lead[2] }); continue }
    const item = l.match(/^(?:- |\d+\.\s)(.*)/)
    if (item && sev && !/^none\.?$/i.test(item[1].trim())) out.push({ sev, text: item[1] })
  }
  return { parsed: true, out: out.map((f) => ({ sev: f.sev, known: /carried from|already (recorded|carried)|is resolved|resolved \(/i.test(f.text), ...attribute(st, f.text) })) }
}
const fileOf = Object.fromEntries(itemFiles.map((f) => [f.split('-')[0], itemsDir + '/' + f]))
// The time a record first appeared on its item: the oldest commit whose diff adds its id line.
function addedAt(r) {
  try { const l = git('log', AT, '--reverse', '--format=%cI', '-S', r.id + ' — ', '--', r.file).trim().split('\n')[0]; return l ? Date.parse(l) : null } catch { return null }
}
function records() {
  const out = []
  for (const [id, txt] of Object.entries(items)) {
    const i = txt.indexOf('## Deferred'); if (i < 0) continue
    let cur = null
    for (const l of txt.slice(i).split('\n').slice(1)) {
      if (/^## /.test(l)) break
      const h = l.match(/^- (S\d+)-D(\d+) — /)
      if (h) { cur = { id: h[1] + '-D' + h[2], item: h[1], file: fileOf[id], from: '', fromLine: null, touches: [], state: '' }; out.push(cur); continue }
      if (!cur) continue
      const f = l.match(new RegExp('^\\s+- from: [^' + BT + ']*' + BT + '([^' + BT + ']+)' + BT + '(?::(\\d+))?'))
      if (f) { cur.from = f[1]; cur.fromLine = f[2] ? +f[2] : null }
      const tc = l.match(/^\s+- touches: (.*)/)
      if (tc) cur.touches = [...tc[1].matchAll(new RegExp(BT + '([^' + BT + ']+)' + BT, 'g'))].map((m) => m[1])
      const s = l.match(/^\s+- state: (\d{4}-\d{2}-\d{2})/); if (s && !cur.state) cur.state = s[1]
    }
  }
  return out
}
const recs = records()
const escapes = []
for (const st of steps) {
  const bf = branchFindings(st)
  st.branchParsed = bf.parsed
  st.branchFindings = bf.out.length
  st.branchKnown = bf.out.filter((f) => f.known).length
  for (const f of bf.out) if (!f.known) escapes.push({ step: st.step, tasks: f.tasks, source: 'branch-review', sev: f.sev, by: f.by })
  if (!bf.parsed) { // no Findings section: use the ledger's branch-stage carried minors
    const cm = st.progress.split('## Carried minors')[1] || ''
    for (const l of cm.split('\n').slice(1)) {
      if (/^## /.test(l)) break
      if (/^- branch[:\s]/i.test(l) || /\(branch review/i.test(l)) escapes.push({ step: st.step, ...attribute(st, l), source: 'branch-carried', sev: 'minor' })
    }
  }
}
// A record from the step's own ledger is that step's own find (task review or branch review, counted above).
// Any other record names code or another ledger: it escaped from the task that last changed its files before the record's day.
let recOwn = 0, recLater = 0
for (const r of recs) {
  const fromLedger = r.from.match(/^\.superpowers\/sdd\/([^/]+)\//)
  const owner = steps.find((s) => s.step === r.item)
  if (fromLedger && owner && fromLedger[1] === owner.ledger) { recOwn++; continue }
  if (fromLedger && !owner && !steps.some((s) => s.ledger === fromLedger[1])) { recOwn++; continue } // back-filled find of an item outside this history
  r.at = addedAt(r)
  const day = r.at ?? (r.state ? Date.parse(r.state + 'T23:59:59Z') : Infinity)
  const cand = []
  for (const st of steps) {
    if (st.mergedAt > day) continue
    for (const f of (r.touches.length ? r.touches : [r.from]).slice(0, 1)) for (const t of st.fileTasks[f] || []) cand.push({ st, t }) // first touched path only
  }
  recLater++
  if (!cand.length) { escapes.push({ step: '', tasks: [], source: 'later-record', sev: 'unrated', by: 'none', rec: r.id, recordedOn: r.item, day: r.at ? new Date(r.at).toISOString() : r.state }); continue }
  const lastStep = cand.reduce((a, b) => (b.st.mergedAt > a.st.mergedAt ? b : a)).st
  const ts = [...new Set(cand.filter((c) => c.st === lastStep).map((c) => c.t))]
  escapes.push({ step: lastStep.step, tasks: ts, source: 'later-record', sev: 'unrated', by: 'touches', rec: r.id, recordedOn: r.item, day: r.at ? new Date(r.at).toISOString() : r.state, lag_h: +((day - lastStep.mergedAt) / 3.6e6).toFixed(1) })
}

// Owner walks after merge that no deferred record holds, attributed by hand from the item text and commit subjects
// (S47 item Evidence and Decisions; commit 81e57d9 on main). The S44 breadcrumb finding is left out: S44's ledger carried it as a known difference.
const OWNER_WALKS = [
  { step: 'S44', tasks: [5], note: 'small muted text hard to read (fixed by S47 Task 2)' },
  { step: 'S47', tasks: [1], note: 'visited trail still reads as duplicates (fixed directly on main, 81e57d9)' },
]
for (const w of OWNER_WALKS) escapes.push({ step: w.step, tasks: w.tasks, source: 'owner-walk', sev: 'unrated', by: 'hand' })

// ---------- orchestrator sessions ----------
const sessions = fs.readdirSync(TR).filter((n) => n.endsWith('.jsonl')).map((n) => n.slice(0, -6))
const sessCache = {}
function session(id) {
  if (sessCache[id]) return sessCache[id]
  const text = read(path.join(TR, id + '.jsonl'))
  const raw = new Map(); let a = null, b = null
  for (const l of text.split('\n')) {
    let o; try { o = JSON.parse(l) } catch { continue }
    const ts = Date.parse(o.timestamp); if (!Number.isNaN(ts)) { a = a === null ? ts : Math.min(a, ts); b = b === null ? ts : Math.max(b, ts) }
    if (o.type !== 'assistant' || !o.message?.usage || o.isVirtual || o.message.model === '<synthetic>') continue
    raw.set(o.message.id || o.uuid, { id: o.message.id || o.uuid, u: o.message.usage, model: o.message.model, ts })
  }
  return (sessCache[id] = { parsed: parseSession(text), turns: [...raw.values()], from: a, to: b })
}
function branchWaves(st) {
  const set = new Set()
  for (const f of lsAt('.superpowers/sdd/' + st.ledger)) {
    const m = f.match(/^(?:branch-)?fix(?:-wave)?-(\d+)-report\.md$/) || (f === 'fix-wave-report.md' ? [0, '1'] : null)
    if (m) set.add(m[1])
  }
  for (const m of st.progress.matchAll(/branch (?:review )?fix wave (\d+)/gi)) set.add(m[1])
  return set.size
}

// ---------- assemble ----------
const taskRows = [], stepRows = []
const sum = (l, k) => l.reduce((n, x) => n + (x[k] || 0), 0)
const textInForce = (at) => { try { return git('log', '-1', '--format=%h', '--before=' + new Date(at).toISOString(), AT, '--', '.claude/skills/step', '.claude/agents').trim() } catch { return '' } }
function kindOfFiles(ns) {
  const by = { rust: 0, view: 0, tool: 0, text: 0, other: 0 }
  for (const r of ns) {
    if (/^\.claude\/tools\/tests\/|(^|\/)tests?\//.test(r.f)) continue // a test is classed by what it tests, so it is left out
    const n = r.a + r.d
    if (/\.rs$|Cargo\.toml$/.test(r.f)) by.rust += n
    else if (/backlog-view\/|lib\/(view-|unit-)|\.css$|static\//.test(r.f)) by.view += n
    else if (/\.m?js$/.test(r.f)) by.tool += n
    else if (/\.md$/.test(r.f)) by.text += n
    else by.other += n
  }
  const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0]
  return top[1] > 0 ? top[0] : 'none'
}
const STEP_KINDS = ['planner', 'branch-review', 'branch-fix', 'branch-fix-review']
const ordered = [...steps].sort((a, b) => a.firstCommitAt - b.firstCommitAt)
ordered.forEach((s, i) => (s.order = i + 1))
// Orchestrator windows: per step and session, from the step's start (or the first turn whose REPL code names its
// worktree, if earlier) to its merge. A turn inside several steps' windows goes to the one that started last.
for (const st of steps) {
  const own = stepPasses.filter((p) => p.step === st.step)
  st.start = own.length ? Math.min(st.firstCommitAt, ...own.map((p) => p.first)) : st.firstCommitAt
  st.win = {}
  for (const id of sessions) {
    const s = session(id); if (s.from === null || s.to < st.start || s.from > st.mergedAt) continue
    const ss = stepStart(s.parsed, '.worktrees/' + st.branch)
    st.win[id] = Math.min(st.start, ss ?? st.start)
  }
}
const turnOwner = new Map(); let sharedTurns = 0
for (const id of sessions) {
  const s = sessCache[id]; if (!s) continue
  for (const t of s.turns) {
    const c = steps.filter((st) => st.win[id] !== undefined && t.ts >= st.win[id] && t.ts <= st.mergedAt)
    if (!c.length) continue
    if (c.length > 1) sharedTurns++
    turnOwner.set(id + ':' + t.id, c.reduce((a, b) => (b.win[id] > a.win[id] ? b : a)).step)
  }
}
for (const st of ordered) {
  const own = stepPasses.filter((p) => p.step === st.step)
  const start = st.start
  const att = attempts(st.progress)
  const cost = costRows(st.progress)
  const tif = textInForce(start)
  const allNs = []
  for (const t of st.taskNums) {
    const bt = st.byTask[t]
    const ns = bt.commits.flatMap((c) => c.ns || [])
    allNs.push(...ns)
    const tp = own.filter((p) => p.task === t && !STEP_KINDS.includes(p.kind))
    const impl = tp.filter((p) => p.kind === 'implement'), fix = tp.filter((p) => p.kind === 'fix')
    const ar = att ? att.filter((r) => r.task === t) : null
    const esc = escapes.filter((e) => e.step === st.step && e.tasks.includes(t))
    const escW = (src, sev) => +esc.filter((e) => (!src || src.includes(e.source)) && (!sev || e.sev === sev)).reduce((n, e) => n + 1 / e.tasks.length, 0).toFixed(3)
    const added = sum(ns, 'a'), deleted = sum(ns, 'd')
    taskRows.push({
      step: st.step, n: st.n, order: st.order, stratum: st.stratum, task: t, task_kind: tp.some((p) => p.kind === 'trial') ? 'trial' : kindOfFiles(ns),
      commit_map: bt.method, commits: bt.commits.length, lines_added: added, lines_deleted: deleted, size_lines: added + deleted, files: new Set(ns.map((r) => r.f)).size,
      passes: tp.length, implement_passes: impl.length, review_passes: tp.filter((p) => p.kind === 'review').length,
      fix_passes: fix.length, fix_review_passes: tp.filter((p) => p.kind === 'fix-review').length, saboteur_passes: tp.filter((p) => p.kind === 'saboteur').length,
      other_passes: tp.filter((p) => ['repair', 'other', 'trial'].includes(p.kind)).length,
      tok_input: sum(tp, 'in'), tok_cache_write: sum(tp, 'w'), tok_cache_read: sum(tp, 'rd'), tok_output: sum(tp, 'out'),
      tok_total: sum(tp, 'in') + sum(tp, 'w') + sum(tp, 'rd') + sum(tp, 'out'), usd: +sum(tp, 'usd').toFixed(4), tok_unpriced: sum(tp, 'unpriced'), wall_s: sum(tp, 'wall_s'),
      advisor_passes: sum(tp, 'adv'), advisor_tok: sum(tp, 'adv_tok'), advisor_usd: +sum(tp, 'adv_usd').toFixed(4),
      impl_model: impl[0]?.turnModel || '', review_model: tp.find((p) => p.kind === 'review')?.turnModel || '',
      meta_model_mismatch: tp.filter((p) => p.metaModel && p.turnModel && p.metaModel !== p.turnModel).length,
      m2_fix_rounds: Math.max(0, impl.length + fix.length - 1), m2_attempts_fix: ar ? ar.filter((r) => r.kind === 'fix' && !r.branch).length : '', branch_fix_touch: ar ? ar.filter((r) => r.branch).length : '',
      first_pass_clean: ar && ar.length ? (ar.filter((r) => !r.branch).length === 1 ? 1 : 0) : '', prep: ar ? (ar.find((r) => r.try === 1)?.prep || '') : '',
      m3_branch: escW(['branch-review', 'branch-carried']), m3_branch_critical: escW(['branch-review'], 'critical'), m3_branch_important: escW(['branch-review'], 'important'),
      m3_branch_minor: escW(['branch-review', 'branch-carried'], 'minor'), m3_later: escW(['later-record', 'owner-walk']), m3_total: escW(),
      ledger_cost_rows: cost.filter((r) => r.task === t).length, version: tp[0]?.version || '', text_in_force: tif,
    })
  }
  const part = (k) => own.filter((p) => k.includes(p.kind))
  const parts = { planner: part(['planner']), branch_review: part(['branch-review']), branch_fix: part(['branch-fix', 'branch-fix-review']),
    unassigned: own.filter((p) => p.task === '' && !STEP_KINDS.includes(p.kind)), other_task: own.filter((p) => p.task !== '' && !st.taskNums.includes(p.task) && !STEP_KINDS.includes(p.kind)) }
  const row = { step: st.step, n: st.n, order: st.order, stratum: st.stratum, ledger: st.ledger, tasks: st.taskNums.length, step_kind: kindOfFiles(allNs),
    start: new Date(start).toISOString(), merged: new Date(st.mergedAt).toISOString(), wall_h: +((st.mergedAt - start) / 3.6e6).toFixed(2),
    passes: own.length, passes_by_window: own.filter((p) => p.stepBy === 'window').length }
  for (const [k, l] of Object.entries(parts)) { row[k + '_advisor_usd'] = +sum(l, 'adv_usd').toFixed(4); row[k + '_passes'] = l.length; row[k + '_tok'] = sum(l, 'in') + sum(l, 'w') + sum(l, 'rd') + sum(l, 'out'); row[k + '_usd'] = +sum(l, 'usd').toFixed(4); row[k + '_wall_s'] = sum(l, 'wall_s') }
  const oTurns = [], covered = []
  let oShared = 0
  for (const [id, from] of Object.entries(st.win)) {
    const s = session(id)
    const inWin = s.turns.filter((t) => t.ts >= from && t.ts <= st.mergedAt)
    const ts = inWin.filter((t) => turnOwner.get(id + ':' + t.id) === st.step)
    oShared += inWin.length - ts.length
    if (ts.length) { oTurns.push(...ts); covered.push([Math.max(from, s.from), Math.min(st.mergedAt, s.to)]) }
  }
  const cov = own.length ? own.filter((p) => covered.some(([a, b]) => p.first >= a - 60000 && p.first <= b + 60000)).length / own.length : 0
  const ou = sumUsage(oTurns)
  Object.assign(row, { orch_turns_given_to_later_step: oShared, orch_advisor_usd: +ou.adv_usd.toFixed(4), orch_turns: ou.turns, orch_tok: ou.in + ou.w + ou.rd + ou.out, orch_usd: +ou.usd.toFixed(4), orch_unpriced: ou.unpriced,
    orch_model: shortModel(Object.entries(ou.models).sort((a, b) => b[1] - a[1])[0]?.[0]), orch_coverage: +cov.toFixed(2),
    orch_status: cov >= 0.95 ? 'whole' : cov > 0 ? 'partial' : 'missing',
    attempts_table: att ? 1 : 0, measures_block: /## Measures/.test(st.progress) ? 1 : 0, branch_fix_waves: branchWaves(st),
    branch_findings_parsed: st.branchParsed ? 1 : 0, branch_findings: st.branchFindings, branch_findings_known: st.branchKnown,
    cost_rows: cost.length, cost_rows_task: cost.filter((r) => r.task !== null).length, task_passes: own.filter((p) => st.taskNums.includes(p.task) && !STEP_KINDS.includes(p.kind)).length,
    commit_map_order: st.taskNums.filter((t) => st.byTask[t].method === 'order').length, commit_map_none: st.taskNums.filter((t) => st.byTask[t].method === 'none').length,
    text_in_force: tif, versions: [...new Set(own.map((p) => p.version))].join(' ') })
  stepRows.push(row)
}

function csv(rows) {
  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))]
  const q = (v) => { const s = v === undefined || v === null ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s }
  return cols.join(',') + '\n' + rows.map((r) => cols.map((c) => q(r[c])).join(',')).join('\n') + '\n'
}
fs.mkdirSync(OUT, { recursive: true })
const prevSteps = read(path.join(OUT, 'steps.csv'))
if (prevSteps && !FORCE) { console.error('data/tasks.csv exists; rerun with --force to overwrite, or --out <dir>'); process.exit(2) }
if (prevSteps) {
  const L = prevSteps.trim().split('\n'); const H = L[0].split(','); const iS = H.indexOf('step'), iP = H.indexOf('passes')
  const shrunk = L.slice(1).map((l) => l.split(',')).filter((c) => { const now = stepRows.find((r) => r.step === c[iS]); return now && now.passes < +c[iP] })
  if (shrunk.length) { console.error('refusing: fewer passes than the saved table for ' + shrunk.map((c) => c[iS]).join(' ') + ' (transcripts pruned?)'); process.exit(3) }
}
console.error('shared orchestrator turns (in more than one step window): ' + sharedTurns)
fs.writeFileSync(path.join(OUT, 'tasks.csv'), csv(taskRows))
fs.writeFileSync(path.join(OUT, 'steps.csv'), csv(stepRows))
fs.writeFileSync(path.join(OUT, 'passes.csv'), csv(stepPasses.map((p) => ({ step: p.step, task: p.task, kind: p.kind, agent: p.agentType, meta_model: p.metaModel, turn_model: p.turnModel, mixed_models: p.mixedModels,
  session: p.session, start: new Date(p.first).toISOString(), wall_s: p.wall_s, turns: p.turns, tok_input: p.in, tok_cache_write: p.w, tok_cache_write_1h: p.w1, tok_cache_read: p.rd, tok_output: p.out,
  usd: +p.usd.toFixed(4), tok_unpriced: p.unpriced, advisor_passes: p.adv, advisor_tok: p.adv_tok, advisor_usd: +p.adv_usd.toFixed(4), version: p.version, step_by: p.stepBy || 'description' }))))
fs.writeFileSync(path.join(OUT, 'escapes.csv'), csv(escapes.map((e) => ({ step: e.step, tasks: (e.tasks || []).join(' '), source: e.source, severity: e.sev, attributed_by: e.by, record: e.rec || '', recorded_on: e.recordedOn || '', day: e.day || '', lag_h: e.lag_h ?? '' }))))
console.log(JSON.stringify({ steps: stepRows.length, tasks: taskRows.length, passes: stepPasses.length, escapes: escapes.length, records: recs.length, recOwn, recLater }))
