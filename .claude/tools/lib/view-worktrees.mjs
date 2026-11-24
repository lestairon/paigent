// Pure readers for `git worktree list --porcelain` and in-flight steps. No IO.

export function parseWorktrees(text) {
  const out = []
  let cur = null
  for (const line of String(text).split(/\r?\n/)) {
    if (line === '') {
      cur = null
      continue
    }
    if (line.startsWith('worktree ')) {
      cur = { path: line.slice(9), head: null, branch: null }
      out.push(cur)
    } else if (cur && line.startsWith('HEAD ')) cur.head = line.slice(5)
    else if (cur && line.startsWith('branch ')) cur.branch = line.slice(7)
  }
  return out
}

export function stepIdOfBranch(branch) {
  if (typeof branch !== 'string') return null
  const m = /^(?:refs\/heads\/)?step\/([A-Za-z][A-Za-z0-9]*)-/.exec(branch)
  return m ? m[1] : null
}

const time = (w) => (w.tipTime ?? -Infinity)

export function pickFlights(mainItems, worktrees, mainPath) {
  const groups = new Map()
  for (const w of worktrees) {
    if (w.path === mainPath) continue
    const id = stepIdOfBranch(w.branch)
    if (id === null) continue
    if (!groups.has(id)) groups.set(id, [])
    groups.get(id).push(w)
  }
  const flights = new Map()
  for (const [id, list] of groups) {
    if (mainItems.find((it) => it.meta.id === id)?.meta.status === 'closed') continue
    list.sort((a, b) => time(b) - time(a) || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
    const [win, ...rest] = list
    flights.set(id, { path: win.path, head: win.head, branch: win.branch, others: rest.map((w) => w.path).sort() })
  }
  return flights
}
