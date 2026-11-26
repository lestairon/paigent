// The backlog view's schema (backlog-view/schema.json): validation and status
// display lookup. Pure; never throws on any JSON value.

const SOURCE_TYPES = ['items', 'plan-tasks', 'split-parts', 'spec-rules']
const LINK_TYPES = ['spec', 'plan', 'evidence', 'backticks', 'ledger']
const ITEM_FIELDS_REQUIRED = ['id', 'title', 'status']
const STATUS_PARTS = ['label', 'icon', 'colour']
const COLOUR = /^#[0-9a-fA-F]{6}$/
const UNKNOWN_COLOUR = '#8b949e'

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const isName = (v) => typeof v === 'string' && v.length > 0
const own = (obj, key) => isObject(obj) && Object.hasOwn(obj, key)

function checkKind(name, kind, errors) {
  const at = `kinds.${name}`
  if (!isObject(kind)) {
    errors.push(`${at} must be an object`)
    return
  }
  const source = kind.source
  if (!isObject(source)) {
    errors.push(`${at}.source must be an object`)
  } else if (!SOURCE_TYPES.includes(source.type)) {
    errors.push(`${at}.source.type must be one of ${SOURCE_TYPES.join(', ')}`)
  } else if (source.type === 'items') {
    if (!isName(source.kind)) errors.push(`${at}.source.kind must be a non-empty string`)
    if (!isObject(kind.fields)) {
      errors.push(`${at}.fields must be an object`)
    } else {
      for (const f of ITEM_FIELDS_REQUIRED) {
        if (!isName(kind.fields[f])) errors.push(`${at}.fields.${f} must be a non-empty string`)
      }
      if (own(kind.fields, 'order') && !isName(kind.fields.order)) errors.push(`${at}.fields.order must be a non-empty string`)
    }
  } else if (!isName(source.field)) {
    errors.push(`${at}.source.field must be a non-empty string`)
  }
  if (!isObject(kind.statuses) || Object.keys(kind.statuses).length === 0) {
    errors.push(`${at}.statuses must be a non-empty object`)
    return
  }
  for (const [status, d] of Object.entries(kind.statuses)) {
    const sat = `${at}.statuses.${status}`
    if (!isObject(d)) {
      errors.push(`${sat} must be an object`)
      continue
    }
    for (const part of STATUS_PARTS) {
      if (!isName(d[part])) errors.push(`${sat}.${part} must be a non-empty string`)
    }
    if (isName(d.colour) && !COLOUR.test(d.colour)) errors.push(`${sat}.colour must be #rrggbb`)
  }
}

// The optional unit key: the unit-record source and the kinds that get the unit pane.
function checkUnit(unit, declared, errors) {
  if (!isObject(unit)) {
    errors.push('unit must be an object')
    return
  }
  if (!isObject(unit.source) || unit.source.type !== 'unit-record') errors.push("unit.source.type must be 'unit-record'")
  if (!Array.isArray(unit.kinds) || unit.kinds.length === 0) {
    errors.push('unit.kinds must be a non-empty array')
    return
  }
  unit.kinds.forEach((k, i) => {
    if (!declared(k)) errors.push(`unit.kinds[${i}] must name a declared kind`)
  })
}

// The optional rules key: the edges that place spec-rules kinds in the tree.
// Returns the set of child kinds it names.
function checkRules(rules, declared, errors) {
  const children = new Set()
  if (!isObject(rules)) {
    errors.push('rules must be an object')
    return children
  }
  if (!Array.isArray(rules.edges)) {
    errors.push('rules.edges must be an array')
    return children
  }
  rules.edges.forEach((e, i) => {
    if (!isObject(e)) {
      errors.push(`rules.edges[${i}] must be an object`)
      return
    }
    for (const end of ['child', 'parent']) {
      if (!declared(e[end])) errors.push(`rules.edges[${i}].${end} must name a declared kind`)
    }
    if (!isName(e.field)) errors.push(`rules.edges[${i}].field must be a non-empty string`)
    if (isName(e.child)) children.add(e.child)
  })
  return children
}

// → string[]: empty when valid; each message names the JSON path at fault.
export function checkSchema(obj) {
  if (!isObject(obj)) return ['schema must be a JSON object']
  const errors = []
  if (obj.version !== 1) errors.push('version must be 1')
  const kinds = isObject(obj.kinds) ? obj.kinds : null
  if (!kinds || Object.keys(kinds).length === 0) {
    errors.push('kinds must be a non-empty object')
  } else {
    for (const [name, kind] of Object.entries(kinds)) checkKind(name, kind, errors)
  }
  const declared = (k) => isName(k) && kinds !== null && own(kinds, k) && isObject(kinds[k])
  const typeOf = (k) => (declared(k) && isObject(kinds[k].source) ? kinds[k].source.type : undefined)

  const edgeChildren = new Set()
  if (!Array.isArray(obj.edges)) {
    errors.push('edges must be an array')
  } else {
    obj.edges.forEach((e, i) => {
      if (!isObject(e)) {
        errors.push(`edges[${i}] must be an object`)
        return
      }
      for (const end of ['child', 'parent']) {
        if (!declared(e[end])) errors.push(`edges[${i}].${end} must name a declared kind`)
      }
      if (!isName(e.field)) errors.push(`edges[${i}].field must be a non-empty string`)
      if (isName(e.child)) edgeChildren.add(e.child)
    })
  }
  const ruleChildren = own(obj, 'rules') ? checkRules(obj.rules, declared, errors) : new Set()
  if (kinds) {
    for (const name of Object.keys(kinds)) {
      if (typeOf(name) === 'spec-rules' && !ruleChildren.has(name)) {
        errors.push(`kinds.${name} is a spec-rules kind but no rules edge's child`)
      }
      if (typeOf(name) === 'plan-tasks' && !edgeChildren.has(name)) {
        errors.push(`kinds.${name} is a plan-tasks kind but no edge's child`)
      }
      if (typeOf(name) === 'split-parts' && !edgeChildren.has(name)) {
        errors.push(`kinds.${name} is a split-parts kind but no edge's child`)
      }
    }
  }

  if (typeOf(obj.roots) !== 'items') errors.push('roots must name a declared kind whose source type is items')

  if (!isObject(obj.unlinked) || !isName(obj.unlinked.id) || !isName(obj.unlinked.title)) {
    errors.push('unlinked must be an object with non-empty id and title')
  }

  if (own(obj, 'unit')) checkUnit(obj.unit, declared, errors)
  if (own(obj, 'deferred')) {
    const d = obj.deferred
    if (!isObject(d)) {
      errors.push('deferred must be an object with non-empty id and title')
    } else {
      if (!isName(d.id)) errors.push('deferred.id must be a non-empty string')
      if (!isName(d.title)) errors.push('deferred.title must be a non-empty string')
      if (isName(d.id) && isObject(obj.unlinked) && d.id === obj.unlinked.id) errors.push('deferred.id must differ from unlinked.id')
    }
  }

  if (!isObject(obj.links)) {
    errors.push('links must be an object')
  } else {
    for (const [name, list] of Object.entries(obj.links)) {
      if (!declared(name)) errors.push(`links.${name} must name a declared kind`)
      if (!Array.isArray(list)) {
        errors.push(`links.${name} must be an array`)
        continue
      }
      list.forEach((v, i) => {
        if (!LINK_TYPES.includes(v)) errors.push(`links.${name}[${i}] must be one of ${LINK_TYPES.join(', ')}`)
      })
    }
  }
  return errors
}

// → { label, icon, colour } for a status of a kind; an undeclared one gets a
// neutral question mark.
export function statusDisplay(schema, kind, status) {
  const kinds = isObject(schema) ? schema.kinds : null
  const statuses = own(kinds, kind) && isObject(kinds[kind]) ? kinds[kind].statuses : null
  const d = typeof status === 'string' && own(statuses, status) ? statuses[status] : null
  if (isObject(d)) return { label: d.label, icon: d.icon, colour: d.colour }
  return { label: status ?? '?', icon: '?', colour: UNKNOWN_COLOUR }
}
