// S50 trigger 4: cold-by-other-model cache excess per step, from the subagent transcripts.
// Read only. Numbers, ids and paths are printed; transcript text is never printed or written: a spawn's
// description is read in memory to classify the spawn and dropped (the rule of build.mjs).
// Run from the worktree root: node docs/studies/2026-11-28-model-routing/scripts/s50-cache.mjs [--transcripts <dir>]
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { homedir } from 'node:os'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { ownUsage } from '../../../../.claude/tools/lib/transcript-measures.mjs'
import { classifySpawn } from '../../../../.claude/tools/lib/spawn-label.mjs'
import { parseCsv } from './s50-check.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const TTL = 5 * 60 * 1000
export const TRIGGER4_LIMIT = 0.5
// Steps whose branch was cut after 9e088dd (plan Global Constraints, trigger 4): the three holding the ten decide.
export const DECIDING = ['S40', 'S51', 'S52']
export const SIDE = ['S53', 'S54', 'S55', 'S61', 'S62', 'S63', 'S64', 'S65', 'S75']
// Price table, dollars per million tokens (analyze.mjs P; first-turn writes are priced at the 5m rate as there).
const P = { opus: { in: 4, w5: 5, rd: 0.2 }, sonnet: { in: 2, w5: 2.5, rd: 0.1 }, haiku: { in: 0.1, w5: 0.125, rd: 0.01 } }
const short = (m) => (m || '').replace(/^claude-/, '').replace(/-\d.*$/, '')

// A spawn's first turn in dollars (analyze.mjs ft).
export function firstTurnUsd(s) {
  const p = P[s.model]
  if (!p) return 0
  return ((+s.first_rd || 0) * p.rd + (+s.first_w || 0) * p.w5 + (+s.first_in || 0) * p.in) / 1e6
}

// build.mjs's rule: a neighbour is any other spawn that started earlier and was still active, or ended
// within the 5-minute TTL, before this spawn's start. Returns copies with .group added, in input order.
export function groupSpawns(spawns) {
  return spawns.map((s) => {
    const near = spawns.filter((p) => p !== s && p.first_ms < s.first_ms && p.last_ms >= s.first_ms - TTL)
    const sameModel = near.some((p) => p.model === s.model)
    const group = near.some((p) => p.model === s.model && p.agent === s.agent) ? 'same model+type'
      : sameModel ? 'same model other type'
      : near.some((p) => p.model !== s.model) ? 'other model only'
      : 'none within 5m'
    return { ...s, group }
  })
}

const round6 = (x) => Math.round(x * 1e6) / 1e6

// Per step (spawns carrying .step and .group): spawns found, cold-by-other-model spawns of any agent,
// those counted in the excess (implementer and reviewer on opus or sonnet), the excess in dollars
// (first-turn dollars minus that agent-and-model's "same model, other type" median) and whether it
// is more than 0.5. Spawns with no step are left out of the report.
export function stepExcess(spawns, switchCost) {
  const out = {}
  for (const s of spawns) {
    if (!s.step) continue
    const r = (out[s.step] ??= { found: 0, cold: 0, counted: 0, excess: 0, fired: false })
    r.found++
    if (s.group !== 'other model only') continue
    r.cold++
    if (!['implementer', 'reviewer'].includes(s.agent) || !['opus', 'sonnet'].includes(s.model)) continue
    const med = switchCost[s.agent + ' ' + s.model]?.other_type_usd
    if (!Number.isFinite(med)) throw new Error('no switch-cost median for ' + s.agent + ' ' + s.model)
    r.counted++
    r.excess += firstTurnUsd(s) - med
  }
  for (const r of Object.values(out)) { r.excess = round6(r.excess); r.fired = r.excess > TRIGGER4_LIMIT }
  return out
}

// The transcripts live under the main checkout's project directory, whichever worktree this runs in.
export function transcriptDir(cwd = process.cwd()) {
  const common = execFileSync('git', ['-C', cwd, 'rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' }).trim()
  return join(homedir(), '.claude/projects', dirname(common).replace(/\//g, '-'))
}

// Spawns as build.mjs reads them: usage per message id (last line wins), synthetic and virtual lines
// skipped, first-turn tokens of the earliest message, step from classifySpawn. No description is kept.
export function readSpawns(tr) {
  const spawns = []
  for (const session of readdirSync(tr)) {
    const dir = join(tr, session, 'subagents')
    if (!existsSync(dir) || !statSync(dir).isDirectory()) continue
    for (const f of readdirSync(dir)) {
      if (!f.endsWith('.jsonl')) continue
      let meta = {}
      try { meta = JSON.parse(readFileSync(join(dir, f.replace(/\.jsonl$/, '.meta.json')), 'utf8')) } catch {}
      const turns = new Map()
      let first = null, last = null
      for (const l of readFileSync(join(dir, f), 'utf8').split('\n')) {
        let o
        try { o = JSON.parse(l) } catch { continue }
        const ts = Date.parse(o.timestamp)
        if (!Number.isNaN(ts)) { first = first === null ? ts : Math.min(first, ts); last = last === null ? ts : Math.max(last, ts) }
        if (o.type !== 'assistant' || !o.message?.usage || o.isVirtual || o.message.model === '<synthetic>') continue
        const id = o.message.id || o.uuid
        if (!turns.has(id)) turns.set(id, { u: o.message.usage, model: o.message.model, ts })
        else turns.get(id).u = o.message.usage
      }
      const list = [...turns.values()].sort((a, b) => a.ts - b.ts)
      if (!list.length) continue
      const u0 = ownUsage(list[0].u)
      const c = classifySpawn({ description: String(meta.description || ''), agentType: meta.agentType })
      spawns.push({
        session: session.slice(0, 8), first_ms: first, last_ms: last, agent: meta.agentType || 'other', model: short(list[0].model),
        first_in: u0.input_tokens || 0, first_rd: u0.cache_read_input_tokens || 0, first_w: u0.cache_creation_input_tokens || 0,
        step: c.step, task: c.task, kind: c.kind,
      })
    }
  }
  return spawns.sort((a, b) => a.first_ms - b.first_ms)
}

// The trigger's verdict: fired when a deciding step is over, else cannot test when a deciding step has no spawns.
export function verdict(rows) {
  const dec = rows.filter((r) => r.role === 'deciding')
  if (dec.some((r) => r.fired)) return 'fired'
  if (dec.some((r) => r.found === 0)) return 'cannot test'
  return 'not fired'
}

export function report(spawns, switchCost) {
  const by = stepExcess(groupSpawns(spawns), switchCost)
  const rows = [...DECIDING.map((step) => ({ step, role: 'deciding' })), ...SIDE.map((step) => ({ step, role: 'side' }))]
    .map((r) => ({ ...r, ...(by[r.step] ?? { found: 0, cold: 0, counted: 0, excess: 0, fired: false }) }))
  return { rows, verdict: verdict(rows) }
}

// Does the grouping above reproduce the group of each row of the study's data/spawns.csv (matched on session and start)?
export function parity(grouped, csvRows) {
  const mine = new Map(grouped.map((s) => [s.session + '|' + new Date(s.first_ms).toISOString(), s.group]))
  let matched = 0, differ = 0, missing = 0
  for (const r of csvRows) {
    const g = mine.get(r.session + '|' + r.start)
    if (g === undefined) missing++
    else if (g === r.group) matched++
    else differ++
  }
  return { rows: csvRows.length, matched, differ, missing }
}

function main() {
  const i = process.argv.indexOf('--transcripts')
  const tr = i > 0 ? resolve(process.argv[i + 1]) : transcriptDir()
  const results = JSON.parse(readFileSync(join(HERE, '../data/results.json'), 'utf8'))
  const spawns = readSpawns(tr)
  const { rows, verdict: v } = report(spawns, results.q5_switch_cost)
  const par = parity(groupSpawns(spawns), parseCsv(readFileSync(join(HERE, '../data/spawns.csv'), 'utf8')))
  const s40 = Math.min(...spawns.filter((s) => s.step === 'S40').map((s) => s.first_ms))
  const out = []
  const p = (s) => out.push(s)
  p('transcripts: ' + tr)
  p('spawns read: ' + spawns.length + '; sessions with subagents: ' + new Set(spawns.map((s) => s.session)).size + '; spawns with no step: ' + spawns.filter((s) => !s.step).length)
  p('step | role | spawns found | cold by other model | counted in excess | excess usd | result')
  for (const r of rows) {
    const res = r.found === 0 ? 'cannot test' : r.fired ? 'over 0.5' : 'not over 0.5'
    p([r.step, r.role, r.found, r.cold, r.counted, r.excess.toFixed(4), res].join(' | '))
  }
  const over = rows.filter((r) => r.fired)
  p('excess summed over the listed steps: ' + rows.reduce((a, r) => a + r.excess, 0).toFixed(4))
  p('implementer or reviewer spawns after the first S40 spawn with no step: ' + spawns.filter((s) => !s.step && s.first_ms >= s40 && ['implementer', 'reviewer'].includes(s.agent)).length)
  p('grouping against data/spawns.csv: ' + par.rows + ' rows, matched ' + par.matched + ', differ ' + par.differ + ', missing ' + par.missing)
  p('steps over 0.5: ' + (over.length ? over.map((r) => r.step + ' (' + r.role + ')').join(', ') : 'none'))
  p('verdict: ' + v)
  console.log(out.join('\n'))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
