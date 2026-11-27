// Pure transcript measures for one subagent transcript (JSONL text). No IO, never throws:
// any input gives an empty result. Script code and the first user text are kept for
// in-process classification only and must never be printed.
//
// Counting method (S23 Owner decisions, merging the batching study's appendix scripts rt5.mjs
// and rt6.mjs, docs/studies/2026-11-24-command-batching/study.md, and the cache study's
// scripts/cost.mjs, docs/studies/2026-11-24-cache-health/):
// - Only `type: "assistant"` entries with a `message` count; lines that are not JSON and
//   entries of any other type are skipped (except the first `user` entry's text, the first
//   `version` field, and `system`/`compact_boundary` timestamps).
// - Virtual (inner) entry: `isVirtual` or model `<synthetic>`. It is not a turn; its tool
//   uses are inner calls, credited (in file order) to the latest REPL tool use seen before it
//   (rt6). One seen before any REPL counts as an inner call but goes to no script (rt5).
// - Model turn: a distinct `message.id` (else `uuid`) among the other assistant entries.
//   Its tool-use names accumulate across every entry with that id (rt5); its usage, model and
//   timestamp come from the last such entry that has usage (cost.mjs's Map.set).
// - Actions = inner calls + real tool uses other than REPL and Poll. Inner calls per REPL
//   script are bucketed 0, 1, 2-3, 4+.
// - Timestamps (`ts`, `compacts`) are epoch ms; `version` is '' when no entry has one.
// - A window `{ from, to }` (number, Date or ISO string; missing means unbounded; inclusive)
//   keeps turns, virtual entries and scripts whose own timestamp lies in it.
// - Re-writes (cost.mjs's rule): over turns with usage, in ts order, ctx = input + cacheRead +
//   cacheWrite; for each pair (prev, t), lost = max(0, prev.ctx - t.cacheRead), counted when
//   lost > 2000, with tokens min(lost, t.cacheWrite). Cause, first that applies: compaction (a
//   compact_boundary in (prev.ts, t.ts]), model switch, gap>1h (> 3600 s), gap 5m-1h (> 300 s),
//   prefix changed. A pair counts when its later turn lies in the window. The figures read are
//   the turn's last own pass (ownUsage), not the top-level usage, which sums an advisor turn's passes.

const EXCLUDED = new Set(['REPL', 'Poll'])

function emptyParsed() {
  return { turns: [], virtual: [], scripts: [], compacts: [], firstUserText: '', version: '' }
}

function emptyMeasures() {
  return {
    modelTurns: 0, actions: 0, scripts: 0, innerCalls: 0, directCalls: 0,
    buckets: { '0': 0, '1': 0, '2-3': 0, '4+': 0 },
  }
}

function userText(content) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content
    .map((b) => (b && typeof b.text === 'string' ? b.text : typeof b?.content === 'string' ? b.content : ''))
    .filter((s) => s !== '')
    .join('\n')
}

function toolUses(message) {
  const c = Array.isArray(message?.content) ? message.content : []
  return c.filter((x) => x && x.type === 'tool_use')
}

export function parseTranscript(text) {
  try {
    if (typeof text !== 'string') return emptyParsed()
    const out = emptyParsed()
    const turns = new Map()
    let firstUser = false
    let cur = null
    for (const line of text.split(/\r?\n/)) {
      let o
      try {
        o = JSON.parse(line)
      } catch {
        continue
      }
      if (!o || typeof o !== 'object') continue
      if (out.version === '' && typeof o.version === 'string' && o.version !== '') out.version = o.version
      const ts = Date.parse(o.timestamp)
      if (o.type === 'system' && o.subtype === 'compact_boundary') {
        out.compacts.push(ts)
        continue
      }
      if (o.type === 'user' && !firstUser) {
        firstUser = true
        out.firstUserText = userText(o.message?.content)
        continue
      }
      if (o.type !== 'assistant' || !o.message || typeof o.message !== 'object') continue
      const uses = toolUses(o.message)
      if (o.isVirtual || o.message.model === '<synthetic>') {
        out.virtual.push({ ts, tools: uses.map((x) => String(x.name)) })
        if (cur !== null) cur.inner += uses.length
        continue
      }
      const id = o.message.id || o.uuid
      let t = turns.get(id)
      if (!t) {
        t = { id, ts, model: o.message.model ?? null, usage: null, tools: [] }
        turns.set(id, t)
      }
      if (o.message.usage) {
        t.usage = o.message.usage
        t.ts = ts
        t.model = o.message.model ?? null
      } else if (t.usage === null) {
        t.ts = ts
      }
      for (const x of uses) {
        t.tools.push(String(x.name))
        if (x.name === 'REPL') {
          cur = { inner: 0, code: typeof x.input?.code === 'string' ? x.input.code : '', ts }
          out.scripts.push(cur)
        }
      }
    }
    out.turns = [...turns.values()].sort((a, b) => (a.ts || 0) - (b.ts || 0))
    return out
  } catch {
    return emptyParsed()
  }
}

export const REWRITE_CAUSES = ['compaction', 'model switch', 'gap>1h', 'gap 5m-1h', 'prefix changed']

function emptyRewrites() {
  const out = {}
  for (const c of REWRITE_CAUSES) out[c] = { events: 0, tokens: 0 }
  return out
}

function num(x) {
  const n = Number(x)
  return Number.isFinite(n) ? n : 0
}

const PASS_FIGURES = ['input_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens']

const objects = (x) => (Array.isArray(x) ? x.filter((o) => o !== null && typeof o === 'object') : [])

// A turn with an advisor call runs several passes, listed in usage.iterations, and its top-level
// input figures sum the turn's own passes. Its context is that of the last pass that is the turn's
// own message (type 'message', not 'advisor_message') and carries all three input figures. Any
// other usage is returned as it is.
export function ownUsage(usage) {
  const own = objects(usage.iterations)
    .filter((pass) => pass.type === 'message' && PASS_FIGURES.every((k) => Number.isFinite(pass[k])))
  const last = own[own.length - 1]
  if (!last) return usage
  const out = { ...usage }
  for (const k of PASS_FIGURES) out[k] = last[k]
  return out
}

export function rewrites(parsed, window = {}) {
  try {
    const out = emptyRewrites()
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.turns)) return out
    const from = bound(window?.from)
    const to = bound(window?.to)
    const compacts = Array.isArray(parsed.compacts) ? parsed.compacts : []
    const list = parsed.turns
      .filter((t) => t && t.usage && typeof t.usage === 'object' && typeof t.ts === 'number' && !Number.isNaN(t.ts))
      .sort((a, b) => a.ts - b.ts)
    let prev = null
    for (const t of list) {
      const u = ownUsage(t.usage)
      const read = num(u.cache_read_input_tokens)
      const write = num(u.cache_creation_input_tokens)
      const ctx = num(u.input_tokens) + read + write
      if (prev && inWindow(t.ts, from, to)) {
        const lost = Math.max(0, prev.ctx - read)
        if (lost > 2000) {
          const gap = (t.ts - prev.ts) / 1000
          const cause = compacts.some((x) => x > prev.ts && x <= t.ts)
            ? 'compaction'
            : t.model !== prev.model
              ? 'model switch'
              : gap > 3600
                ? 'gap>1h'
                : gap > 300
                  ? 'gap 5m-1h'
                  : 'prefix changed'
          out[cause].events++
          out[cause].tokens += Math.min(lost, write)
        }
      }
      prev = { ts: t.ts, ctx, model: t.model }
    }
    return out
  } catch {
    return emptyRewrites()
  }
}

function bound(x) {
  if (x === undefined || x === null) return null
  const n = x instanceof Date ? x.getTime() : typeof x === 'number' ? x : Date.parse(x)
  return Number.isNaN(n) ? null : n
}

export function inWindow(ts, fromIn, toIn) {
  const from = bound(fromIn)
  const to = bound(toIn)
  if (from === null && to === null) return true
  if (typeof ts !== 'number' || Number.isNaN(ts)) return false
  return (from === null || ts >= from) && (to === null || ts <= to)
}

function bucket(n) {
  return n === 0 ? '0' : n === 1 ? '1' : n <= 3 ? '2-3' : '4+'
}

export function turnMeasures(parsed, window = {}) {
  try {
    const out = emptyMeasures()
    if (!parsed || typeof parsed !== 'object') return out
    const from = bound(window?.from)
    const to = bound(window?.to)
    for (const t of Array.isArray(parsed.turns) ? parsed.turns : []) {
      if (!inWindow(t?.ts, from, to)) continue
      out.modelTurns++
      for (const n of Array.isArray(t.tools) ? t.tools : []) if (!EXCLUDED.has(n)) out.directCalls++
    }
    for (const v of Array.isArray(parsed.virtual) ? parsed.virtual : []) {
      if (inWindow(v?.ts, from, to)) out.innerCalls += Array.isArray(v.tools) ? v.tools.length : 0
    }
    for (const s of Array.isArray(parsed.scripts) ? parsed.scripts : []) {
      if (!inWindow(s?.ts, from, to)) continue
      out.scripts++
      out.buckets[bucket(Number(s.inner) || 0)]++
    }
    out.actions = out.innerCalls + out.directCalls
    return out
  } catch {
    return emptyMeasures()
  }
}

// Zero-logged scripts (S23 Owner decisions, "0 logged" classes): a REPL script with no virtual
// entry credited to it is classed by its code, first match wins: helper (edit/write/file
// helpers), tool ($ shell or tools.*), none (everything else, e.g. slicing REPL variables).
const HELPER_RE = /\b(?:edit|write|file)\s*\(/
const TOOL_RE = /\$\s*\(|\$`|\btools\s*[.[]/

function emptyZero() {
  return { scripts: 0, zero: 0, helper: 0, tool: 0, none: 0 }
}

export function zeroLogged(parsed, window = {}) {
  try {
    const out = emptyZero()
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.scripts)) return out
    const from = bound(window?.from)
    const to = bound(window?.to)
    for (const s of parsed.scripts) {
      if (!s || !inWindow(s.ts, from, to)) continue
      out.scripts++
      if ((Number(s.inner) || 0) !== 0) continue
      out.zero++
      const code = typeof s.code === 'string' ? s.code : ''
      if (HELPER_RE.test(code)) out.helper++
      else if (TOOL_RE.test(code)) out.tool++
      else out.none++
    }
    return out
  } catch {
    return emptyZero()
  }
}

// One transcript file's numbers. firstUserText is kept for the CLI's match test only and must
// never be printed; rollUp drops it. inWindow: at least one model turn lies in the window.
export function measureFile(text, agentType, window = {}) {
  const type = typeof agentType === 'string' && agentType !== '' ? agentType : 'other'
  try {
    const p = parseTranscript(text)
    const turns = turnMeasures(p, window)
    return {
      agentType: type,
      version: p.version || 'unknown',
      firstUserText: p.firstUserText,
      inWindow: turns.modelTurns > 0,
      turns,
      rewrites: rewrites(p, window),
      zeroLogged: zeroLogged(p, window),
    }
  } catch {
    return {
      agentType: type, version: 'unknown', firstUserText: '', inWindow: false,
      turns: emptyMeasures(), rewrites: emptyRewrites(), zeroLogged: emptyZero(),
    }
  }
}

function ratio(a, b, digits) {
  return b > 0 ? +(a / b).toFixed(digits) : null
}

// Per-type sums over measureFile results (rt5's ratios). It does not filter on inWindow: the
// caller picks the files. Only numbers, agent types and version strings reach the output.
// zeroByVersion has a key only for versions with at least one script in the window.
// turnsPerAgent's denominator is files, so it is never null for a type that has an entry.
export function rollUp(files) {
  const out = { byType: {}, zeroByVersion: {} }
  try {
    if (!Array.isArray(files)) return out
    for (const f of files) {
      if (!f || typeof f !== 'object' || !f.turns || typeof f.turns !== 'object') continue
      const type = typeof f.agentType === 'string' && f.agentType !== '' ? f.agentType : 'other'
      const s = (out.byType[type] ??= {
        files: 0, modelTurns: 0, actions: 0, innerCalls: 0, directCalls: 0, scripts: 0,
        turnsPerAgent: null, actionsPerTurn: null, innerPerScript: null,
        buckets: emptyMeasures().buckets, rewrites: emptyRewrites(), zeroLogged: emptyZero(),
      })
      const t = f.turns
      s.files++
      s.modelTurns += num(t.modelTurns)
      s.actions += num(t.actions)
      s.innerCalls += num(t.innerCalls)
      s.directCalls += num(t.directCalls)
      s.scripts += num(t.scripts)
      for (const k of Object.keys(s.buckets)) s.buckets[k] += num(t.buckets?.[k])
      for (const c of REWRITE_CAUSES) {
        s.rewrites[c].events += num(f.rewrites?.[c]?.events)
        s.rewrites[c].tokens += num(f.rewrites?.[c]?.tokens)
      }
      const z = f.zeroLogged && typeof f.zeroLogged === 'object' ? f.zeroLogged : emptyZero()
      for (const k of Object.keys(s.zeroLogged)) s.zeroLogged[k] += num(z[k])
      if (num(z.scripts) > 0) {
        const v = typeof f.version === 'string' && f.version !== '' ? f.version : 'unknown'
        const zv = (out.zeroByVersion[v] ??= { zero: 0, helper: 0, tool: 0, none: 0 })
        for (const k of Object.keys(zv)) zv[k] += num(z[k])
      }
    }
    for (const s of Object.values(out.byType)) {
      s.turnsPerAgent = ratio(s.modelTurns, s.files, 1)
      s.actionsPerTurn = ratio(s.actions, s.modelTurns, 2)
      s.innerPerScript = ratio(s.innerCalls, s.scripts, 2)
    }
    return out
  } catch {
    return { byType: {}, zeroByVersion: {} }
  }
}
