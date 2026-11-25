// The backlog item loader shared by backlog-check, validate-plan and the
// backlog view, so they can never disagree on which files are items. The one
// module in lib/ that reads files; it never writes.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parseItem } from './backlog-parse.mjs'
import { parseDeferred } from './deferred-records.mjs'

export function loadItems(root) {
  const dir = join(root, '.claude', 'backlog', 'items')
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => parseItem(readFileSync(join(dir, f), 'utf8'), `.claude/backlog/items/${f}`))
}

// One entry per item file, in loadItems' order: the item's id, spec and status
// (undefined when absent) and its ## Deferred records and problems.
export function loadRecords(root) {
  const dir = join(root, '.claude', 'backlog', 'items')
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => {
      const file = `.claude/backlog/items/${f}`
      const text = readFileSync(join(dir, f), 'utf8')
      const { meta } = parseItem(text, file)
      const { records, problems } = parseDeferred(text, { spec: meta.spec })
      return { file, id: meta.id, spec: meta.spec, status: meta.status, records, problems }
    })
}
