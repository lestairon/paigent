// The backlog item loader shared by backlog-check and the backlog view, so
// the two can never disagree on which files are items. The one module in
// lib/ that reads files; it never writes.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parseItem } from './backlog-parse.mjs'

export function loadItems(root) {
  const dir = join(root, '.claude', 'backlog', 'items')
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => parseItem(readFileSync(join(dir, f), 'utf8'), `.claude/backlog/items/${f}`))
}
