// Pure ladder and roll-up for units (spec 5.4). No IO, never throws.
// Ladders: a task goes briefed -> committed -> check passes -> review clean -> merged; a step goes
//   planned -> built (all tasks review clean) -> branch review clean -> merged (closed). An idea
//   (umbrella) is the roll-up of its child steps' rungs.
// Task signals (the highest present wins; a higher signal implies the lower ones):
//   briefed       task-<n>-brief.md in the ledger directory
//   committed     task-<n>-report.md in the ledger directory
//   check passes  no signal of its own yet; reached only through a higher rung
//   review clean  a "Task <n>: complete" line in progress.md
//   merged        the step item's status is closed
//   A task in the ledger's superseded set is { state: 'superseded', rung: null }.
// Step signals: closed -> merged; built -> branch review clean; planned or in-progress with every
//   live task at review clean or above (at least one) -> built, otherwise planned; any other
//   status -> null.
// Roll-up: dropped and superseded children do not count; counts[rung] is the number of live
//   children at or above that rung; lowest is the lowest live rung.
// Missing data is null, never a pass: no signal gives a null rung, and one live child with a null
//   (or unknown) rung makes lowest null.

export const TASK_RUNGS = Object.freeze(['briefed', 'committed', 'check passes', 'review clean', 'merged'])
export const STEP_RUNGS = Object.freeze(['planned', 'built', 'branch review clean', 'merged'])

const has = (set, n) => {
  try {
    return typeof set?.has === 'function' && set.has(n) === true
  } catch {
    return false
  }
}

export function taskRung(n, signals) {
  const { ledger = null, files = [], stepStatus } = signals ?? {}
  if (has(ledger?.superseded, n)) return { state: 'superseded', rung: null }
  const names = Array.isArray(files) ? files : []
  let rung = null
  if (stepStatus === 'closed') rung = 'merged'
  else if (has(ledger?.done, n)) rung = 'review clean'
  else if (names.includes(`task-${n}-report.md`)) rung = 'committed'
  else if (names.includes(`task-${n}-brief.md`)) rung = 'briefed'
  return { state: 'live', rung }
}

export function stepRung(step) {
  const { status, tasks } = step ?? {}
  if (status === 'closed') return { state: 'live', rung: 'merged' }
  if (status === 'built') return { state: 'live', rung: 'branch review clean' }
  if (status !== 'planned' && status !== 'in-progress') return { state: 'live', rung: null }
  const live = Number.isInteger(tasks?.live) ? tasks.live : 0
  const clean = tasks?.counts?.['review clean']
  return { state: 'live', rung: live > 0 && clean === live ? 'built' : 'planned' }
}

export function rollUp(children, rungs) {
  const list = Array.isArray(rungs) ? rungs : []
  const counts = Object.fromEntries(list.map((r) => [r, 0]))
  let live = 0
  let notRecorded = 0
  let low = Infinity
  for (const child of Array.isArray(children) ? children : []) {
    const state = child?.state ?? 'live'
    if (state === 'dropped' || state === 'superseded') continue
    live++
    const i = typeof child?.rung === 'string' ? list.indexOf(child.rung) : -1
    if (i < 0) {
      notRecorded++
      continue
    }
    if (i < low) low = i
    for (let k = 0; k <= i; k++) counts[list[k]]++
  }
  const lowest = live > 0 && notRecorded === 0 ? list[low] : null
  return { lowest, live, notRecorded, counts }
}
