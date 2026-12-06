// The backlog view's Deferred node (S31 Task 9, spec §5.12, §7.5): open deferred records grouped
// exactly as deferred-match.mjs groups them (shared directory, then spec section, then rule), then
// one "touches unknown" group holding every open record with no group key (shown only when it has
// records). A record in several groups shows in each, marked "in <k> groups". Pure: no IO, never
// throws; any unreadable input gives null.
//
// deferredTree(records, { id, title }) → { node, infos } or null when no record is open.
//   records: parsed records (deferred-records.mjs), each with its item's root key; only
//     state.kind 'open' count; a record whose groups cannot be read is left out.
//   node: { id, kind: 'deferred', title, status: null, display, badges: [count], cost: null,
//     statusFrom: 'none', children: group nodes }. Group ids are "<id>/<group key>" (or
//     "<id>/unknown"), kind 'deferred-group', titles the directory, "<spec>#<section>" or
//     "rule <id>"; record nodes "<group id>/<record id>", kind 'record', title "<record id> — <what>".
//   infos: node id → { id, kind } for the Deferred node and groups, { id, kind, root, recordId,
//     item } for records (item: the item id that found it).
import { groupKeys, groupRecords } from '../../core/lib/deferred-match.mjs'
import { statusDisplay } from './view-schema.mjs'

const isName = (v) => typeof v === 'string' && v !== ''
const isObj = (v) => typeof v === 'object' && v !== null && !Array.isArray(v)

function groupTitle(key) {
  const i = key.indexOf(':')
  const kind = key.slice(0, i)
  const rest = key.slice(i + 1)
  return kind === 'rule' ? 'rule ' + rest : rest
}

const node = (id, kind, title, badges, children) => ({
  id,
  kind,
  title,
  status: null,
  display: statusDisplay(null, kind, null),
  badges,
  cost: null,
  statusFrom: 'none',
  children,
})

export function deferredTree(records, opts) {
  try {
    if (!isObj(opts) || !isName(opts.id) || !isName(opts.title) || !Array.isArray(records)) return null
    const { id, title } = opts
    const open = []
    const keysOf = new Map()
    for (const r of records) {
      if (!isObj(r) || !isName(r.id) || r.state?.kind !== 'open' || keysOf.has(r.id)) continue
      let keys
      try {
        keys = groupKeys(r)
      } catch {
        continue
      }
      keysOf.set(r.id, keys)
      open.push(r)
    }
    if (open.length === 0) return null
    const byId = new Map(open.map((r) => [r.id, r]))
    const infos = new Map([[id, { id, kind: 'deferred' }]])
    const recordNode = (gid, r) => {
      const rid = gid + '/' + r.id
      const k = keysOf.get(r.id).length
      infos.set(rid, { id: rid, kind: 'record', root: r.root, recordId: r.id, item: r.item })
      return node(rid, 'record', r.id + ' — ' + String(r.what ?? ''), k > 1 ? [{ type: 'multi', text: 'in ' + k + ' groups' }] : [], [])
    }
    const children = []
    const group = (gid, gtitle, list) => {
      infos.set(gid, { id: gid, kind: 'deferred-group' })
      children.push(node(gid, 'deferred-group', gtitle, [], list.map((r) => recordNode(gid, r))))
    }
    for (const g of groupRecords(open).groups) {
      group(id + '/' + g.key, groupTitle(g.key), g.ids.map((rid) => byId.get(rid)))
    }
    const unknown = open.filter((r) => keysOf.get(r.id).length === 0)
    if (unknown.length > 0) group(id + '/unknown', 'touches unknown', unknown)
    return { node: node(id, 'deferred', title, [{ type: 'count', text: open.length + ' open' }], children), infos }
  } catch {
    return null
  }
}
