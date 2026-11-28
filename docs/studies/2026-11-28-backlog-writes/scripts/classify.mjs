#!/usr/bin/env node
// Classifies every tool call of the /step orchestrator sessions, per step window, and sums own-pass
// usage per category. Numbers only: script code is read in memory to classify a call, never printed.
// Usage: node classify.mjs [--json out.json]
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { ownUsage } from '../../../../.claude/tools/lib/transcript-measures.mjs'

const ROOT = '/home/lestairon/projects/agent-world'
const T = '/home/lestairon/.claude/projects/-home-lestairon-projects-agent-world'
// List prices per million tokens, from docs/studies/2026-11-24-cache-health/scripts/cost.mjs.
const PRICE = { 'claude-opus-5-5': { in: 4, w5: 5, w1: 8, rd: 0.2, out: 20 }, 'claude-sonnet-5-5': { in: 2, w5: 2.5, w1: 4, rd: 0.1, out: 10 },
  'claude-fable-5-2': { in: 8, w5: 10, w1: 16, rd: 0.2, out: 40 }, 'claude-haiku-5-5': { in: 0.1, w5: 0.125, w1: 0.2, rd: 0.01, out: 0.5 } }
const CPT = 3.6
const STEPS = ['S32','S27','S31','S28','S29','S30','S26','S43','S44','S47','S45','S46','S48','S35']

// Category tests on one REPL script's code (several may hit).
const CATS = [
  ['spawn', (c) => /\bAgent\s*\(/.test(c)],
  ['wait', (c) => /spawn-wait\.mjs/.test(c) && !/\bAgent\s*\(/.test(c)],
  ['item-edit', (c) => /backlog-write\.mjs/.test(c) || /backlog\/items\//.test(c) && /\b(edit|write|writeFile|writeFileSync|appendFile)\s*\(|sed -i|>>/.test(c)],
  ['ledger-write', (c) => /(progress\.md|\.superpowers\/sdd)/.test(c) && /\b(edit|write|writeFile|writeFileSync|appendFile)\s*\(|>>|sed -i/.test(c) && !/\bAgent\s*\(/.test(c)],
  ['index-regen', (c) => /backlog-check\.mjs(?![^\n]*--check)/.test(c)],
  ['backlog-check', (c) => /backlog-check\.mjs[^\n]*--check/.test(c)],
  ['commit', (c) => /git (-C \S+ )?commit|git (-C \S+ )?merge --no-ff/.test(c) || /backlog-write\.mjs[^\n]*--commit/.test(c)],
  ['measures', (c) => /(step|close)-measures\.mjs/.test(c)],
  ['validate-plan', (c) => /validate-plan\.mjs/.test(c)],
  ['brief-package', (c) => /task-brief|review-package|sdd-workspace|context-pack\.mjs/.test(c)],
  ['resume', (c) => /step-resume\.mjs/.test(c)],
  ['worktree', (c) => /git worktree (add|remove)/.test(c)],
  ['read', (c) => /\b(file|rd)\s*\(|\.text\(\)|\bcat |git (-C \S+ )?(log|status|diff|show|rev-parse|branch)|\bls\b|Read\(|preview\(/.test(c)],
]
const MECH = new Set(['item-edit', 'ledger-write', 'index-regen', 'commit', 'backlog-check'])

function entries(path) {
  const seen = new Set(), out = []
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    let o; try { o = JSON.parse(line) } catch { continue }
    if (o.uuid && seen.has(o.uuid)) continue
    if (o.uuid) seen.add(o.uuid)
    out.push(o)
  }
  return out
}
const textOf = (c) => typeof c === 'string' ? c : Array.isArray(c) ? c.map((p) => typeof p?.text === 'string' ? p.text : typeof p?.content === 'string' ? p.content : Array.isArray(p?.content) ? textOf(p.content) : '').join('') : ''

function parse(path) {
  const turns = new Map(), results = new Map(), compacts = []
  let owner = []
  for (const o of entries(path)) {
    if (o.type === 'system' && o.subtype === 'compact_boundary') compacts.push(Date.parse(o.timestamp))
    if (o.type === 'user') {
      const c = o.message?.content
      if (Array.isArray(c)) for (const p of c) if (p?.type === 'tool_result') results.set(p.tool_use_id, (results.get(p.tool_use_id) || 0) + textOf(p.content).length)
      if (typeof c === 'string' && !o.isMeta) owner.push({ ts: Date.parse(o.timestamp), chars: c.length })
    }
    if (o.type !== 'assistant' || o.isVirtual || o.message?.model === '<synthetic>') continue
    const m = o.message, id = m.id || o.uuid
    let t = turns.get(id)
    if (!t) { t = { id, ts: Date.parse(o.timestamp), model: m.model, usage: null, raw: null, calls: [], advisor: 0, textChars: 0 }; turns.set(id, t) }
    if (m.usage) { t.raw = m.usage; t.usage = ownUsage(m.usage); t.ts = Date.parse(o.timestamp); t.model = m.model }
    for (const b of m.content || []) {
      if (b.type === 'tool_use') t.calls.push({ id: b.id, name: b.name, code: b.name === 'REPL' ? String(b.input?.code || '') : '', inChars: JSON.stringify(b.input || {}).length })
      else if (b.type === 'server_tool_use' && b.name === 'advisor') t.advisor++
      else if (b.type === 'text') t.textChars += (b.text || '').length
    }
  }
  const list = [...turns.values()].filter((t) => t.usage).sort((a, b) => a.ts - b.ts)
  return { list, results, compacts, owner }
}

function usd(t) {
  const p = PRICE[t.model]; if (!p) return { fresh: 0, write: 0, read: 0, out: 0 }
  const u = t.usage, cc = u.cache_creation || {}
  const w = u.cache_creation_input_tokens || 0, w1 = cc.ephemeral_1h_input_tokens || 0
  return { fresh: (u.input_tokens || 0) * p.in / 1e6, write: ((w - w1) * p.w5 + w1 * p.w1) / 1e6, read: (u.cache_read_input_tokens || 0) * p.rd / 1e6, out: (u.output_tokens || 0) * p.out / 1e6 }
}
// Advisor passes of a turn (usage.iterations type advisor_message), priced at their own model.
function advisorUsd(t) {
  let s = 0
  for (const it of t.raw?.iterations || []) if (it.type === 'advisor_message') {
    const p = PRICE[it.model] || PRICE['claude-opus-5-5']
    s += ((it.input_tokens || 0) * p.in + (it.cache_creation_input_tokens || 0) * p.w5 + (it.cache_read_input_tokens || 0) * p.rd + (it.output_tokens || 0) * p.out) / 1e6
  }
  return s
}

// Helpers the orchestrator defines in one script and calls in later ones (spawnImpl, waitFor,
// record, under, progEdit, ...): each name gets the categories of its definition's text.
const DEF = /(?:globalThis\.|self\.|const |let |var |^|[;\s])([A-Za-z_]\w*)\s*=\s*(?:async\s*)?(?:function\b|\([^)]*\)\s*=>|[A-Za-z_]\w*\s*=>)|async function ([A-Za-z_]\w*)/g
const LEDGER_HINT = /progress\.md|## (Attempts|History|Measures|Summary|Cost)|\| T\d|Task \d+: complete|cost row|\bLS\.cost/
// The definition's own text: from its start to the brace that closes its body (string contents are
// not parsed, so a brace inside a template string can end it early; good enough for classing).
function defBody(code, at) {
  const arrow = code.indexOf('=>', at), fn = code.indexOf('function', at)
  const head = [arrow, fn].filter((x) => x >= 0).sort((a, b) => a - b)[0]
  if (head === undefined) return code.slice(at, at + 200)
  let j = head + 2
  while (j < code.length && /\s/.test(code[j])) j++
  if (code[head] === '=' && code[j] !== '{') { const e = code.slice(j).search(/;|\n/); return code.slice(at, e < 0 ? code.length : j + e) }
  let open = -1, par = 0
  for (let k = head; k < code.length; k++) { const ch = code[k]; if (ch === '(') par++; else if (ch === ')') par--; else if (ch === '{' && par === 0) { open = k; break } }
  if (open < 0) return code.slice(at, at + 200)
  let depth = 0
  for (let k = open; k < code.length; k++) { if (code[k] === '{') depth++; else if (code[k] === '}' && --depth === 0) return code.slice(at, k + 1) }
  return code.slice(at)
}
function helpersOf(codes) {
  const h = new Map()
  for (const code of codes) {
    const defs = [...code.matchAll(DEF)].map((m) => ({ name: m[1] || m[2], at: m.index }))
    defs.forEach((d, i) => {
      const body = defBody(code, d.at)
      const cats = new Set(CATS.filter(([, f]) => f(body)).map(([k]) => k))
      if (LEDGER_HINT.test(body) && /\b(edit|write|writeFile)\s*\(/.test(body)) cats.add('ledger-write')
      if (/backlog\/items|## (Evidence|Decisions|Deferred)|— ruling —|state: |left by: /.test(body) && /\b(edit|write|writeFile)\s*\(/.test(body)) cats.add('item-edit')
      cats.delete('read')
      if (cats.size) h.set(d.name, cats)
    })
  }
  return h
}
let HELPERS = new Map()
const calledHelpers = (code) => [...HELPERS.keys()].filter((n) => new RegExp('(^|[^\\w.])' + n + '\\s*\\(').test(code) && !new RegExp('(globalThis\\.|self\\.|const |let |function )' + n + '\\b').test(code))
function classify(call) {
  if (call.name === 'Poll') return ['wait']
  if (call.name !== 'REPL') return ['tool:' + call.name]
  const hits = new Set(CATS.filter(([, f]) => f(call.code)).map(([k]) => k))
  for (const n of calledHelpers(call.code)) for (const k of HELPERS.get(n)) hits.add(k)
  if (/(^|[^\w.])(under|record|rec|addCost|progEdit|taskLine|addTaskLine|addAttempt|afterBlock|renderLedger|render)\s*\(/.test(call.code)) hits.add('ledger-write')
  return hits.size ? [...hits] : ['other']
}
// Characters of a script's code spent on mechanical writes: statements (split at ; and newlines)
// that edit the backlog or ledger, regenerate the index, or commit.
const MECH_STMT = [
  (s) => /\b(edit|write|writeFile|writeFileSync|appendFile)\s*\(/.test(s) && /backlog|items\/|progress|LED|[Ll]edger|item|\bpm\b|PROG|\bP\b|## |state:|left by:|status:|\| T\d|— ruling —/.test(s),
  (s) => /(^|[^\w.])(under|record|rec|addCost|progEdit|taskLine|addTaskLine|addAttempt|afterBlock|renderLedger|render|ledger)\s*\(/.test(s),
  (s) => /backlog-check\.mjs(?![^\n]*--check)/.test(s),
  (s) => /git (-C \S+ )?(add|commit)\b|Co-Authored-By/.test(s),
  (s) => /— ruling —|^\s*['`]?\| T\d|## (Evidence|Decisions|Deferred)|left by: |state: \d/.test(s),
  (s) => /backlog-write\.mjs/.test(s),
]
function mechChars(code) {
  let n = 0
  for (const s of code.split(/;|\n/)) if (MECH_STMT.some((f) => f(s))) n += s.length
  return n
}
// One label per call: mechanical when every hit is mechanical or a read beside one.
function primary(hits) {
  const h = new Set(hits)
  const mech = [...h].filter((k) => MECH.has(k))
  const rest = [...h].filter((k) => !MECH.has(k) && k !== 'read')
  if (mech.length && !rest.length) return 'MECH'
  if (mech.length) return 'MIXED'
  for (const k of ['spawn', 'wait', 'measures', 'validate-plan', 'brief-package', 'resume', 'worktree', 'read']) if (h.has(k)) return k
  return hits[0]
}

function gitTimes() {
  const out = execFileSync('git', ['-C', ROOT, 'log', 'main', '--format=%cI %s', '--since=2026-11-25T00:00'], { encoding: 'utf8' })
  const ends = {}
  for (const l of out.split('\n')) { const m = l.match(/^(\S+) (?:backlog\((S\d+)\)|Merge step\/(S\d+)-)/); if (!m) continue
    const id = m[2] || m[3]; const ts = Date.parse(m[1]); if (!ends[id] || ts > ends[id]) ends[id] = ts }
  return ends
}

const sessions = readdirSync(T).filter((f) => f.endsWith('.jsonl')).map((f) => join(T, f))
  .filter((p) => statSync(p).size > 200000 && statSync(p).mtimeMs > Date.parse('2026-11-25T20:00Z'))
const parsed = sessions.map((p) => ({ path: p, ...parse(p) }))
const ends = gitTimes()

// Window: the first REPL turn whose code adds the step's worktree, to the last backlog(<id>) or merge commit + 3 min.
const report = {}
const all = { turns: 0 }
const starts = {}
for (const id of STEPS) {
  let start = null
  for (const s of parsed) for (const t of s.list) for (const c of t.calls)
    if (c.code.includes('.worktrees/' + id + '-') && /worktree add/.test(c.code)) if (start === null || t.ts < start) start = t.ts
  if (start !== null) starts[id] = start
}
// A turn belongs to the latest-starting step whose window holds it.
const owner = (ts) => { let best = null; for (const [id, st] of Object.entries(starts)) { const en = (ends[id] || st) + 180000; if (ts >= st && ts <= en && (best === null || st > starts[best])) best = id } return best }
for (const id of STEPS) {
  let start = null, sess = null
  for (const s of parsed) for (const t of s.list) for (const c of t.calls)
    if (c.code.includes('worktree add .worktrees/' + id + '-') || c.code.includes("worktree add', '.worktrees/" + id + '-') || (c.code.includes('.worktrees/' + id + '-') && /worktree add/.test(c.code)))
      if (start === null || t.ts < start) { start = t.ts; sess = s }
  if (start === null) { report[id] = { error: 'no worktree-add turn found' }; continue }
  const end = (ends[id] || start) + 180000
  const r = { session: sess.path.split('/').pop().slice(0, 8), start: new Date(start).toISOString(), end: new Date(end).toISOString(), turns: 0, owner_msgs: 0, compactions: 0,
    mech_code_chars: 0, all_code_chars: 0, mech_runs: 0, poll_calls: 0, wait_only_turns: 0, wait_only_usd: 0,
    total: { n: 0, fresh: 0, write: 0, read: 0, out: 0, usd: 0, tok_fresh: 0, tok_write: 0, tok_read: 0, tok_out: 0, adv_usd: 0 }, byPrimary: {}, byHit: {}, carry: {}, callChars: {}, mixedHits: {} }
  for (const s of parsed) {
    const L = s.list
    HELPERS = helpersOf(L.flatMap((t) => t.calls.map((c) => c.code)))
    let prevMech = false
    for (let i = 0; i < L.length; i++) {
      const t = L[i]; if (t.ts < start || t.ts > end || owner(t.ts) !== id) continue
      r.turns++
      const u = usd(t), tot = u.fresh + u.write + u.read + u.out
      const add = (o, k) => { const x = o[k] ??= { turns: 0, calls: 0, usd: 0, tok_fresh: 0, tok_write: 0, tok_read: 0, tok_out: 0 }; return x }
      const T0 = r.total
      T0.n++; T0.fresh += u.fresh; T0.write += u.write; T0.read += u.read; T0.out += u.out; T0.usd += tot; T0.adv_usd += advisorUsd(t)
      T0.tok_fresh += t.usage.input_tokens || 0; T0.tok_write += t.usage.cache_creation_input_tokens || 0; T0.tok_read += t.usage.cache_read_input_tokens || 0; T0.tok_out += t.usage.output_tokens || 0
      // later turns in this session before the next compaction, for carry
      const nextC = s.compacts.filter((c) => c > t.ts).sort((a, b) => a - b)[0] ?? Infinity
      const later = L.filter((x) => x.ts > t.ts && x.ts < nextC).length
      const laterIn = L.filter((x) => x.ts > t.ts && x.ts < nextC && x.ts <= end).length
      // A Poll beside another call in the same turn only collects that call's result: the turn is
// classed by its other calls.
      const own = t.calls.some((c) => c.name !== 'Poll') ? t.calls.filter((c) => c.name !== 'Poll') : t.calls
      const labels = own.length ? own.map((c) => ({ c, hits: classify(c) })) : [{ c: null, hits: [t.advisor ? 'advisor-only' : 'text-only'] }]
      const share = 1 / labels.length
      const prims = labels.map(({ c, hits }) => c ? primary(hits) : hits[0])
      const isMech = prims.length > 0 && prims.every((p) => p === 'MECH')
      if (isMech && !prevMech) r.mech_runs++
      const ctxNow = (t.usage.input_tokens || 0) + (t.usage.cache_read_input_tokens || 0) + (t.usage.cache_creation_input_tokens || 0)
      if (r.ctx_start === undefined) r.ctx_start = ctxNow
      r.ctx_end = ctxNow
      if (isMech) { r.mech_ctx_sum = (r.mech_ctx_sum || 0) + ctxNow; r.mech_read_usd = (r.mech_read_usd || 0) + u.read + u.write + u.fresh; r.mech_out_usd = (r.mech_out_usd || 0) + u.out; r.mech_turns_n = (r.mech_turns_n || 0) + 1 }
      if (prims.includes('MIXED')) { r.mixed_turns_n = (r.mixed_turns_n || 0) + 1 }
      prevMech = isMech
      const waitOnly = t.calls.length > 0 && labels.every(({ hits }) => hits.length === 1 && hits[0] === 'wait') && t.textChars === 0 && !t.advisor
      if (waitOnly) { r.wait_only_turns++; r.wait_only_usd += tot }
      for (const c of t.calls) { if (c.name === 'Poll') r.poll_calls++; if (c.name === 'REPL') { r.all_code_chars += c.code.length; r.mech_code_chars += mechChars(c.code) } }
      for (const { c, hits } of labels) {
        const pk = c ? primary(hits) : hits[0]
        const x = add(r.byPrimary, pk)
        x.turns += share; x.calls++; x.usd += tot * share
        x.tok_fresh += (t.usage.input_tokens || 0) * share; x.tok_write += (t.usage.cache_creation_input_tokens || 0) * share; x.tok_read += (t.usage.cache_read_input_tokens || 0) * share; x.tok_out += (t.usage.output_tokens || 0) * share
        for (const h of hits) { const y = add(r.byHit, h); y.calls++; y.turns += share; y.usd += tot * share }
        if (pk === 'MIXED') for (const h of hits) r.mixedHits[h] = (r.mixedHits[h] || 0) + 1
        if (c) {
          const chars = c.inChars + (s.results.get(c.id) || 0)
          const cc = r.callChars[pk] ??= { in: 0, result: 0 }; cc.in += c.inChars; cc.result += s.results.get(c.id) || 0
          const k = r.carry[pk] ??= { tok: 0, usd_in_window: 0, usd_to_session_end: 0 }
          const tok = chars / CPT; k.tok += tok
          const p = PRICE[t.model] || PRICE['claude-sonnet-5-5']
          k.usd_in_window += tok * (p.w5 + laterIn * p.rd) / 1e6
          k.usd_to_session_end += tok * (p.w5 + later * p.rd) / 1e6
        }
      }
    }
    r.owner_msgs += s.owner.filter((o) => o.ts >= start && o.ts <= end).length
    r.compactions += s.compacts.filter((c) => c >= start && c <= end).length
  }
  report[id] = r
}
// --sample <label>: dev aid, prints the first 140 chars of each call's code with that label (to the terminal only).
const hi = process.argv.indexOf('--helpers')
if (hi > 0) { for (const s of parsed) if (s.path.includes(process.argv[hi + 1])) { const h = helpersOf(s.list.flatMap((t) => t.calls.map((c) => c.code))); console.log([...h].map(([k, v]) => k + ':' + [...v].join('+')).join('\n')) } process.exit(0) }
const si = process.argv.indexOf('--sample')
if (si > 0) {
  const want = process.argv[si + 1]
  for (const s of parsed) { HELPERS = helpersOf(s.list.flatMap((t) => t.calls.map((c) => c.code))); for (const t of s.list) for (const c of t.calls) {
    const hits = classify(c); if (primary(hits) === want || (want.startsWith('hit:') && hits.includes(want.slice(4)))) console.log(hits.join('+'), '|', c.code.replace(/\s+/g, ' ').slice(0, 140))
  } }
  process.exit(0)
}
const round = (o) => JSON.parse(JSON.stringify(o, (k, v) => typeof v === 'number' ? Math.round(v * 10000) / 10000 : v))
const outIdx = process.argv.indexOf('--json')
if (outIdx > 0) writeFileSync(process.argv[outIdx + 1], JSON.stringify(round(report), null, 1))
console.log(JSON.stringify(round(Object.fromEntries(Object.entries(report).map(([k, v]) => [k, v.error ? v : { session: v.session, start: v.start, end: v.end, turns: v.turns, usd: v.total.usd, mech: v.byPrimary.MECH?.usd, mixed: v.byPrimary.MIXED?.usd }])))))
