// The backlog view's only git calls, both read-only:
//   git -C <root> worktree list --porcelain
//   git -C <root> log -1 --format=%ct <sha>
// Reads the repository's worktree list and branch tip times; writes nothing.
import { spawnSync } from 'node:child_process'
import { parseWorktrees, stepIdOfBranch } from '../lib/view-worktrees.mjs'

const run = (args) => spawnSync('git', args, { encoding: 'utf8', timeout: 2000 })

// → the porcelain text, or '' when git is missing or root is not a repo.
export function worktreeText(root) {
  try {
    const r = run(['-C', root, 'worktree', 'list', '--porcelain'])
    return r.status === 0 && typeof r.stdout === 'string' ? r.stdout : ''
  } catch {
    return ''
  }
}

function tipTime(root, head) {
  if (typeof head !== 'string' || !/^[0-9a-f]{4,64}$/i.test(head)) return null
  try {
    const r = run(['-C', root, 'log', '-1', '--format=%ct', head])
    const t = r.status === 0 ? Number(String(r.stdout).trim()) : NaN
    return Number.isFinite(t) ? t : null
  } catch {
    return null
  }
}

// → [{ path, head, branch, tipTime }]; tipTime only for step branches (else null).
export function listWorktrees(root, text = worktreeText(root)) {
  return parseWorktrees(text).map((w) => ({
    ...w,
    tipTime: stepIdOfBranch(w.branch) === null ? null : tipTime(root, w.head),
  }))
}
