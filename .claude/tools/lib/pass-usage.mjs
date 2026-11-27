// Pass usage of one transcript (JSONL text), by token type, with advisor passes shown apart.
// Pure, no IO, never throws: any input gives the zero result with first: null.
//
// Counting rule (spec section 3, R5 and R6; the study's scripts/cost.mjs and sumUsage):
// - A turn is an assistant entry with `usage` that is not virtual and not model <synthetic>, one
//   per message.id (else uuid); the last entry of an id wins, as in cost.mjs's Map.set.
// - A turn's top-level usage already holds its own message passes. The totals add each turn's
//   top-level usage and, on top of it, each `advisor_message` entry of usage.iterations (also
//   summed into `advisor`). A turn's `message` iterations are never added: they would count the
//   turn's own passes twice.
// - Dollars are list prices (PRICES). Cache writes are split 5m/1h from usage.cache_creation and
//   the rest is priced at the 5-minute rate; advisor writes carry no split and use the 5-minute
//   rate (study section 11). A model missing from PRICES is unpriced: its tokens go to `unpriced`
//   and nothing to `usd`.
// - Only turns whose timestamp is in the window count. With a `seen` Set, a turn whose id is in
//   it is skipped and every counted id is added, so several session files of one resumed chain
//   are summed without counting a repeated turn twice.
// - first/last are the earliest and latest timestamped line of any type in the window.
import { inWindow } from './transcript-measures.mjs'

// List prices in USD per million tokens, copied from the study's P table
// (docs/studies/2026-11-24-cache-health/scripts/cost.mjs), as read on 2026-11-24.
// in = input, w5 = 5-minute cache write, w1 = 1-hour cache write, rd = cache read, out = output.
// A model missing from this table is unpriced: its tokens are counted, its dollars are not.
export const PRICES = {
  'claude-opus-5-5': { in: 4, w5: 5, w1: 8, rd: 0.2, out: 20 },
  'claude-sonnet-5-5': { in: 2, w5: 2.5, w1: 4, rd: 0.1, out: 10 },
  'claude-fable-5-2': { in: 8, w5: 10, w1: 16, rd: 0.2, out: 40 },
  'claude-haiku-5-5': { in: 0.1, w5: 0.125, w1: 0.2, rd: 0.01, out: 0.5 },
}

function num(x) {
  const n = Number(x)
  return Number.isFinite(n) ? n : 0
}

function emptyAdvisor() {
  return { passes: 0, input: 0, cacheWrite: 0, cacheRead: 0, output: 0, total: 0, usd: 0 }
}

function zero() {
  return {
    turns: 0, input: 0, cacheWrite: 0, cacheWrite5m: 0, cacheWrite1h: 0, cacheRead: 0, output: 0,
    total: 0, usd: 0, unpriced: 0, models: {}, advisor: emptyAdvisor(), first: null, last: null,
    wallS: 0, version: '',
  }
}

export function shortModel(model) {
  return (typeof model === 'string' ? model : '').replace(/^claude-/, '').replace(/-\d.*$/, '')
}

function parseLines(text) {
  const out = []
  for (const line of text.split(/\r?\n/)) {
    let o
    try {
      o = JSON.parse(line)
    } catch {
      continue
    }
    if (o && typeof o === 'object' && !Array.isArray(o)) out.push(o)
  }
  return out
}

const isVirtual = (o) => Boolean(o.isVirtual) || o.message?.model === '<synthetic>'

export function passUsage(text, window = {}, seen = null) {
  try {
    if (typeof text !== 'string') return zero()
    const win = window && typeof window === 'object' ? window : {}
    const entries = parseLines(text)
    const out = zero()
    const byId = new Map()
    let first = null
    let last = null
    for (const o of entries) {
      if (out.version === '' && typeof o.version === 'string' && o.version !== '') out.version = o.version
      const ts = Date.parse(o.timestamp)
      if (!Number.isNaN(ts) && inWindow(ts, win.from, win.to)) {
        if (first === null || ts < first) first = ts
        if (last === null || ts > last) last = ts
      }
      if (o.type !== 'assistant' || !o.message || typeof o.message !== 'object') continue
      if (isVirtual(o)) continue
      if (!o.message.usage || typeof o.message.usage !== 'object') continue
      byId.set(o.message.id || o.uuid, { ts, model: o.message.model ?? null, usage: o.message.usage })
    }
    out.first = first
    out.last = last
    out.wallS = first !== null && last !== null ? Math.round((last - first) / 1000) : 0

    const useSeen = seen instanceof Set
    let micro = 0
    let advMicro = 0
    for (const [id, t] of byId) {
      if (useSeen && seen.has(id)) continue
      if (!inWindow(t.ts, win.from, win.to)) continue
      if (useSeen) seen.add(id)
      const u = t.usage
      const model = typeof t.model === 'string' && t.model !== '' ? t.model : 'unknown'
      out.turns++
      out.models[model] = (out.models[model] ?? 0) + 1

      const cc = u.cache_creation && typeof u.cache_creation === 'object' ? u.cache_creation : {}
      const w = num(u.cache_creation_input_tokens)
      const w1 = num(cc.ephemeral_1h_input_tokens)
      const pass = {
        input: num(u.input_tokens), cacheWrite: w, cacheRead: num(u.cache_read_input_tokens),
        output: num(u.output_tokens),
      }
      out.input += pass.input
      out.cacheWrite += w
      out.cacheWrite1h += w1
      out.cacheWrite5m += w - w1
      out.cacheRead += pass.cacheRead
      out.output += pass.output
      const price = Object.hasOwn(PRICES, model) ? PRICES[model] : null
      if (price) {
        micro += pass.input * price.in + (w - w1) * price.w5 + w1 * price.w1 + pass.cacheRead * price.rd + pass.output * price.out
      } else {
        out.unpriced += pass.input + w + pass.cacheRead + pass.output
      }

      const iterations = Array.isArray(u.iterations) ? u.iterations : []
      for (const it of iterations) {
        if (!it || typeof it !== 'object' || it.type !== 'advisor_message') continue
        const a = {
          input: num(it.input_tokens), cacheWrite: num(it.cache_creation_input_tokens),
          cacheRead: num(it.cache_read_input_tokens), output: num(it.output_tokens),
        }
        const advTotal = a.input + a.cacheWrite + a.cacheRead + a.output
        out.advisor.passes++
        out.advisor.input += a.input
        out.advisor.cacheWrite += a.cacheWrite
        out.advisor.cacheRead += a.cacheRead
        out.advisor.output += a.output
        out.advisor.total += advTotal
        out.input += a.input
        out.cacheWrite += a.cacheWrite
        out.cacheWrite5m += a.cacheWrite
        out.cacheRead += a.cacheRead
        out.output += a.output
        const advModel = typeof it.model === 'string' && it.model !== '' ? it.model : model
        const ap = Object.hasOwn(PRICES, advModel) ? PRICES[advModel] : null
        if (ap) {
          const m = a.input * ap.in + a.cacheWrite * ap.w5 + a.cacheRead * ap.rd + a.output * ap.out
          micro += m
          advMicro += m
        } else {
          out.unpriced += advTotal
        }
      }
    }
    out.total = out.input + out.cacheWrite + out.cacheRead + out.output
    out.usd = micro / 1e6
    out.advisor.usd = advMicro / 1e6
    return out
  } catch {
    return zero()
  }
}

// The text blocks of the last non-virtual assistant entry that has any, joined by newlines.
// Kept in process for the saboteur reader; never printed.
export function finalText(text) {
  try {
    if (typeof text !== 'string') return ''
    let found = ''
    for (const o of parseLines(text)) {
      if (o.type !== 'assistant' || !o.message || typeof o.message !== 'object' || isVirtual(o)) continue
      const c = o.message.content
      const parts = typeof c === 'string'
        ? [c]
        : Array.isArray(c) ? c.filter((b) => b && b.type === 'text' && typeof b.text === 'string').map((b) => b.text) : []
      if (parts.length > 0) found = parts.join('\n')
    }
    return found
  } catch {
    return ''
  }
}
