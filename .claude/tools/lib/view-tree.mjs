// The backlog view's tree: criteria at the root, steps under every criterion
// they test (else under the "not linked" group), plan tasks under their step,
// child steps under their parent step (not repeated at the criterion level),
// and a split step's proposed parts, with their outline tasks, under it.
// Pure: items, plans, ledgers and split proposals come in already read. Driven
// by the schema (backlog-view/schema.json, checked by view-schema.mjs) for
// kinds, fields, edges, roots and displays; "items", "plan-tasks" and
// "split-parts" are the only sources. Besides the tree it returns two maps:
// `keys`, each placed item's order key (formatChain of its chain, e.g. "75.3"),
// and `aliases`, each part skipped because its `becomes` names an existing item
// (part id → that item's id, e.g. S20/P11 → S31). With schema.deferred set and an open record
// among `records` (parsed deferred records, each with its item's root), the Deferred node
// (view-deferred.mjs) is the first root and its ids join `nodes`; without records nothing changes.
// With schema.rules.edges set, a placed step whose id maps in `rules` to stepRules data (view-rules.mjs)
// gets its rules node as its first child, before tasks, child steps and parts, and its ids join `nodes`.
import { byChainThenId, formatChain, orderChains } from '../../core/lib/backlog-order.mjs'
import { statusDisplay } from './view-schema.mjs'
import { deferredTree } from './view-deferred.mjs'
import { rulesNodes } from './view-rules.mjs'

const DEFAULT_FIELDS = { id: 'id', title: 'title', status: 'status', order: 'order' }
const basename = (file) => String(file ?? '').split('/').pop().replace(/\.md$/, '')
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
  const sourceType = (name) => schema.kinds[name]?.source?.type
  const nest = new Map() // child item kind → { parent: item kind, field } (step under step)
  let partKind = null
  let partParent = null
  let partField = null
  for (const e of schema.edges) {
    const childType = sourceType(e.child)
    const parentType = sourceType(e.parent)
    if (childType === 'items' && parentType === 'items' && e.parent !== rootKind) {
      nest.set(e.child, { parent: e.parent, field: e.field })
    } else if (childType === 'split-parts' && parentType === 'items') {
      ;[partKind, partParent, partField] = [e.child, e.parent, e.field]
    }
  }
  let outlineKind = null
  for (const e of schema.edges) {
    if (partKind && e.parent === partKind && sourceType(e.child) === 'split-parts') outlineKind = e.child
  }
  // Spec rules (schema.rules.edges): step → rules → rule-group → rule; none when the key is absent.
  const ruleEdges = Array.isArray(schema.rules?.edges) ? schema.rules.edges : []
  let rulesKind = null
  let rulesParent = null
  let groupKind = null
  let ruleKind = null
  for (const e of ruleEdges) {
    if (sourceType(e.child) === 'spec-rules' && sourceType(e.parent) === 'items') [rulesKind, rulesParent] = [e.child, e.parent]
  }
  for (const e of ruleEdges) {
    if (rulesKind && e.parent === rulesKind && sourceType(e.child) === 'spec-rules') groupKind = e.child
  }
  for (const e of ruleEdges) {
    if (groupKind && e.parent === groupKind && sourceType(e.child) === 'spec-rules') ruleKind = e.child
  }
  const ruleKinds = rulesKind && groupKind && ruleKind ? { rules: rulesKind, group: groupKind, rule: ruleKind } : null
  return { itemKindOf, taskKind, taskParent, rootKind, parentField, nest, partKind, partParent, partField, outlineKind, rulesParent, ruleKinds }
}

// The ids round the parent cycle through id ([id, …, id]), or null when the
// walk from id's parent along the parent field never returns to id.
function parentCycle(id, parentId, byId, field) {
  const path = [id]
  let cur = parentId
  for (let i = 0; i < byId.size; i++) {
    if (typeof cur !== 'string' || !byId.has(cur)) return null
    path.push(cur)
    if (cur === id) return path
    cur = byId.get(cur).meta[field]
  }
  return null
}

function partNodes({ schema, shape, stepId, root, proposal, firstFile, nodes, aliases }) {
  const { path, version, parts, changed } = proposal
  const out = []
  for (const part of parts) {
    const { n, title, dependsOn, estimate, becomes, outline } = part
    const id = `${stepId}/P${n}`
    if (becomes?.kind === 'item' && firstFile.has(becomes.id)) {
      aliases.set(id, becomes.id)
      continue
    }
    const status = becomes?.kind === 'dropped' ? 'dropped' : 'proposed'
    const badges = []
    if (Array.isArray(dependsOn)) {
      const text = dependsOn.length > 0 ? `after ${dependsOn.map((d) => `P${d}`).join(', ')}` : 'no dependencies'
      badges.push({ type: 'depends', text })
    }
    if (typeof estimate === 'number') badges.push({ type: 'estimate', text: `~${estimate} tasks` })
    if (changed?.has(n)) badges.push({ type: 'changed', text: `changed since v${version - 1}` })
    if (status === 'dropped') badges.push({ type: 'dropped', text: becomes.reason })
    nodes.set(id, { id, kind: shape.partKind, root, stepId, n, title, proposal: path })
    const children = (outline ?? []).map((line, i) => {
      const k = i + 1
      const oid = `${id}/${k}`
      nodes.set(oid, { id: oid, kind: shape.outlineKind, root, stepId, n, k, title: line, proposal: path })
      return {
        id: oid,
        kind: shape.outlineKind,
        title: line,
        status: status === 'dropped' ? 'dropped' : 'proposed',
        display: statusDisplay(schema, shape.outlineKind, status === 'dropped' ? 'dropped' : 'proposed'),
        badges: [],
        cost: null,
        statusFrom: 'proposal',
        children: [],
      }
    })
    out.push({
      id,
      kind: shape.partKind,
      title,
      status,
      display: statusDisplay(schema, shape.partKind, status),
      badges,
      cost: null,
      statusFrom: 'proposal',
      children,
    })
  }
  return out
}

function taskNodes({ schema, shape, stepId, stepStatus, root, plan, ledger, nodes }) {
  const done = ledger?.done ?? new Set()
  const cost = ledger?.cost ?? new Map()
  return plan.tasks.map(({ n, title }) => {
    const id = `${stepId}/T${n}`
    let status = 'unknown'
    let statusFrom = 'none'
    if (done.has(n)) [status, statusFrom] = ['done', 'ledger']
    else if (ledger?.superseded?.has(n)) [status, statusFrom] = ['done', 'superseded']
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

// → { roots: Node[], nodes: Map<id, Info>, keys: Map<id, string>, aliases: Map<partId, itemId> }
export function buildTree({ schema, items, plans, ledgers, proposals = new Map(), records = [], rules = new Map() }) {
  const shape = schemaShape(schema)
  const nodes = new Map()
  const firstFile = new Map() // base id → file of the item that kept it
  const placed = [] // { node, kind, meta, baseId, order }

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
    placed.push({ node, kind, meta, baseId, order: meta[fields.order] })
  }

  // Child steps: nested under their parent, not placed under criteria.
  const byId = new Map() // base id → placed entry (duplicate ids excluded)
  for (const p of placed) if (p.node.id === p.baseId) byId.set(p.baseId, p)
  const nested = new Map() // parent id → child nodes
  const nestedUnder = new Map() // child node → the parent id it is nested under
  for (const p of placed) {
    const rule = p.kind ? shape.nest.get(p.kind) : undefined
    if (!rule) continue
    const pid = p.meta[rule.field]
    if (typeof pid !== 'string' || pid === '') continue
    const target = byId.get(pid)
    if (!target || target.kind !== rule.parent) {
      p.node.badges.push({ type: 'error', text: `unknown parent ${pid}` })
      continue
    }
    const cycle = parentCycle(p.node.id, pid, byId, rule.field)
    if (cycle) {
      p.node.badges.push({ type: 'error', text: `parent cycle: ${cycle.join(' → ')}` })
      continue
    }
    if (!nested.has(pid)) nested.set(pid, [])
    nested.get(pid).push(p.node)
    nestedUnder.set(p.node, pid)
  }

  const rootNodes = placed.filter((p) => p.kind === shape.rootKind).map((p) => p.node)
  const rootById = new Map(rootNodes.map((n) => [n.id, n]))
  const unlinked = []
  for (const { node, kind, meta } of placed) {
    if (kind === shape.rootKind || nestedUnder.has(node)) continue
    const field = kind ? shape.parentField.get(kind) : undefined
    const parents = field ? [...new Set(asList(meta[field]))].filter((p) => rootById.has(p)) : []
    if (parents.length === 0) unlinked.push(node)
    for (const p of parents) rootById.get(p).children.push(node)
  }

  // Sorts nodes by the order key (none last), then by id; a child's key runs
  // through the parent it is actually nested under.
  const chains = orderChains(
    placed.map((p) => ({ id: p.node.id, order: p.order, parent: nestedUnder.get(p.node) ?? null })),
  )
  const sort = byChainThenId(chains, (node) => node.id)
  const roots = [...rootNodes].sort(sort)
  for (const r of roots) r.children.sort(sort)
  for (const [pid, kids] of nested) byId.get(pid).node.children.push(...kids.sort(sort))
  const keys = new Map()
  for (const [id, { chain }] of chains) keys.set(id, formatChain(chain))

  // Split steps: their proposed parts, after tasks and child steps.
  const aliases = new Map()
  if (shape.partKind) {
    for (const { node, kind, meta } of placed) {
      if (kind !== shape.partParent) continue
      const split = meta[shape.partField]
      if (typeof split !== 'string' || split === '' || !proposals.has(node.id)) continue
      const proposal = proposals.get(node.id)
      if (proposal.parts === null) {
        node.badges.push({ type: 'error', text: `split proposal not readable: ${proposal.path}` })
        continue
      }
      const label = proposal.version === null ? 'split proposal' : `split proposal v${proposal.version}`
      node.badges.push({ type: 'split', text: label })
      const root = nodes.get(node.id).root
      node.children.push(...partNodes({ schema, shape, stepId: node.id, root, proposal, firstFile, nodes, aliases }))
    }
  }
  // Spec rules: the rules node first, before tasks, child steps and parts.
  if (shape.ruleKinds && rules instanceof Map && rules.size > 0) {
    for (const { node, kind, baseId } of placed) {
      if (kind !== shape.rulesParent || node.id !== baseId) continue
      const data = rules.get(node.id)
      if (data === null || data === undefined) continue
      const built = rulesNodes({ stepId: node.id, root: nodes.get(node.id).root, data, schema, kinds: shape.ruleKinds })
      if (built === null) continue
      node.children.unshift(built.node)
      for (const [id, info] of built.infos) nodes.set(id, info)
    }
  }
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
  const deferred = schema.deferred ? deferredTree(records, schema.deferred) : null
  if (deferred !== null) {
    roots.unshift(deferred.node)
    for (const [id, info] of deferred.infos) nodes.set(id, info)
  }
  return { roots, nodes, keys, aliases }
}
