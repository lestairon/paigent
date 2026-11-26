// The backlog view's only git calls, all three read-only:
//   git -C <root> worktree list --porcelain
//   git -C <root> log -1 --format=%ct <sha>
//   git -C <root> log --no-color --format=%x1e%H%x09%P%x09%cs%x09%s --numstat <range>
// Reads the repository's worktree list, branch tip times and a step's numstat log; writes nothing.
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

// The only ranges the numstat call accepts: main..<sha> (a step in flight) and
// <sha>^1..<sha> (a closed step's merge) or <sha>..<sha>.
export const RANGE = /^(?:main|[0-9a-f]{7,40}(?:\^1)?)\.\.[0-9a-f]{7,40}$/

// → the numstat log text of range, or '' when the range does not match RANGE (git is not
// run), git fails, or root is not a repository.
export function logNumstat(root, range) {
  if (typeof root !== 'string' || root === '' || typeof range !== 'string' || !RANGE.test(range)) return ''
  try {
    const r = spawnSync('git', ['-C', root, 'log', '--no-color', '--format=%x1e%H%x09%P%x09%cs%x09%s', '--numstat', range], {
      encoding: 'utf8', timeout: 5000, maxBuffer: 64 * 1024 * 1024,
    })
    return r.status === 0 && typeof r.stdout === 'string' ? r.stdout : ''
  } catch {
    return ''
  }
}
