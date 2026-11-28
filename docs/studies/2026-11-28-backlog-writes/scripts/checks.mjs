// Checks for the advisor's review: S46 advisor pass models, cache TTL buckets, gaps before wait-only turns. Numbers only.
import { readFileSync, readdirSync } from 'node:fs'
const T = '/home/lestairon/.claude/projects/-home-lestairon-projects-agent-world/'
const out = JSON.parse(readFileSync(new URL('./out.json', import.meta.url)))
const res = { advModels: {}, ttl: { w5: 0, w1: 0, other: 0 }, waitGaps: { lt60: 0, s60_300: 0, s300_590: 0, s590_620: 0, gt620: 0 }, waitWrites: 0 }
for (const [id, r] of Object.entries(out)) {
  const f = readdirSync(T).find((n) => n.startsWith(r.session) && n.endsWith('.jsonl'))
  const from = Date.parse(r.start), to = Date.parse(r.end)
  const turns = new Map()
  for (const l of readFileSync(T + f, 'utf8').split('\n')) { let o; try { o = JSON.parse(l) } catch { continue }
    if (o.type !== 'assistant' || !o.message?.usage || o.message.model === '<synthetic>') continue
    const ts = Date.parse(o.timestamp); if (ts < from || ts > to) continue
    const t = turns.get(o.message.id) ?? { ts, calls: [], usage: null, text: 0, adv: 0 }
    t.usage = o.message.usage; t.ts = ts
    for (const b of o.message.content || []) { if (b.type === 'tool_use') t.calls.push(b.name === 'REPL' ? (/spawn-wait\.mjs/.test(b.input?.code || '') && !/Agent\s*\(/.test(b.input?.code || '') ? 'wait' : 'repl') : b.name); if (b.type === 'text' && b.text.trim()) t.text++; if (b.type === 'server_tool_use') t.adv++ }
    turns.set(o.message.id, t)
  }
  const L = [...turns.values()].sort((a, b) => a.ts - b.ts)
  for (let i = 0; i < L.length; i++) { const t = L[i]
    for (const it of t.usage.iterations || []) if (it.type === 'advisor_message') { const k = id + ':' + (it.model || 'none'); res.advModels[k] = (res.advModels[k] || 0) + 1 }
    const cc = t.usage.cache_creation || {}; res.ttl.w5 += cc.ephemeral_5m_input_tokens || 0; res.ttl.w1 += cc.ephemeral_1h_input_tokens || 0
    const isWait = t.calls.length && t.calls.every((c) => c === 'Poll' || c === 'wait') && !t.text && !t.adv
    if (isWait && i > 0) { const g = (t.ts - L[i - 1].ts) / 1000
      res.waitGaps[g < 60 ? 'lt60' : g < 300 ? 's60_300' : g < 590 ? 's300_590' : g <= 620 ? 's590_620' : 'gt620']++
      res.waitWrites += t.usage.cache_creation_input_tokens || 0 }
  }
}
console.log(JSON.stringify(res))
