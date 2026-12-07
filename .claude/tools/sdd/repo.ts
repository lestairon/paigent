import { execFileSync } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
import { resolve } from 'node:path'

export class SddError extends Error {
  code: number
  constructor(message: string, code: number) {
    super(message)
    this.code = code
  }
}

function gitOut(cwd: string, args: string[]): { ok: boolean; out: string; said: string } {
  try {
    const out = execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    return { ok: true, out: out.trim(), said: '' }
  } catch (e) {
    let said = ''
    if (e && typeof e === 'object' && 'stderr' in e) said = String(e.stderr)
    return { ok: false, out: '', said: said.trim().split('\n')[0] ?? '' }
  }
}

// The git working tree containing cwd; with withCommit, one that also has a commit.
export function repoRoot(cwd: string, withCommit: boolean): string {
  const top = gitOut(cwd, ['rev-parse', '--show-toplevel'])
  let said = top.said
  if (top.ok) {
    if (!withCommit) return top.out
    const head = gitOut(top.out, ['rev-parse', '--verify', 'HEAD'])
    if (head.ok) return top.out
    said = head.said
  }
  throw new SddError(
    `SDD scripts must run from inside the git working tree you're executing in, with at least one commit (current directory: ${cwd}). If this is a new project, run 'git init' and make a first commit, then rerun.\ngit said: ${said}`,
    2,
  )
}

// Leading "-C DIR": returns the directory to work in and the remaining arguments.
export function parseDirFlag(args: string[], cwd: string): { cwd: string; rest: string[] } {
  if (args[0] !== '-C') return { cwd, rest: args }
  const dir = args[1] ?? ''
  const full = resolve(cwd, dir)
  if (dir === '' || !existsSync(full) || !statSync(full).isDirectory()) {
    throw new SddError(`bad -C directory: ${dir}`, 2)
  }
  return { cwd: full, rest: args.slice(2) }
}

export function runMain(main: () => void): void {
  try {
    main()
  } catch (e) {
    if (e instanceof SddError) {
      console.error(e.message)
      process.exit(e.code)
    }
    throw e
  }
}
