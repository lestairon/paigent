// Exact grouping (spec §5.12): shared directory, spec section, rule id. No IO.

export function dirOf(path) {
  if (path.endsWith('/')) return path
  const i = path.lastIndexOf('/')
  return i < 0 ? path : path.slice(0, i + 1)
}

export function pathsMeet(a, b) {
  if (a === b) return true
  if (a.endsWith('/') && b.startsWith(a)) return true
  if (b.endsWith('/') && a.startsWith(b)) return true
  return dirOf(a) === dirOf(b)
}

const parts = (s) => s.replace(/^§/, '').split('.')

// Ancestry compares dot-separated parts, so §5.1 is not an ancestor of §5.12.
export function sectionsMeet(a, b) {
  if (a.spec !== b.spec) return false
  const pa = parts(a.section)
  const pb = parts(b.section)
  const n = Math.min(pa.length, pb.length)
  for (let i = 0; i < n; i++) if (pa[i] !== pb[i]) return false
  return true
}

export function recordMeets(record, { paths = [], sections = [] } = {}) {
  const t = record.touches
  if (!t || t.unknown) return false
  return (
    t.paths.some((p) => paths.some((q) => pathsMeet(p, q))) ||
    t.sections.some((s) => sections.some((q) => sectionsMeet(s, q)))
  )
}

export function groupKeys(record) {
  const keys = []
  const add = (k) => { if (!keys.includes(k)) keys.push(k) }
  for (const p of record.touches?.paths ?? []) add('path:' + dirOf(p))
  for (const s of record.touches?.sections ?? []) add('section:' + s.spec + '#' + s.section)
  if (record.rule) add('rule:' + record.rule)
  return keys
}

const ORDER = { path: 0, section: 1, rule: 2 }

export function groupRecords(records) {
  const map = new Map()
  const count = new Map()
  for (const r of records) {
    for (const key of groupKeys(r)) {
      if (!map.has(key)) map.set(key, { key, kind: key.slice(0, key.indexOf(':')), ids: [] })
      map.get(key).ids.push(r.id)
      count.set(r.id, (count.get(r.id) ?? 0) + 1)
    }
  }
  const groups = [...map.values()].sort((x, y) => ORDER[x.kind] - ORDER[y.kind] || (x.key < y.key ? -1 : x.key > y.key ? 1 : 0))
  const multi = records.map((r) => r.id).filter((id) => count.get(id) > 1)
  return { groups, multi }
}
