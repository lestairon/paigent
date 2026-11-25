// deferredFindings: backlog-check's rules on the records under each item's
// ## Deferred section (S25; grammar in lib/deferred-records.mjs). No IO, never
// throws on any input.
//
// Errors:
//   deferred-format    one per parse problem, "<file>:<line>: <message>"
//   deferred-id        a record whose prefix is not its item's id; an id that
//                      appears more than once across all items; an item whose
//                      ids are not exactly D1..Dn (skipped for an item with a
//                      deferred-format problem, whose malformed record would
//                      read as a gap)
//   deferred-taken-by  "taken by X" where X is no item, or not a step
//   deferred-left-by   "left by X" with the same test
//   deferred-from      the from: path does not exist
// Warning (level 'warning'):
//   deferred-stale     an open record left by three or more distinct steps
//                      that are closed
// Limit: "never reused" (Owner decisions) is checked as far as a snapshot
// can: a wrong prefix, a duplicate id and a gap in D1..Dn (a gap means a
// record was deleted; records are dismissed, never deleted). A deleted last
// record whose id is then reused cannot be seen without history.
// An entry whose item file has parse errors is skipped: checkItems reports it.

const isStep = (it) => it?.meta?.kind === 'step'

function findingsOf(loaded, items, facts) {
  const out = []
  const broken = new Set(items.filter((it) => Array.isArray(it?.errors) && it.errors.length > 0).map((it) => it.file))
  const byId = new Map()
  for (const it of items) {
    const id = it?.meta?.id
    if (typeof id === 'string' && !byId.has(id)) byId.set(id, it)
  }
  const entries = (Array.isArray(loaded) ? loaded : []).filter((e) => e && !broken.has(e.file))
  const owners = new Map()

  const linkProblem = (who) => {
    const it = byId.get(who)
    if (!it) return `no item has id ${who}`
    if (!isStep(it)) return `${who} is a ${it.meta.kind ?? 'item without a kind'}, not a step`
    return null
  }

  for (const e of entries) {
    const id = typeof e.id === 'string' && e.id !== '' ? e.id : e.file
    const records = Array.isArray(e.records) ? e.records : []
    const problems = Array.isArray(e.problems) ? e.problems : []
    for (const p of problems) out.push({ id, rule: 'deferred-format', message: `${e.file}:${p.line}: ${p.message}` })

    for (const r of records) {
      if (r.item !== e.id) out.push({ id, rule: 'deferred-id', message: `${r.id} is on ${e.file} but its prefix is not ${id}` })
      const files = owners.get(r.id) ?? []
      files.push({ id, file: e.file })
      owners.set(r.id, files)
    }

    if (problems.length === 0) {
      const ns = [...new Set(records.filter((r) => r.item === e.id).map((r) => r.n))].sort((a, b) => a - b)
      const max = ns.length > 0 ? ns[ns.length - 1] : 0
      const missing = []
      for (let n = 1; n <= max; n++) if (!ns.includes(n)) missing.push(`${e.id}-D${n}`)
      if (missing.length > 0) {
        out.push({ id, rule: 'deferred-id', message: `ids must run D1..D${max} without gaps; missing ${missing.join(', ')} (records are dismissed, never deleted)` })
      }
    }

    for (const r of records) {
      if (r.state?.kind === 'taken') {
        const why = linkProblem(r.state.by)
        if (why) out.push({ id, rule: 'deferred-taken-by', message: `${r.id} is taken by ${r.state.by}, but ${why}` })
      }
      for (const l of Array.isArray(r.leftBy) ? r.leftBy : []) {
        const why = linkProblem(l.by)
        if (why) out.push({ id, rule: 'deferred-left-by', message: `${r.id} was left by ${l.by}, but ${why}` })
      }
      const path = r.from?.path
      if (typeof path === 'string' && !facts.exists(path)) out.push({ id, rule: 'deferred-from', message: `${r.id}: from: ${path} does not exist` })
      if (r.state?.kind === 'open') {
        const closed = [...new Set((r.leftBy ?? []).map((l) => l.by))].filter((by) => {
          const it = byId.get(by)
          return isStep(it) && it.meta.status === 'closed'
        })
        if (closed.length >= 3) {
          out.push({ id, rule: 'deferred-stale', level: 'warning', message: `${r.id} is open and was left by ${closed.join(', ')}; take it or dismiss it` })
        }
      }
    }
  }

  for (const [rid, files] of owners) {
    if (files.length < 2) continue
    out.push({ id: files[0].id, rule: 'deferred-id', message: `${rid} appears more than once: ${files.map((f) => f.file).join(', ')}` })
  }
  return out
}

// loaded: loadRecords' result; items: loadItems' result; facts.exists(path)
// answers for a repo-relative path. → [{ id, rule, message, level? }]
export function deferredFindings(loaded, items, facts) {
  try {
    return findingsOf(loaded, Array.isArray(items) ? items : [], facts)
  } catch (e) {
    return [{ id: 'deferred', rule: 'deferred-format', message: `deferred records unreadable: ${e instanceof Error ? e.message : String(e)}` }]
  }
}
