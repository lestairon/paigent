// Changed data for the unit pane (S31 Task 3, spec §7.2): the step's git range from its item,
// the parse of `git log --format=%x1e%H%x09%P%x09%cs%x09%s --numstat`, a task's commits inside
// the step log, the merge-range guard, per-path sums, and (Task 6) fix-wave commits folded into
// the tasks whose files they touch. Pure: no IO, never throws.

const SHA = /^[0-9a-f]{7,40}$/
const isSha = (s) => typeof s === 'string' && SHA.test(s)
const isObj = (x) => x !== null && typeof x === 'object'

// The ruling on step ranges: a closed step with both commit: and branch: reads its merge's
// first-parent range; a step in flight reads main..<head>; anything else is null (not recorded).
export function stepRange(item, flightHead) {
  if (!isObj(item)) return null
  if (item.status === 'closed') {
    const ok = isSha(item.commit) && typeof item.branch === 'string' && item.branch.trim() !== ''
    return ok ? item.commit + '^1..' + item.commit : null
  }
  return isSha(flightHead) ? 'main..' + flightHead : null
}

// git's C-style quoting of unusual paths ("a\tb", "\303\251").
function unquote(p) {
  if (p.length < 2 || p[0] !== '"' || p[p.length - 1] !== '"') return p
  const bytes = []
  const body = p.slice(1, -1)
  const simple = { n: 10, t: 9, r: 13, b: 8, f: 12, v: 11, a: 7, '\\': 92, '"': 34 }
  for (let i = 0; i < body.length; i++) {
    const ch = body[i]
    if (ch === '\\' && i + 1 < body.length) {
      const o = body.slice(i + 1, i + 4)
      if (/^[0-7]{3}$/.test(o)) { bytes.push(parseInt(o, 8) & 255); i += 3; continue }
      const e = simple[body[i + 1]]
      if (e !== undefined) { bytes.push(e); i += 1; continue }
    }
    for (const b of new TextEncoder().encode(ch)) bytes.push(b)
  }
  return new TextDecoder().decode(new Uint8Array(bytes))
}

// A rename keeps its new path: "a => b" gives b, "dir/{a => b}/f" gives dir/b/f.
function newPath(raw) {
  const p = unquote(raw)
  const brace = p.match(/^(.*)\{(.*) => (.*)\}(.*)$/)
  if (brace) {
    const [, pre, , to, post] = brace
    return to === '' ? pre + post.replace(/^\//, '') : pre + to + post
  }
  const i = p.indexOf(' => ')
  return i < 0 ? p : unquote(p.slice(i + 4))
}

const count = (s) => (/^\d+$/.test(s) ? Number(s) : null)

// → [{ sha, parents, date, subject, files: [{ path, added, deleted }] }], newest first as git
// lists them. A binary file's counts are null. A record whose header is malformed is skipped.
export function parseNumstat(text) {
  if (typeof text !== 'string') return []
  const out = []
  for (const rec of text.split('\x1e')) {
    const lines = rec.split('\n')
    const head = lines[0].split('\t')
    if (head.length < 4) continue
    const [sha, parents, date] = head
    if (!SHA.test(sha)) continue
    const files = []
    for (const line of lines.slice(1)) {
      const m = line.match(/^(\d+|-)\t(\d+|-)\t(.+)$/)
      if (m) files.push({ path: newPath(m[3]), added: count(m[1]), deleted: count(m[2]) })
    }
    out.push({
      sha,
      parents: parents.split(' ').filter((p) => SHA.test(p)),
      date,
      subject: head.slice(3).join('\t'),
      files,
    })
  }
  return out
}

const sameSha = (a, b) => isSha(a) && isSha(b) && (a.startsWith(b) || b.startsWith(a))
const indexOfSha = (commits, sha) => commits.findIndex((c) => isObj(c) && sameSha(c.sha, sha))

// The commits after base up to and including tip, newest first; null when either is not in the
// list (or tip is older than base). base equal to tip gives [].
export function commitsBetween(commits, base, tip) {
  if (!Array.isArray(commits) || !isSha(base) || !isSha(tip)) return null
  const t = indexOfSha(commits, tip)
  const b = indexOfSha(commits, base)
  if (t < 0 || b < 0 || t > b) return null
  return commits.slice(t, b)
}

// The merge-range guard: the newest commit must be the item's commit and a two-parent merge.
export function mergeChecked(commits, commitSha) {
  if (!Array.isArray(commits) || commits.length === 0 || !isSha(commitSha)) return null
  const top = commits[0]
  if (!isObj(top) || typeof top.sha !== 'string' || !top.sha.startsWith(commitSha)) return null
  return Array.isArray(top.parents) && top.parents.length === 2 ? commits : null
}

const addCount = (a, b) => (a === null || b === null ? null : a + b)

// → { files (summed per path, sorted by path), added, deleted, commits: [{ sha, date, subject,
// files }] }, or null for anything not a list. A path with any binary (null) count stays null;
// the totals sum the numeric counts only, as git's --shortstat does.
export function changedOf(commits) {
  if (!Array.isArray(commits)) return null
  const byPath = new Map()
  const list = []
  for (const c of commits) {
    if (!isObj(c)) continue
    const files = Array.isArray(c.files) ? c.files.filter((f) => isObj(f) && typeof f.path === 'string') : []
    list.push({ sha: c.sha, date: c.date, subject: c.subject, files })
    for (const f of files) {
      const added = Number.isInteger(f.added) ? f.added : null
      const deleted = Number.isInteger(f.deleted) ? f.deleted : null
      const prev = byPath.get(f.path)
      byPath.set(f.path, prev
        ? { path: f.path, added: addCount(prev.added, added), deleted: addCount(prev.deleted, deleted) }
        : { path: f.path, added, deleted })
    }
  }
  const files = [...byPath.values()].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
  const sum = (k) => files.reduce((n, f) => n + (f[k] === null ? 0 : f[k]), 0)
  return { files, added: sum('added'), deleted: sum('deleted'), commits: list }
}

const pathsOf = (c) => (Array.isArray(c.files) ? c.files.filter((f) => isObj(f) && typeof f.path === 'string').map((f) => f.path) : [])

// Fix waves fold into tasks (S31 Task 6, spec §5.11, §7.5). tasks is taskRanges's Map n → { base,
// tip }, fixes is fixRanges's list of { n, base, tip }. → { byTask: Map<n, commits[]>, stepOnly,
// fixOf: Map<sha, n> }, every list newest first as commits are. A task's own commits are its range
// (commitsBetween); a task with no range, or a range not found in commits, is absent from byTask
// (base equal to tip gives []). Each fix commit goes once under every task whose own commits touch
// one of its paths, else to stepOnly; fixOf maps it to its wave. Any other commit (the merge, the
// plan commit, a commit in no range) goes to stepOnly. Where ranges overlap, a task range wins over
// a fix range, and an earlier task (in the Map's order) over a later one. null commits gives null.
export function attributeCommits(arg) {
  try {
    if (!isObj(arg) || !Array.isArray(arg.commits)) return null
    const { commits } = arg
    const tasks = arg.tasks instanceof Map ? arg.tasks : new Map()
    const fixes = Array.isArray(arg.fixes) ? arg.fixes : []
    const own = new Map()
    const ownOf = new Map()
    for (const [n, r] of tasks) {
      if (!Number.isInteger(n) || !isObj(r)) continue
      const list = commitsBetween(commits, r.base, r.tip)
      if (list === null) continue
      own.set(n, list)
      for (const x of list) if (!ownOf.has(x)) ownOf.set(x, n)
    }
    const taskFiles = [...own].map(([n, list]) => [n, new Set(list.flatMap(pathsOf))])
    const waveOf = new Map()
    for (const f of fixes) {
      if (!isObj(f) || !Number.isInteger(f.n)) continue
      const list = commitsBetween(commits, f.base, f.tip)
      if (list === null) continue
      for (const x of list) if (!ownOf.has(x) && !waveOf.has(x)) waveOf.set(x, f.n)
    }
    const byTask = new Map([...own.keys()].map((n) => [n, []]))
    const stepOnly = []
    const fixOf = new Map()
    for (const x of commits) {
      if (!isObj(x)) continue
      if (ownOf.has(x)) {
        byTask.get(ownOf.get(x)).push(x)
        continue
      }
      if (waveOf.has(x)) {
        fixOf.set(x.sha, waveOf.get(x))
        const paths = pathsOf(x)
        const hit = taskFiles.filter(([, set]) => paths.some((p) => set.has(p))).map(([n]) => n)
        if (hit.length === 0) stepOnly.push(x)
        else for (const n of hit) byTask.get(n).push(x)
        continue
      }
      stepOnly.push(x)
    }
    return { byTask, stepOnly, fixOf }
  } catch {
    return null
  }
}
