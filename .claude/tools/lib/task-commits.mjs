// Maps a step's commits to its plan tasks and sizes each task (S35, R3).
// Method 1 reads the task tag in a commit subject; method 2 reads the ledger's progress.md range
// for a task method 1 found nothing for. Same rules as the pipeline study's build-tasks.mjs.

import { DEFAULT_PATHS } from '../../core/lib/artifact-paths.mjs'

const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')

// Size excludes ledgers and context packs (the ledger's first segment), plan text, and any generated backlog index.
export function excludes(paths = DEFAULT_PATHS) {
  const ledgerTop = String(paths.ledger ?? DEFAULT_PATHS.ledger).split('/')[0]
  const plans = String(paths.plans ?? DEFAULT_PATHS.plans)
  return [new RegExp('^' + reEsc(ledgerTop) + '/'), new RegExp('^' + reEsc(plans) + '/'), /(^|\/)backlog\/index[^/]*$/]
}
export const EXCL = excludes(DEFAULT_PATHS)
export const SKIP_SUBJ = /close-?out|^plan\(|: plan\b|plan rev|ruling|^backlog\(|item in.progress|^Merge /i

export function taskOfSubject(s) {
  const m = s.match(/\bT(\d+)\b/) || s.match(/\bTask (\d+)\b/i) || s.match(/\btask-(\d+)\b/)
  return m ? +m[1] : null
}

// Task kind from the files changed; a test is classed by what it tests, so it is left out.
export function kindOfFiles(ns) {
  const by = { rust: 0, view: 0, tool: 0, text: 0, other: 0 }
  for (const r of ns) {
    if (/^\.claude\/tools\/tests\/|(^|\/)tests?\//.test(r.f)) continue
    const n = r.a + r.d
    if (/\.rs$|Cargo\.toml$/.test(r.f)) by.rust += n
    else if (/backlog-view\/|lib\/(view-|unit-)|\.css$|static\//.test(r.f)) by.view += n
    else if (/\.m?js$/.test(r.f)) by.tool += n
    else if (/\.md$/.test(r.f)) by.text += n
    else by.other += n
  }
  const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0]
  return top[1] > 0 ? top[0] : 'none'
}

const count = (v) => (Number.isFinite(+v) ? Math.max(0, +v) : 0)

function normalise(commits) {
  if (!Array.isArray(commits)) return []
  const out = []
  for (const c of commits) {
    if (!c || typeof c !== 'object') continue
    const files = Array.isArray(c.files)
      ? c.files.filter((x) => x && typeof x.path === 'string').map((x) => ({ path: x.path, added: count(x.added), deleted: count(x.deleted) }))
      : []
    out.push({ h: typeof c.h === 'string' ? c.h : '', subject: typeof c.subject === 'string' ? c.subject : '', files })
  }
  return out
}

const sameSha = (a, b) => a !== '' && b !== '' && (a.startsWith(b) || b.startsWith(a))

// The commits after <a> up to and including <b>, in list order; [] when either end is not in the list.
function rangeCommits(list, line) {
  const r = line.match(/\b([0-9a-f]{2,40})\.\.([0-9a-f]{2,40})\b/)
  if (!r) return []
  const from = list.findIndex((c) => sameSha(c.h, r[1]))
  const to = list.findIndex((c) => sameSha(c.h, r[2]))
  if (from < 0 || to < 0 || to <= from) return []
  return list.slice(from + 1, to + 1).filter((c) => !SKIP_SUBJ.test(c.subject))
}

function sized(cs, excl = EXCL) {
  const rows = []
  const paths = new Set()
  let linesAdded = 0
  let linesDeleted = 0
  for (const c of cs) {
    for (const f of c.files) {
      if (excl.some((r) => r.test(f.path))) continue
      rows.push({ f: f.path, a: f.added, d: f.deleted })
      paths.add(f.path)
      linesAdded += f.added
      linesDeleted += f.deleted
    }
  }
  return { linesAdded, linesDeleted, sizeLines: linesAdded + linesDeleted, files: paths.size, kind: kindOfFiles(rows), paths }
}

export function mapCommits(input) {
  const empty = { byTask: {}, fileTasks: {} }
  try {
    if (!input || typeof input !== 'object') return empty
    const taskNums = (Array.isArray(input.taskNums) ? input.taskNums : []).filter((n) => Number.isInteger(n))
    const list = normalise(input.commits)
    const lines = typeof input.progress === 'string' ? input.progress.split('\n') : []
    const picked = Object.fromEntries(taskNums.map((t) => [t, { method: 'none', commits: [] }]))
    for (const c of list) {
      if (SKIP_SUBJ.test(c.subject)) continue
      const t = taskOfSubject(c.subject)
      if (t !== null && picked[t]) {
        picked[t].commits.push(c)
        picked[t].method = 'subject'
      }
    }
    for (const t of taskNums) {
      if (picked[t].commits.length) continue
      const re = new RegExp('^\\W*Task ' + t + ':')
      const line = lines.filter((l) => re.test(l)).pop() || ''
      const cs = rangeCommits(list, line)
      if (cs.length) {
        picked[t].commits = cs
        picked[t].method = 'ledger-range'
      }
    }
    const excl = input.paths && typeof input.paths === 'object' ? excludes(input.paths) : EXCL
    const byTask = {}
    const fileTasks = {}
    for (const t of taskNums) {
      const { method, commits } = picked[t]
      const { paths, ...size } = sized(commits, excl)
      byTask[t] = { method, commits, ...size }
      for (const p of paths) (fileTasks[p] ||= []).push(t)
    }
    for (const p of Object.keys(fileTasks)) fileTasks[p].sort((a, b) => a - b)
    return { byTask, fileTasks }
  } catch {
    return empty
  }
}
