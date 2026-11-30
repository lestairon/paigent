// S50: select the first 10 sonnet tasks that name 2 or 3 plan paths (S39's routing, branches created
// after 9e088dd) and test the study's reversal triggers 1 to 3 from the ledgers on this branch.
// Read only: ledgers, plans, git reflogs and git ancestry. Prints numbers, ids and paths, never review text.
// Run from the worktree root: node docs/studies/2026-11-28-model-routing/scripts/s50-check.mjs
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { execFileSync, spawnSync } from 'node:child_process'
import { join, resolve, basename } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readAttempts } from '../../../../.claude/tools/lib/ledger-blocks.mjs'

export const CUT = '9e088dd'
export const EXPECTED = ['S40 T1', 'S40 T2', 'S40 T3', 'S40 T4', 'S40 T5', 'S40 T6', 'S40 T7', 'S40 T8', 'S51 T2', 'S52 T2']

// Distinct paths of Task n's **Files:** block: the backticked tokens (containing / or .) of its
// Create, Modify and Test lines, parenthetical notes dropped, ":line" suffixes dropped, "Test: none" no path.
export function planPaths(planText, n) {
  const lines = String(planText).split(/\r?\n/)
  const start = lines.findIndex((l) => new RegExp('^### Task ' + n + ':').test(l))
  if (start < 0) return []
  const paths = new Set()
  let inFiles = false
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i]
    if (line.startsWith('### ')) break
    if (!inFiles) {
      if (line.trim() === '**Files:**') inFiles = true
      continue
    }
    if (line.startsWith('**') || /^- \[[ x]\]/.test(line)) break
    const m = /^\s*-\s*(?:Create|Modify|Test)\s*:\s*(.*)$/i.exec(line)
    if (!m) continue
    let rest = m[1]
    if (/^none\b/i.test(rest.trim())) continue
    let prev
    do { prev = rest; rest = rest.replace(/\([^()]*\)/g, '') } while (rest !== prev)
    for (const t of rest.matchAll(/`([^`]+)`/g)) {
      const p = t[1].trim().replace(/:\d+(?:[-–]\d+)?$/, '')
      if (p.includes('/') || p.includes('.')) paths.add(p)
    }
  }
  return [...paths]
}

// analyze.mjs bin: small <= 2541, mid <= 3608, else large.
export function tercile(chars) {
  const c = Number(chars)
  return c <= 2541 ? 'small' : c <= 3608 ? 'mid' : 'large'
}

const r2 = (x) => Math.round(x * 100) / 100
// Opus implement median plus Opus first-review median of the tercile (study 2.3).
export function benchmark(t) {
  const m = { small: [0.58, 0.32], mid: [0.63, 0.35], large: [0.85, 0.39] }[t]
  if (!m) throw new Error('unknown tercile ' + t)
  return r2(m[0] + m[1])
}

// tasks: [{ id, fixRounds, fixRows: [...], implTries: n }]. Fires at 2 or more tasks with an own fix
// round (fixRounds > 0), whatever the fault label. Side: tasks with any fix row.
export function trigger1(tasks) {
  const own = tasks.filter((t) => Number(t.fixRounds) > 0).map((t) => t.id)
  const side = tasks.filter((t) => (t.fixRows ?? []).length > 0).map((t) => t.id)
  const mismatch = tasks
    .filter((t) => t.implTries !== undefined && (Number(t.fixRounds) > 0) !== (t.implTries >= 2))
    .map((t) => t.id)
  return { fired: own.length >= 2, deciding: own.length, own, side: side.length, sideIds: side, markerMismatch: mismatch }
}

const esc = (s) => s.replace(/[.*+?^$\{}()|[\]\\]/g, '\\$&')
// The paths of a task that a finding's text names: the full path, or its last component, on a name boundary.
export function pathsNamed(text, paths) {
  const out = []
  for (const p of paths) {
    const base = basename(p.replace(/\/+$/, ''))
    for (const cand of new Set([p.replace(/\/+$/, ''), base])) {
      if (new RegExp('(?<![\\w.-])' + esc(cand) + '(?![\\w-])').test(text)) { out.push(p); break }
    }
  }
  return out
}
// Whether the text names the task itself: T<n>, Task <n> or task-<n>- (file names).
export function namesTask(text, n) {
  return new RegExp('(?<![\\w])T' + n + '(?!\\d)|\\bTask ' + n + '(?!\\d)|\\btask-' + n + '-').test(text)
}

// tasks: [{ id, step, task, paths }]; findings: [{ step, severity, text, fault? }]. Fires when an
// important or critical finding names a path of, or names, one of the tasks of its step. Fault labels exempt nothing.
export function trigger2(tasks, findings) {
  const hits = []
  findings.forEach((f, idx) => {
    if (f.severity !== 'important' && f.severity !== 'critical') return
    for (const t of tasks) {
      if (t.step !== f.step) continue
      const byPath = pathsNamed(f.text, t.paths)
      const byName = namesTask(f.text, t.task)
      if (byPath.length > 0 || byName) hits.push({ finding: idx, severity: f.severity, task: t.id, byPath, byName, fault: f.fault ?? null })
    }
  })
  const deciding = new Set(hits.map((h) => h.finding)).size
  return { fired: deciding > 0, deciding, hits, importantPlus: findings.filter((f) => f.severity !== 'minor').length }
}

// tasks: [{ id, usd, briefChars }]. Fires when the summed own dollars exceed the summed benchmarks.
export function trigger3(tasks) {
  const per = tasks.map((t) => {
    const ter = tercile(t.briefChars)
    const bench = benchmark(ter)
    return { id: t.id, briefChars: Number(t.briefChars), tercile: ter, benchmark: bench, usd: Number(t.usd), exceeds: Number(t.usd) > bench }
  })
  const usdSum = Math.round(per.reduce((a, p) => a + p.usd, 0) * 1e4) / 1e4
  const benchSum = r2(per.reduce((a, p) => a + p.benchmark, 0))
  return { fired: usdSum > benchSum, sumUsd: usdSum, sumBenchmark: benchSum, exceedCount: per.filter((p) => p.exceeds).length, per }
}

// Findings of a branch review: bullets that open with a severity (- important: ...), and bullets under a
// bare severity line ("minor:" alone). Tally lines ("important: none", "important: <pointer>") are skipped.
export function reviewFindings(text, step) {
  const out = []
  let fault = null
  let section = null
  for (const line of String(text).split(/\r?\n/)) {
    const f = /^fault:\s*(input|context|unit|—|-)/.exec(line)
    if (f) fault = f[1] === '—' || f[1] === '-' ? null : f[1]
    const head = /^(critical|important|minor):\s*(.*)$/.exec(line)
    if (head) { section = head[2].trim() === '' ? head[1] : null; continue }
    const inline = /^\s*[-*]\s+(critical|important|minor)\s*:\s*(.*)$/.exec(line)
    if (inline) { out.push({ step, severity: inline[1], text: inline[2] }); continue }
    if (section && /^\s*[-*]\s+\S/.test(line)) { out.push({ step, severity: section, text: line.replace(/^\s*[-*]\s+/, '') }); continue }
    if (line.startsWith('#') || (section && line.trim() === '')) section = line.trim() === '' ? section : null
  }
  return out.map((o) => ({ ...o, fault }))
}

export function parseCsv(txt) {
  const rows = []
  let row = [], cell = '', q = false
  const s = String(txt)
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (q) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++ } else if (c === '"') q = false
      else cell += c
    } else if (c === '"') q = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = '' }
    else if (c !== '\r') cell += c
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row) }
  const head = rows.shift() ?? []
  return rows.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((k, j) => [k, r[j] ?? ''])))
}

// ---- the CLI ----
const git = (root, ...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim()
const isAncestor = (root, a, b) => spawnSync('git', ['-C', root, 'merge-base', '--is-ancestor', a, b]).status === 0

function loadSteps(root) {
  const sdd = join(root, '.superpowers/sdd')
  const common = resolve(root, git(root, 'rev-parse', '--git-common-dir'))
  const reflogDir = join(common, 'logs/refs/heads/step')
  const branches = existsSync(reflogDir) ? readdirSync(reflogDir) : []
  const steps = []
  for (const dir of readdirSync(sdd).sort()) {
    const csv = join(sdd, dir, 'measures.csv')
    if (!existsSync(csv)) continue
    const rows = parseCsv(readFileSync(csv, 'utf8'))
    const step = rows[0]?.step
    if (!step) continue
    const cands = branches.filter((b) => b.startsWith(step + '-'))
    if (cands.length !== 1) { steps.push({ dir, step, skipped: 'branches found ' + cands.length }); continue }
    const first = readFileSync(join(reflogDir, cands[0]), 'utf8').split('\n')[0]
    const m = /^\S+ (\S+) .*? (\d+) [+-]\d{4}\t/.exec(first)
    if (!m) { steps.push({ dir, step, skipped: 'reflog line unreadable' }); continue }
    const planRel = readFileSync(join(sdd, dir, 'plan-path'), 'utf8').trim()
    const tif = rows[0].text_in_force
    steps.push({
      dir, step, branch: 'step/' + cands[0], created: Number(m[2]), base: m[1],
      afterCut: isAncestor(root, CUT, m[1]), textInForce: tif, tifAfterCut: tif ? isAncestor(root, CUT, tif) : null,
      planRel, planText: readFileSync(join(root, planRel), 'utf8'), planRevisions: git(root, 'log', '--format=%h', '--', planRel).split('\n').filter(Boolean).length,
      rows,
    })
  }
  return steps
}

function main() {
  const root = process.cwd()
  const all = loadSteps(root)
  const out = []
  const p = (s = '') => out.push(s)
  p('## steps with a measures.csv (branch creation from the first reflog line)')
  p('step | branch | created | first commit | after ' + CUT + ' | text_in_force | tif after ' + CUT + ' | plan revisions')
  for (const s of all) {
    p(s.skipped ? s.step + ' | skipped: ' + s.skipped : [s.step, s.branch, s.created, s.base.slice(0, 7), s.afterCut, s.textInForce, s.tifAfterCut, s.planRevisions].join(' | '))
  }
  const cand = []
  const outside = []
  for (const s of all.filter((x) => x.afterCut)) {
    for (const r of s.rows.filter((x) => x.row === 'task' && x.impl_model === 'sonnet')) {
      const paths = planPaths(s.planText, Number(r.task))
      const rec = { id: s.step + ' T' + r.task, step: s.step, task: Number(r.task), s, r, paths, created: s.created }
      if (paths.length === 2 || paths.length === 3) cand.push(rec)
      else outside.push(rec)
    }
  }
  cand.sort((a, b) => a.created - b.created || a.task - b.task)
  const ten = cand.slice(0, 10)
  const rest = cand.slice(10)
  p('')
  p('## population: sonnet tasks naming 2 or 3 distinct plan paths, in branch-creation then task order')
  p('# | task | plan paths | files (commits) | task_kind | usd | fix_rounds | attempts_fix | branch_important')
  const attemptsFix = (rec) => readAttempts(readFileSync(join(root, '.superpowers/sdd', rec.s.dir, 'progress.md'), 'utf8')).rows.filter((x) => x.task === rec.task && x.kind === 'fix')
  cand.forEach((c, i) => p([i + 1 + (i >= 10 ? ' (past the cut)' : ''), c.id, c.paths.length, c.r.files, c.r.task_kind, c.r.usd, c.r.fix_rounds, attemptsFix(c).length, c.r.branch_important || '-'].join(' | ')))
  p('sonnet tasks outside the rule: ' + outside.map((o) => o.id + ' (' + o.paths.length + ' paths)').join(', '))
  p('')
  p('## the ten and their plan paths')
  for (const t of ten) p(t.id + ': ' + t.paths.join('; '))
  const got = ten.map((t) => t.id)
  const diffA = EXPECTED.filter((x) => !got.includes(x)), diffB = got.filter((x) => !EXPECTED.includes(x))
  if (diffA.length || diffB.length || got.length !== 10) {
    console.log(out.join('\n'))
    console.log('POPULATION DIFFERS from the plan: missing ' + diffA.join(',') + ' extra ' + diffB.join(','))
    process.exit(1)
  }
  p('population equals the plan ten: yes')

  // trigger 1
  const t1tasks = ten.map((t) => {
    const dir = join(root, '.superpowers/sdd', t.s.dir)
    const markers = existsSync(join(dir, '.markers')) ? readdirSync(join(dir, '.markers')) : []
    const tries = markers.map((m) => new RegExp('^impl-T' + t.task + '-(\\d+)\\.done$').exec(m)).filter(Boolean).map((m) => Number(m[1]))
    const revTries = markers.map((m) => new RegExp('^rev-T' + t.task + '-(\\d+)\\.done$').exec(m)).filter(Boolean).map((m) => Number(m[1]))
    return { id: t.id, fixRounds: Number(t.r.fix_rounds), fixRows: attemptsFix(t), implTries: Math.max(0, ...tries), revTries: Math.max(0, ...revTries), t }
  })
  const v1 = trigger1(t1tasks)
  p('')
  p('## trigger 1')
  for (const t of t1tasks) {
    p(t.id + ': fix_rounds ' + t.fixRounds + ', impl markers max try ' + t.implTries + ', review markers max try ' + t.revTries + ', fix rows ' + t.fixRows.length +
      t.fixRows.map((f) => ' [try ' + f.try + ' fault ' + (f.fault ?? '-') + ' ' + ((/\((task-\d+-review\.md|branch-review\.md)\)/.exec(f.why) ?? [])[1] ?? 'no review path') + ']').join(''))
  }
  p('own fix rounds (deciding): ' + v1.deciding + ' of 10 ' + JSON.stringify(v1.own) + '; marker cross-check mismatches: ' + JSON.stringify(v1.markerMismatch))
  p('side count (tasks with any fix row): ' + v1.side + ' ' + JSON.stringify(v1.sideIds))
  p('verdict: ' + (v1.fired ? 'fired' : 'not fired'))

  // trigger 2
  const stepsOfTen = [...new Set(ten.map((t) => t.s.step))]
  const findings = []
  for (const st of stepsOfTen) {
    const s = all.find((x) => x.step === st)
    const f = join(root, '.superpowers/sdd', s.dir, 'branch-review.md')
    if (existsSync(f)) findings.push(...reviewFindings(readFileSync(f, 'utf8'), st))
  }
  const v2 = trigger2(ten.map((t) => ({ id: t.id, step: t.step, task: t.task, paths: t.paths })), findings)
  p('')
  p('## trigger 2')
  findings.forEach((f, i) => p('finding ' + i + ': ' + f.step + ' branch-review.md ' + f.severity + ', fault ' + (f.fault ?? '-')))
  for (const h of v2.hits) p('hit: finding ' + h.finding + ' (' + h.severity + ', fault ' + (h.fault ?? '-') + ') names ' + h.task + ' by path ' + JSON.stringify(h.byPath) + ', by task name ' + h.byName)
  p('important+ findings: ' + v2.importantPlus + '; naming one of the ten (deciding): ' + v2.deciding)
  p('side count (branch_important in measures.csv, per task of the ten): ' + ten.map((t) => t.id + '=' + (t.r.branch_important || '-')).join(', '))
  p('verdict: ' + (v2.fired ? 'fired' : 'not fired'))

  // trigger 3
  const v3 = trigger3(ten.map((t) => ({ id: t.id, usd: t.r.usd, briefChars: readFileSync(join(root, '.superpowers/sdd', t.s.dir, 'task-' + t.task + '-brief.md'), 'utf8').length })))
  p('')
  p('## trigger 3')
  p('task | brief chars | tercile | benchmark | own usd | exceeds')
  for (const x of v3.per) p([x.id, x.briefChars, x.tercile, x.benchmark.toFixed(2), x.usd.toFixed(4), x.exceeds].join(' | '))
  p('summed own usd ' + v3.sumUsd.toFixed(4) + ' against summed benchmarks ' + v3.sumBenchmark.toFixed(2) + ' (benchmarks minus own dollars ' + (v3.sumBenchmark - v3.sumUsd).toFixed(2) + '); tasks over their own benchmark (side) ' + v3.exceedCount + ' of 10')
  p('verdict: ' + (v3.fired ? 'fired' : 'not fired'))
  console.log(out.join('\n'))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
