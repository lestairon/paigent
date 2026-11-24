// The backlog view's tree: criteria at the root, steps under every criterion
// they test (else under the "not linked" group), plan tasks under their step.
// Pure: items, plans and ledgers come in already read. Driven by the schema
// (backlog-view/schema.json, checked by view-schema.mjs) for kinds, fields,
// edges, roots and displays; "items" and "plan-tasks" are the only sources.
import { statusDisplay } from './view-schema.mjs'

const DEFAULT_FIELDS = { id: 'id', title: 'title', status: 'status', order: 'order' }
const basename = (file) => String(file ?? '').split('/').pop().replace(/\.md$/, '')
const orderKey = (v) => (Number.isFinite(v) ? v : Infinity)
// Sorts nodes by their item's order (none last), then by id.
const byOrderThenId = (orders) => (a, b) =>
  orderKey(orders.get(a)) - orderKey(orders.get(b)) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
const asList = (v) => (Array.isArray(v) ? v : v === undefined || v === null ? [] : [v])

function schemaShape(schema) {
  const itemKindOf = new Map() // item meta.kind → schema kind name
  let taskKind = null
  for (const [name, k] of Object.entries(schema.kinds)) {
    if (k.source.type === 'items') itemKindOf.set(k.source.kind, name)
    else if (k.source.type === 'plan-tasks') taskKind = name
  }
  const rootKind = schema.roots
  const parentField = new Map() // child kind → field naming its root-kind parents
  let taskParent = null
  for (const e of schema.edges) {
    if (e.child === taskKind) taskParent = e.parent
    else if (e.parent === rootKind) parentField.set(e.child, e.field)
  }
  return { itemKindOf, taskKind, taskParent, rootKind, parentField }
}

function taskNodes({ schema, shape, stepId, stepStatus, root, plan, ledger, nodes }) {
  const done = ledger?.done ?? new Set()
  const cost = ledger?.cost ?? new Map()
  return plan.tasks.map(({ n, title }) => {
    const id = `${stepId}/T${n}`
    let status = 'unknown'
    let statusFrom = 'none'
    if (done.has(n)) [status, statusFrom] = ['done', 'ledger']
    else if (stepStatus === 'closed') [status, statusFrom] = ['done', 'step closed']
    nodes.set(id, { id, kind: shape.taskKind, root, stepId, n, title, plan: plan.path })
    return {
      id,
      kind: shape.taskKind,
      title,
      status,
      display: statusDisplay(schema, shape.taskKind, status),
      badges: [],
      cost: cost.get(n) ?? null,
      statusFrom,
      children: [],
    }
  })
}

// → { roots: Node[], nodes: Map<id, Info> }
export function buildTree({ schema, items, plans, ledgers }) {
  const shape = schemaShape(schema)
  const nodes = new Map()
  const firstFile = new Map() // base id → file of the item that kept it
  const placed = [] // { node, kind, meta }
  const orders = new Map() // node → its item's order, for sorting only

  for (const { item, root, flight } of items) {
    const meta = item.meta ?? {}
    const kind = shape.itemKindOf.get(meta.kind) ?? null
    const fields = (kind && schema.kinds[kind].fields) || DEFAULT_FIELDS
    const badges = []
    if (flight) {
      badges.push({ type: 'flight', text: `in flight · ${flight.path}` })
      for (const other of flight.others ?? []) badges.push({ type: 'warning', text: `also on ${other}` })
    }
    if (item.errors.length > 0) badges.push({ type: 'error', text: `${item.errors.length} parse error(s)` })
    if (!kind && meta.kind !== undefined) badges.push({ type: 'error', text: `unknown kind "${meta.kind}"` })

    const baseId = meta[fields.id] ?? `file:${basename(item.file)}`
    let id = baseId
    if (firstFile.has(baseId)) {
      id = `${baseId}@${basename(item.file)}`
      badges.push({ type: 'error', text: `duplicate id ${baseId} (also ${firstFile.get(baseId)})` })
    } else {
      firstFile.set(baseId, item.file)
    }

    const nodeKind = kind ?? meta.kind ?? null
    const status = meta[fields.status]
    const node = {
      id,
      kind: nodeKind,
      title: meta[fields.title] ?? id,
      status,
      display: statusDisplay(schema, nodeKind, status),
      badges,
      cost: null,
      statusFrom: 'item',
      children: [],
    }
    orders.set(node, meta[fields.order])
    nodes.set(id, { id, kind: nodeKind, root, file: item.file, item })

    if (kind && kind === shape.taskParent && plans.has(id)) {
      const plan = plans.get(id)
      if (plan.tasks === null) {
        badges.push({ type: 'error', text: `plan not readable: ${plan.path}` })
      } else {
        const ledger = ledgers.get(id) ?? null
        node.children = taskNodes({ schema, shape, stepId: id, stepStatus: status, root, plan, ledger, nodes })
      }
    }
    placed.push({ node, kind, meta })
  }

  const rootNodes = placed.filter((p) => p.kind === shape.rootKind).map((p) => p.node)
  const rootById = new Map(rootNodes.map((n) => [n.id, n]))
  const unlinked = []
  for (const { node, kind, meta } of placed) {
    if (kind === shape.rootKind) continue
    const field = kind ? shape.parentField.get(kind) : undefined
    const parents = field ? [...new Set(asList(meta[field]))].filter((p) => rootById.has(p)) : []
    if (parents.length === 0) unlinked.push(node)
    for (const p of parents) rootById.get(p).children.push(node)
  }

  const sort = byOrderThenId(orders)
  const roots = [...rootNodes].sort(sort)
  for (const r of roots) r.children.sort(sort)
  if (unlinked.length > 0) {
    unlinked.sort(sort)
    const { id, title } = schema.unlinked
    roots.push({
      id,
      kind: 'group',
      title,
      status: null,
      display: statusDisplay(schema, 'group', null),
      badges: [],
      cost: null,
      statusFrom: 'none',
      children: unlinked,
    })
    nodes.set(id, { id, kind: 'group' })
  }
  return { roots, nodes }
}
