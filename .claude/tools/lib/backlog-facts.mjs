// The repo facts the backlog rules ask for (paths, and whether a commit is on
// main), shared by backlog-check and backlog-write. Reads files and runs git;
// never writes.
import { spawnSync } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
import { join } from 'node:path'

export const isFile = (p) => {
  try {
    return statSync(p).isFile()
  } catch {
    return false
  }
}

export function gitFacts(root) {
  const git = (...args) => spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' })
  const usable = git('rev-parse', '--verify', '--quiet', 'refs/heads/main').status === 0
  return (commit) => {
    if (!usable) return null
    if (git('rev-parse', '--verify', '--quiet', `${commit}^{commit}`).status !== 0) return 'missing'
    return git('merge-base', '--is-ancestor', commit, 'refs/heads/main').status === 0
  }
}

// The facts checkItems takes with requireGit, for repo-relative paths under
// root. onMain is asked once per commit.
export function repoFacts(root) {
  const onMain = gitFacts(root)
  const seen = new Map()
  return {
    exists: (p) => existsSync(join(root, p)),
    isFile: (p) => isFile(join(root, p)),
    onMain: (commit) => {
      if (!seen.has(commit)) seen.set(commit, onMain(commit))
      return seen.get(commit)
    },
    requireGit: true,
  }
}
