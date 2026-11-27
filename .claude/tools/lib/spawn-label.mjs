// A spawn's step, task and kind from its label (spec section 2, R3). Pure, never throws.
//
// Fixed label form (/step labels every spawn so; the whole string after trim, case-sensitive):
//   S<id> T<n> implement|review|saboteur|fix|re-review [<round>]   a task's pass
//   S<id> plan|branch review|branch fix|branch re-review [<round>]  a step-level part
//   S<id> lanes measure, S<id> catch-up <n> [review]               lane spawns, kind 'other'
// A label in that form is read by parseLabel alone (labelled: true). Any other label falls back to
// the study's classifier (docs/studies/2026-11-27-pipeline-measures/scripts/build-tasks.mjs), with
// its kinds mapped onto KINDS: planner -> plan, fix-review -> re-review, branch-fix-review ->
// branch-re-review, trial, repair and other -> other (labelled: false).

export const KINDS = ['implement', 'review', 'fix', 're-review', 'saboteur', 'plan', 'branch-review', 'branch-fix', 'branch-re-review', 'other']
export const STEP_KINDS = ['plan', 'branch-review', 'branch-fix', 'branch-re-review']

const TASK_FORM = /^S(\d+) T(\d+) (implement|review|saboteur|fix|re-review)(?: (\d+))?$/
const STEP_FORM = /^S(\d+) (plan|branch review|branch fix|branch re-review)(?: (\d+))?$/
const LANE_MEASURE = /^S(\d+) lanes measure$/
const LANE_CATCHUP = /^S(\d+) catch-up (\d+)(?: review)?$/

const num = (s) => (s === undefined ? null : Number(s))

export function parseLabel(description) {
  try {
    if (typeof description !== 'string') return null
    const s = description.trim()
    let m = TASK_FORM.exec(s)
    if (m) return { step: 'S' + m[1], task: Number(m[2]), kind: m[3], round: num(m[4]) }
    m = STEP_FORM.exec(s)
    if (m) return { step: 'S' + m[1], task: null, kind: m[2].replace(' ', '-'), round: num(m[3]) }
    m = LANE_MEASURE.exec(s) || LANE_CATCHUP.exec(s)
    if (m) return { step: 'S' + m[1], task: null, kind: 'other', round: null }
    return null
  } catch {
    return null
  }
}

const STUDY_KIND = {
  planner: 'plan',
  'fix-review': 're-review',
  'branch-fix-review': 'branch-re-review',
  trial: 'other',
  repair: 'other',
  other: 'other',
}

// The study's classifier, as in build-tasks.mjs (desc is the label, type the agent type).
function studyKind(desc, type) {
  const tm = desc.match(/\bT(\d+)\b/) || desc.match(/\bTask (\d+)/i) || desc.match(/\btask[- ](\d+)/i)
  let kind
  if (type === 'planner' || /^plan\b|planner/i.test(desc)) kind = 'planner'
  else if (/answerer|judge|re-run questions|re-run \(/i.test(desc)) kind = 'trial'
  else if (/fix wave|fix-\d|final fix|branch fix/i.test(desc)) kind = /review/i.test(desc) ? 'branch-fix-review' : 'branch-fix'
  else if (/branch|Tbranch/i.test(desc) && !tm) kind = /^fix|fix\b/i.test(desc) && type === 'implementer' ? 'branch-fix' : (/re-review/i.test(desc) ? 'branch-fix-review' : 'branch-review')
  else if (type === 'saboteur' || /saboteur/i.test(desc)) kind = 'saboteur'
  else if (/re-?review/i.test(desc)) kind = 'fix-review'
  else if (/repair/i.test(desc)) kind = 'repair'
  else if (/\bfix\b|round \d|try [2-9]|narrow/i.test(desc) && type !== 'reviewer') kind = 'fix'
  else if (type === 'reviewer' || /review/i.test(desc)) kind = /try [2-9]/i.test(desc) ? 'fix-review' : 'review'
  else if (type === 'implementer' || /implement/i.test(desc)) kind = 'implement'
  else kind = 'other'
  return { task: tm ? Number(tm[1]) : null, kind: STUDY_KIND[kind] || kind }
}

export function classifySpawn(spawn) {
  try {
    const description = typeof spawn?.description === 'string' ? spawn.description : ''
    const agentType = typeof spawn?.agentType === 'string' && spawn.agentType ? spawn.agentType : 'other'
    const p = parseLabel(description)
    if (p) return { step: p.step, task: p.task, kind: p.kind, labelled: true }
    const sm = description.match(/\bS(\d+)\b/)
    const { task, kind } = studyKind(description, agentType)
    return { step: sm ? 'S' + sm[1] : '', task, kind, labelled: false }
  } catch {
    return { step: '', task: null, kind: 'other', labelled: false }
  }
}
