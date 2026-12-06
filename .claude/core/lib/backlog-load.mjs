// The backlog item loader shared by backlog-check, validate-plan and the
// backlog view, so they can never disagree on which files are items. The one
// module in lib/ that reads files; it never writes.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { parseItem } from './backlog-parse.mjs'
import { parseDeferred } from './deferred-records.mjs'

// The main checkout of a worktree root, read from files only (no git, so
// --summary stays git-free): <root>/.git is a file `gitdir: X`, X/commondir
// names the common git dir (relative to X), and its parent is the checkout.
// → a path, or null when root is not a worktree or anything cannot be read.
export function mainCheckoutOf(root) {
  try {
    const dotGit = join(root, '.git')
    if (!statSync(dotGit).isFile()) return null
    const m = /^gitdir:\s*(.+?)\s*$/m.exec(readFileSync(dotGit, 'utf8'))
    if (!m) return null
    const gitdir = resolve(root, m[1])
    const common = readFileSync(join(gitdir, 'commondir'), 'utf8').trim()
    if (common === '') return null
    return dirname(resolve(gitdir, common))
  } catch {
    return null
  }
}

// → (repo) => the sibling's parsed items, null when <dirname(main checkout)>/<repo>
// has no .claude/backlog/items/, or 'self' when repo is the main checkout's own
// directory name. Cached per repo.
export function siblingLookup(root) {
  const main = resolve(mainCheckoutOf(root) ?? root)
  const self = basename(main)
  const cache = new Map()
  return (repo) => {
    if (repo === self) return 'self'
    if (!cache.has(repo)) {
      const dir = join(dirname(main), repo)
      cache.set(repo, existsSync(join(dir, '.claude', 'backlog', 'items')) ? loadItems(dir) : null)
    }
    return cache.get(repo)
  }
}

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
