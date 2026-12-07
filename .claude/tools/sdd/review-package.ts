import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { SddError, parseDirFlag, repoRoot, runMain } from './repo.ts'
import { workspaceFor } from './workspace.ts'

function git(repo: string, args: string[]): string {
  return execFileSync('git', ['-C', repo, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 1024 * 1024 * 1024,
  })
}

function resolveCommit(repo: string, name: string, label: string): string {
  try {
    return git(repo, ['rev-parse', '--verify', '--quiet', `${name}^{commit}`]).trim()
  } catch {
    throw new SddError(`${label} is not a commit: ${name}`, 2)
  }
}

function descends(repo: string, base: string, head: string): boolean {
  try {
    git(repo, ['merge-base', '--is-ancestor', base, head])
    return true
  } catch {
    return false
  }
}

function main(): void {
  const { cwd, rest } = parseDirFlag(process.argv.slice(2), process.cwd())
  const [plan, baseArg, headArg, outArg] = rest
  if (rest.length < 3 || rest.length > 4 || plan === undefined || baseArg === undefined || headArg === undefined) {
    throw new SddError('usage: review-package [-C DIR] PLAN_FILE BASE HEAD [OUTFILE]', 2)
  }
  const repo = repoRoot(cwd, true)
  const base = resolveCommit(repo, baseArg, 'BASE')
  const head = resolveCommit(repo, headArg, 'HEAD')
  if (!descends(repo, base, head)) {
    throw new SddError(`HEAD (${headArg}) does not descend from BASE (${baseArg})`, 3)
  }
  const commits = git(repo, ['log', '--reverse', '--format=%h %s', `${base}..${head}`]).split('\n').filter((l) => l !== '')
  if (commits.length === 0) {
    throw new SddError(`empty range: ${baseArg}..${headArg} has no commits`, 3)
  }
  const sb = git(repo, ['rev-parse', '--short', base]).trim()
  const sh = git(repo, ['rev-parse', '--short', head]).trim()
  const files = git(repo, ['diff', '--name-status', base, head])
  const diff = git(repo, ['diff', '-U10', base, head])
  const text = [
    `# Review package: ${sb}..${sh}`,
    '',
    '## Commits',
    '',
    ...commits,
    '',
    '## Files changed',
    '',
    files.replace(/\n+$/, ''),
    '',
    '## Diff',
    '',
    diff,
  ].join('\n')
  const out = outArg !== undefined ? resolve(cwd, outArg) : join(workspaceFor(cwd, plan), `review-${sb}..${sh}.diff`)
  writeFileSync(out, text)
  console.log(`wrote ${out}: ${commits.length} commit(s), ${Buffer.byteLength(text)} bytes`)
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) runMain(main)
