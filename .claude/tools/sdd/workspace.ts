import { existsSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve, sep } from 'node:path'
import { artifactPaths } from '../../core/lib/artifact-paths.mjs'
import { SddError, parseDirFlag, repoRoot, runMain } from './repo.ts'

// The ledger directory for a plan, created with its plan-path marker; returns its absolute path.
export function workspaceFor(cwd: string, plan: string): string {
  const planFile = resolve(cwd, plan)
  if (!existsSync(planFile) || !statSync(planFile).isFile()) {
    throw new SddError(`no such plan file: ${plan}`, 2)
  }
  const slug = basename(plan, '.md')
  if (slug === '' || slug === '.' || slug === '..') {
    throw new SddError(`cannot derive a workspace name from: ${plan}`, 2)
  }
  const root = realpathSync(repoRoot(cwd, false))
  let ledger: string
  try {
    ledger = artifactPaths(root).ledger
  } catch (e) {
    throw new SddError(e instanceof Error ? e.message : String(e), 2)
  }
  const base = join(root, ledger)
  const planDir = realpathSync(dirname(planFile))
  const planAbs = join(planDir, basename(planFile))
  const planId = planAbs.startsWith(root + sep) ? planAbs.slice(root.length + 1) : planAbs

  const owns = (dir: string): boolean => {
    const marker = join(dir, 'plan-path')
    if (existsSync(marker)) return readFileSync(marker, 'utf8').replace(/\n+$/, '') === planId
    mkdirSync(dir, { recursive: true })
    writeFileSync(marker, planId + '\n')
    return true
  }

  let dir = join(base, slug)
  if (!owns(dir)) {
    const parent = basename(planDir)
    dir = join(base, `${slug}-${parent}`)
    if (!owns(dir)) {
      let n = 2
      while (!owns(join(base, `${slug}-${parent}-${n}`))) n++
      dir = join(base, `${slug}-${parent}-${n}`)
    }
  }
  // Create-only: a project may commit its own .gitignore here.
  const ignore = join(base, '.gitignore')
  if (!existsSync(ignore)) writeFileSync(ignore, '*\n')
  return realpathSync(dir)
}

function main(): void {
  const { cwd, rest } = parseDirFlag(process.argv.slice(2), process.cwd())
  const plan = rest[0]
  if (rest.length !== 1 || plan === undefined) {
    throw new SddError('usage: sdd-workspace [-C DIR] PLAN_FILE', 2)
  }
  console.log(workspaceFor(cwd, plan))
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) runMain(main)
