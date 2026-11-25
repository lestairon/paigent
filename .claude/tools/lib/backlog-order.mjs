// The order key: pure, no IO. The one place the queue key is computed (spec §5.10).
// An item's key is the chain of orders from its root down to the item.

const num = (v) => (Number.isFinite(v) ? v : Infinity)

export function orderChains(entries) {
  const byId = new Map()
  for (const e of entries) if (!byId.has(e.id)) byId.set(e.id, e)
  const out = new Map()
  for (const [id, e] of byId) {
    const chain = [num(e.order)]
    const seen = new Set([id])
    let rooted = true
    let cur = e
    while (cur.parent !== null && cur.parent !== undefined) {
      const p = byId.get(cur.parent)
      if (!p) {
        rooted = false
        break
      }
      if (seen.has(p.id)) {
        out.set(id, { chain: [num(e.order)], rooted: false })
        rooted = null
        break
      }
      seen.add(p.id)
      chain.unshift(num(p.order))
      cur = p
    }
    if (rooted !== null) out.set(id, { chain, rooted })
  }
  return out
}

export function compareChains(a, b) {
  const n = Math.min(a.length, b.length)
  for (let i = 0; i < n; i++) {
    if (a[i] === b[i]) continue
    return a[i] === Infinity ? 1 : b[i] === Infinity ? -1 : a[i] - b[i]
  }
  return a.length - b.length
}

export const formatChain = (chain) => chain.map((n) => (n === Infinity ? '?' : String(n))).join('.')

export const byChainThenId = (chains, idOf) => (a, b) => {
  const ca = chains.get(idOf(a))?.chain ?? [Infinity]
  const cb = chains.get(idOf(b))?.chain ?? [Infinity]
  const ia = String(idOf(a))
  const ib = String(idOf(b))
  return compareChains(ca, cb) || (ia < ib ? -1 : ia > ib ? 1 : 0)
}

export function itemChains(items) {
  const ok = items.filter((i) => i.errors.length === 0)
  const kindOf = new Map()
  for (const i of ok) if (!kindOf.has(i.meta.id)) kindOf.set(i.meta.id, i.meta.kind)
  const entries = ok.map((i) => {
    const p = i.meta.parent
    const accepted = i.meta.kind === 'step' && p && kindOf.get(p) === 'step'
    return { id: i.meta.id, order: i.meta.order, parent: accepted ? p : null, named: Boolean(p) }
  })
  const chains = orderChains(entries)
  for (const e of entries) {
    if (e.named && e.parent === null) chains.set(e.id, { chain: [num(e.order)], rooted: false })
  }
  return chains
}
