import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { planTasks } from '../../core/lib/plan-rules.mjs'
import { SddError, parseDirFlag, runMain } from './repo.ts'
import { workspaceFor } from './workspace.ts'

// The text of "### Task N:" through the line before the next level 1-3 heading (or end of file).
export function taskText(planText: string, n: number): string | undefined {
  const task = planTasks(planText).find((t: { n: number }) => t.n === n)
  if (!task) return undefined
  const lines = planText.split(/\r?\n/)
  if (lines[lines.length - 1] === '') lines.pop()
  return lines.slice(task.line - 1, task.end - 1).join('\n') + '\n'
}

function main(): void {
  const { cwd, rest } = parseDirFlag(process.argv.slice(2), process.cwd())
  const [plan, num, outArg] = rest
  if (rest.length < 2 || rest.length > 3 || plan === undefined || num === undefined) {
    throw new SddError('usage: task-brief [-C DIR] PLAN_FILE TASK_NUMBER [OUTFILE]', 2)
  }
  if (!/^[1-9][0-9]*$/.test(num)) {
    throw new SddError(`TASK_NUMBER must be a positive integer: ${num}`, 2)
  }
  const planFile = resolve(cwd, plan)
  if (!existsSync(planFile) || !statSync(planFile).isFile()) {
    throw new SddError(`no such plan file: ${plan}`, 2)
  }
  const text = taskText(readFileSync(planFile, 'utf8'), Number(num))
  if (text === undefined) {
    throw new SddError(`task ${num} not found in ${plan} (no heading matching 'Task ${num}')`, 3)
  }
  const out = outArg !== undefined ? resolve(cwd, outArg) : join(workspaceFor(cwd, plan), `task-${num}-brief.md`)
  writeFileSync(out, text)
  console.log(`wrote ${out}: ${text.split('\n').length - 1} lines`)
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) runMain(main)
