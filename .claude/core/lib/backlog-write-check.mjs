// backlog-write's pre-write check: the error findings backlog-check would
// report on the edited files that it did not already report on the files as
// read. No IO; facts are backlog-facts' repoFacts (or the same shape).
import { parseItem } from './backlog-parse.mjs'
import { checkItems } from './backlog-rules.mjs'
import { orderFindings } from './backlog-order.mjs'
import { parseDeferred } from './deferred-records.mjs'
import { deferredFindings } from './deferred-rules.mjs'
import { renderIndex } from './backlog-render.mjs'
import { KNOWN_DUPLICATE_KEYS, indexFinding } from './backlog-index.mjs'

// { items: Map file → text, index: text | null } → every finding, as
// backlog-check --check computes them (items sorted by file, as loadItems).
function findingsOf({ items, index }, facts) {
  const files = [...items.keys()].sort()
  const parsed = files.map((f) => parseItem(items.get(f), f))
  const loaded = files.map((f, i) => {
    const { meta } = parsed[i]
    const { records, problems } = parseDeferred(items.get(f), { spec: meta.spec })
    return { file: f, id: meta.id, spec: meta.spec, status: meta.status, records, problems }
  })
  return [
    ...checkItems(parsed, facts),
    ...orderFindings(parsed, { known: KNOWN_DUPLICATE_KEYS }),
    ...deferredFindings(loaded, parsed, { exists: facts.exists }),
    ...indexFinding(index ?? null, renderIndex(parsed)),
  ]
}

// A finding's identity: id, rule and message, with a ":<line>" after a file
// name dropped so a shifted line number is the same finding.
const keyOf = (f) => JSON.stringify([f.id, f.rule, String(f.message).replace(/(\S\.\w+):\d+(?:-\d+)?/g, '$1')])
const errorsOf = (s, facts) => findingsOf(s, facts).filter((f) => f.level !== 'warning')

// → the error findings of after that before does not have (counted, so a
// second copy of an existing error is new).
export function introducedErrors(before, after, facts) {
  const counts = new Map()
  for (const f of errorsOf(before, facts)) counts.set(keyOf(f), (counts.get(keyOf(f)) ?? 0) + 1)
  const out = []
  for (const f of errorsOf(after, facts)) {
    const n = counts.get(keyOf(f)) ?? 0
    if (n > 0) counts.set(keyOf(f), n - 1)
    else out.push(f)
  }
  return out
}
