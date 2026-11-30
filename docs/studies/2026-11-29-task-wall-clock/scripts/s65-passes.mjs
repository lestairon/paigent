#!/usr/bin/env node
// S65 discovery: review passes against implementer reports, the trees each review saw, and implementer
// checks against the committed tree. Read only: it reads ledger files, runs read-only git commands and
// reads subagent transcripts. It prints one JSON object of counts and ids, never transcript text.
//
//   node s65-passes.mjs <sdd-root> [--git <repo>] [--review-times <subagents-dir>...] [--exclude <ledger-dir>,...] [--detail]
//   node s65-passes.mjs --transcripts <subagents-dir>... [--repo <repo>] [--only S53,S54,S55,S75] [--since <iso>] [--until <iso>]
//
// Steps 1 and 2 are the first form (Step 2 needs --git). Step 3 is the second form.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

const args = process.argv.slice(2)
const opt = (name) => { const i = args.indexOf(name); return i < 0 ? null : args[i + 1] }

// ---------------------------------------------------------------- shared
const rd = (p) => { try { return readFileSync(p, 'utf8') } catch { return null } }
const lines = (t) => (t === null ? [] : t.split(/\r?\n/))

// Step 1 reads the "full check: EXIT=" line of each review pass: anchored at the start of the line, as the
// ledger rebuild reads it (review-passes.mjs EXIT_LINE), and also after a list dash or "Plan ".
const PASS_LINE = /^\s*(?:[-*]\s+)?(?:Plan )?full check: EXIT=(\d+|not run)\b/
const REVEXIT = /full check: EXIT=(\d+|not run)/g // revexit.mjs's pattern, every match anywhere

const HEAD = /^#{1,6}\s/
const COUNT_RES = [
  /(\d[\d,]*)\s+(?:tests?\s+)?pass(?:ed|ing)?\b/i,
  /\bpass(?:ed)?\s*[:=]?\s*(\d[\d,]*)\b/i,
]
const FULL_AT = /\bfull\b|\*\.test\.mjs|--workspace/i
const COUNT_HINT = /EXIT=|full check|full suite/i
// The largest test-pass count on the given lines (for the reviewer: the lines of its pass that hold an EXIT or
// name the full check; for the implementer: the lines of its claim). The largest, because a claim line may
// also report a focused run or the module check's own count, and the workspace's count is the biggest.
function countOf(ls, needHint = true) {
  let best = null
  for (const l0 of ls) {
    if (needHint && !COUNT_HINT.test(l0)) continue
    const at = l0.search(FULL_AT)
    const l = at > 0 ? l0.slice(at) : l0 // a claim line often also reports a focused run before the full one
    for (const re of COUNT_RES) { const m = l.match(re); if (m) { const n = Number(m[1].replace(/,/g, '')); if (best === null || n > best) best = n; break } }
  }
  return best
}

// ---------------------------------------------------------------- Step 1
const FIX_HEAD = /^#{1,3}\s.*\b(?:fix round|fix wave)\b/i
const REPORT_EXIT = /EXIT=(\d+)/
// A report line that makes a full-check claim: it holds EXIT=<n> and names the full check, the full node
// suite glob or a workspace-wide cargo run.
const FULL_WORDS = /full[ -]?(?:check|suite)|\*\.test\.mjs|--workspace|nextest run|cargo test\b/i

// The implementer's claim in one section of a report: the last full-check EXIT in the section. A line
// that names the full check and holds EXIT=<n> counts; so does the first EXIT=<n> within ten lines under
// a heading that names the full check.
// A claim in the report's own "## Summary" block (did, found, differs, open, safe) is a retelling, and may be a
// negation ("has not shown EXIT=0"); it is used only when the body of the section holds no claim.
function claimOf(sec) {
  const vals = []
  const sums = []
  let inSummary = false
  for (let i = 0; i < sec.length; i++) {
    const l = sec[i]
    if (HEAD.test(l)) inSummary = /^##\s+Summary\s*$/.test(l)
    const out = inSummary ? sums : vals
    const all = [...l.matchAll(/EXIT=(\d+)/g)]
    const m = all.length ? all[all.length - 1] : null // the last EXIT on a line: "EXIT=0 on <a> but EXIT=1 on the amended <b>"
    if (m && FULL_WORDS.test(l) && !HEAD.test(l)) { out.push({ exit: Number(m[1]), at: i, how: 'line', text: [l] }); continue }
    if (HEAD.test(l) && /full[ -]?(?:check|suite)/i.test(l)) {
      let last = null
      const win = []
      for (let j = i + 1; j < Math.min(sec.length, i + 11) && !HEAD.test(sec[j]); j++) {
        const m2 = sec[j].match(REPORT_EXIT)
        if (m2) { last = { exit: Number(m2[1]), at: j, how: 'heading' }; win.push(sec[j]) }
      }
      if (last) out.push({ ...last, text: win })
    }
  }
  if (vals.length === 0) vals.push(...sums)
  if (vals.length === 0) return null
  const last = vals[vals.length - 1]
  last.text = vals.flatMap((v) => v.text) // every claim line of the section, for the count
  return { ...last, ambiguous: new Set(vals.map((v) => v.exit)).size > 1, n: vals.length }
}

function reportSections(text) {
  const ls = lines(text)
  const cuts = []
  ls.forEach((l, i) => { if (FIX_HEAD.test(l)) cuts.push(i) })
  const secs = []
  let from = 0
  for (const c of cuts) { secs.push({ from, lines: ls.slice(from, c) }); from = c }
  secs.push({ from, lines: ls.slice(from) })
  return secs // secs[0] is the first report; secs[j] (j >= 1) is the j-th fix section
}

function planKind(root, dir) {
  const pp = rd(join(root, dir, 'plan-path'))
  let planPath = pp ? pp.trim() : null
  if (!planPath) {
    const pg = rd(join(root, dir, 'progress.md'))
    const m = pg && pg.match(/docs\/superpowers\/plans\/[\w.-]+\.md/)
    if (m) planPath = m[0]
  }
  if (!planPath) return { kind: 'unknown', plan: null }
  const repo = join(root, '..', '..')
  const t = rd(join(repo, planPath))
  if (t === null) return { kind: 'unknown', plan: planPath }
  const i = t.indexOf('## Global Constraints')
  const j = t.indexOf('## Review Focus')
  const gc = i >= 0 ? t.slice(i, j > i ? j : undefined) : t
  return { kind: /cargo (test|nextest|clippy|fmt)/.test(gc) ? 'rust' : 'node', plan: planPath }
}

const TASK_REVIEW = /^task-([0-9a-z]+)-review\.md$/
const MAXFLAKE = /maintenance\.lock/i

function readLedgers(root) {
  const steps = []
  const skip = (opt('--exclude') || '').split(',').filter(Boolean)
  for (const d of readdirSync(root).sort()) {
    if (skip.includes(d)) continue
    const p = join(root, d)
    let fl
    try { if (!statSync(p).isDirectory()) continue; fl = readdirSync(p) } catch { continue }
    const revFiles = fl.filter((f) => /review\.md$/.test(f))
    if (revFiles.length === 0) continue
    steps.push({ dir: d, files: fl, revFiles })
  }
  return steps
}

// The first line of the pass whose pass line is at curIdx: after the previous pass's own "## Summary" block when
// there is one before curIdx, else the line after the previous pass line; 0 for the first pass.
function passStart(ls, prevIdx, curIdx) {
  if (prevIdx === null) return 0
  let s = -1
  for (let x = prevIdx + 1; x < curIdx; x++) if (ls[x].trimEnd() === '## Summary') { s = x; break }
  if (s < 0) return prevIdx + 1
  let e = s + 1
  while (e < curIdx && !ls[e].startsWith('#')) e++
  return e
}

function step1(root) {
  const steps = readLedgers(root)
  const T = { revexitLines: 0, revexitNonZero: 0, revexitFiles: 0, anchoredAllFiles: 0, anchoredTaskBranch: 0 }
  const notPass = [] // revexit matches that are not a pass line, by file:line
  const otherFiles = {} // pass lines in review files that are not task-N-review or branch-review
  const passes = []
  for (const st of steps) {
    const { kind, plan } = planKind(root, st.dir)
    st.kind = kind
    for (const f of st.revFiles) {
      const text = rd(join(root, st.dir, f))
      const ls = lines(text)
      let hasRevexit = false
      ls.forEach((l, i) => {
        for (const m of l.matchAll(REVEXIT)) { T.revexitLines++; hasRevexit = true; if (m[1] !== '0') T.revexitNonZero++ }
        const anchored = PASS_LINE.test(l)
        const mentions = [...l.matchAll(REVEXIT)].length
        if (mentions > 0 && !anchored) notPass.push(st.dir + '/' + f + ':' + (i + 1))
        if (mentions > 1) T.multiMatchLines = (T.multiMatchLines || 0) + (mentions - 1)
      })
      if (hasRevexit) T.revexitFiles++
      const isTask = TASK_REVIEW.test(f)
      const isBranch = f === 'branch-review.md'
      const pl = []
      ls.forEach((l, i) => { const m = l.match(PASS_LINE); if (m) pl.push({ i, raw: m[1] }) })
      if (pl.length) T.anchoredAllFiles += pl.length
      if (!isTask && !isBranch) { if (pl.length) otherFiles[st.dir + '/' + f] = pl.length; continue }
      T.anchoredTaskBranch += pl.length
      const rkey = isBranch ? null : f.match(TASK_REVIEW)[1]
      const repText = isBranch ? null : rd(join(root, st.dir, 'task-' + rkey + '-report.md'))
      const secs = repText === null ? [] : reportSections(repText)
      // branch fix reports: branch-fix-<w>-report.md or fix-<w>-report.md
      pl.forEach((p, k) => {
        // reviewer chunk of pass k+1
        const start = passStart(ls, k > 0 ? pl[k - 1].i : null, p.i)
        const chunk = ls.slice(start, p.i + 1)
        const revExit = p.raw === 'not run' ? null : Number(p.raw)
        const rec = {
          step: st.dir, file: f, line: p.i + 1, k: k + 1, kind: st.kind, task: rkey,
          revExit, revRaw: p.raw, revCount: countOf(chunk),
          fixWave: k > 0 && chunk.some((l) => HEAD.test(l) && /fix wave/i.test(l)), // a re-review of a branch fix wave
        }
        let sec = null
        let why = null
        if (isTask) {
          if (repText === null) why = 'no report file'
          else if (k === 0) sec = secs[0]
          else if (secs[k]) sec = secs[k]
          else why = 'no fix section for this pass'
        } else if (k === 0) why = 'first branch review has no implementer'
        else {
          const w = k
          const cand = ['branch-fix-' + w + '-report.md', 'fix-' + w + '-report.md'].find((n) => existsSync(join(root, st.dir, n)))
          if (cand) { const t2 = rd(join(root, st.dir, cand)); sec = { from: 0, lines: lines(t2), file: cand } } else why = 'no fix-wave report file'
        }
        if (sec) {
          const c = claimOf(sec.lines)
          if (c) { rec.implExit = c.exit; rec.implLine = sec.from + c.at + 1; rec.implFile = sec.file || 'task-' + rkey + '-report.md'; rec.implAmbiguous = c.ambiguous; rec.implCount = countOf(c.text, false) } else why = 'report section has no full-check EXIT'
        }
        if (why) rec.unpaired = why
        const ctxt = chunk.join('\n')
        rec.flakeHint = MAXFLAKE.test(ctxt) ? 'maintenance.lock' : (/flak|re-?ran|re-?run|second run|passed on re/i.test(ctxt) ? 'rerun-words' : '')
        rec.revLineText = p.raw === '0' ? '' : ls[p.i].slice(0, 140)
        passes.push(rec)
      })
    }
  }
  const out = { sources: { root, reviewFiles: steps.reduce((a, s) => a + s.revFiles.length, 0), stepsWithReviewFiles: steps.length } }
  out.totals = { ...T, notPassMentions: notPass.length, otherFilePassLines: Object.values(otherFiles).reduce((a, b) => a + b, 0) }
  out.totals.reconcile = {
    revexit: T.revexitLines,
    anchoredPassLinesAllReviewFiles: T.anchoredAllFiles,
    anchoredPassLinesTaskAndBranchFiles: T.anchoredTaskBranch,
    midLineMentionsNotPassLines: notPass.length,
    extraMatchesOnALineBeyondTheFirst: T.multiMatchLines || 0,
  }
  out.otherFiles = otherFiles
  out.notPassMentions = notPass
  const reviewerNonZero = passes.filter((p) => p.revExit !== null && p.revExit !== 0)
  out.reviewerNonZeroPasses = reviewerNonZero.map((p) => p.step + '/' + p.file + ':' + p.line + ' EXIT=' + p.revExit)
  const sum = (set) => {
    const pairs = set.filter((p) => p.implExit !== undefined && p.revExit !== null)
    const agree = pairs.filter((p) => p.implExit === p.revExit)
    const i0r1 = pairs.filter((p) => p.implExit === 0 && p.revExit !== 0)
    const r0i1 = pairs.filter((p) => p.implExit !== 0 && p.revExit === 0)
    const both = pairs.filter((p) => p.implExit !== 0 && p.revExit !== 0)
    const sameExitBothCounts = agree.filter((p) => p.implCount !== null && p.revCount !== null)
    return {
      passes: set.length, reviewerNotRun: set.filter((p) => p.revExit === null).length,
      unpairedNoImplementerSide: set.filter((p) => p.unpaired).length,
      pairs: pairs.length, agree: agree.length,
      implementer0_reviewerNonZero: i0r1.length, implementerNonZero_reviewer0: r0i1.length, bothNonZero: both.length,
      sameExitCountsStatedBothSides: sameExitBothCounts.length,
      sameExitCountsDiffer: sameExitBothCounts.filter((p) => p.implCount !== p.revCount).length,
      implementerClaimAmbiguous: pairs.filter((p) => p.implAmbiguous).length,
    }
  }
  out.ordinals = {
    taskFirstReviews: passes.filter((p) => p.task && p.k === 1).length,
    taskLaterPasses: passes.filter((p) => p.task && p.k > 1).length,
    taskLaterScopedReReviews: passes.filter((p) => p.task && p.k > 1 && !p.fixWave).length,
    taskLaterFixWaveReReviews: passes.filter((p) => p.task && p.k > 1 && p.fixWave).length,
    branchFirstReviews: passes.filter((p) => !p.task && p.k === 1).length,
    branchLaterPasses: passes.filter((p) => !p.task && p.k > 1).length,
  }
  const stepsWithPasses = new Map()
  for (const p of passes) stepsWithPasses.set(p.step, p.kind)
  out.stepsWithPassLinesByKind = [...stepsWithPasses.values()].reduce((a, k) => { a[k] = (a[k] || 0) + 1; return a }, {})
  out.all = sum(passes)
  out.rust = sum(passes.filter((p) => p.kind === 'rust'))
  out.node = sum(passes.filter((p) => p.kind === 'node'))
  out.unknownKind = passes.filter((p) => p.kind === 'unknown').length
  out.unpairedReasons = {}
  for (const p of passes) if (p.unpaired) out.unpairedReasons[p.unpaired] = (out.unpairedReasons[p.unpaired] || 0) + 1
  out.disagreements = passes.filter((p) => p.implExit !== undefined && p.revExit !== null && p.implExit !== p.revExit)
    .map((p) => ({ at: p.step + '/' + p.file + ':' + p.line, k: p.k, kind: p.kind, impl: p.implExit, implAt: p.implFile + ':' + p.implLine, rev: p.revExit, flakeHint: p.flakeHint, revLine: p.revLineText }))
  out.reviewerNonZeroDetail = passes.filter((p) => p.revExit !== null && p.revExit !== 0)
    .map((p) => ({ at: p.step + '/' + p.file + ':' + p.line, k: p.k, kind: p.kind, rev: p.revExit, impl: p.implExit ?? null, implAt: p.implFile ? p.implFile + ':' + p.implLine : null, flakeHint: p.flakeHint }))
  out.countDiffs = passes.filter((p) => p.implExit !== undefined && p.revExit === p.implExit && p.implCount !== null && p.revCount !== null && p.implCount !== p.revCount)
    .map((p) => ({ at: p.step + '/' + p.file + ':' + p.line, kind: p.kind, impl: p.implCount, rev: p.revCount, diff: p.revCount - p.implCount }))
  out.implementerClaimAmbiguousAt = passes.filter((p) => p.implAmbiguous).map((p) => p.step + '/' + p.file + ':' + p.line + ' vs ' + p.implFile + ':' + p.implLine)
  out.flakeMentions = {
    reviewPassesNamingMaintenanceLock: passes.filter((p) => p.flakeHint === 'maintenance.lock').length,
    reviewPassesNamingAFlakeOrRerun: passes.filter((p) => p.flakeHint === 'rerun-words').length,
    inStepsKind: { rust: passes.filter((p) => p.flakeHint && p.kind === 'rust').length, node: passes.filter((p) => p.flakeHint && p.kind === 'node').length },
  }
  return out
}

// ---------------------------------------------------------------- Step 2
function git(repo, ...a) {
  return execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).trimEnd()
}
const gitTry = (repo, ...a) => { try { return git(repo, ...a) } catch { return null } }
const GROUPS = [
  ['.superpowers/sdd/', (p) => p.startsWith('.superpowers/sdd/')],
  ['.claude/backlog/', (p) => p.startsWith('.claude/backlog/')],
  ['docs/superpowers/plans/', (p) => p.startsWith('docs/superpowers/plans/')],
  ['crates/ module/ Cargo.*', (p) => p.startsWith('crates/') || p.startsWith('module/') || /^Cargo\./.test(p)],
  ['.claude/ other', (p) => p.startsWith('.claude/')],
]
const groupOf = (p) => (GROUPS.find(([, f]) => f(p)) || ['other'])[0]
const groupPaths = (paths) => { const g = {}; for (const p of paths) { const k = groupOf(p); g[k] = (g[k] || 0) + 1 } return g }
const changed = (repo, c) => {
  const par = gitTry(repo, 'rev-parse', c + '^')
  if (par === null) return gitTry(repo, 'diff-tree', '--no-commit-id', '--name-only', '-r', '--root', c)?.split('\n').filter(Boolean) ?? []
  return git(repo, 'diff', '--name-only', par, c).split('\n').filter(Boolean)
}
const NONWORK = (p) => p.startsWith('.superpowers/sdd/') || p.startsWith('.claude/backlog/') || p.startsWith('docs/superpowers/plans/')

const PROG = /^Task (\d+[a-z]?): complete \((?:commits )?([0-9a-f]{7,40})\.\.([0-9a-f]{7,40})/
const RANGE = /^range:\s*([0-9a-f]{7,40})\.\.([0-9a-f]{7,40})/
const RANGE_ANY = /([0-9a-f]{7,40})\.\.([0-9a-f]{7,40})/

// Reviewer spawns in the given subagents directories, indexed by step slug and review file: each spawn's first
// and last record time. The k-th spawn that wrote a review file (by start time) is that file's pass k.
function reviewerSpawns(dirs) {
  const idx = new Map()
  for (const d of dirs) {
    for (const f of readdirSync(d)) {
      if (!f.endsWith('.jsonl')) continue
      let meta = {}
      try { meta = JSON.parse(readFileSync(join(d, f.replace('.jsonl', '.meta.json')), 'utf8')) } catch { /* none */ }
      if (meta.agentType !== 'reviewer') continue
      const s = readSpawn(join(d, f))
      const text = readFileSync(join(d, f), 'utf8')
      const wt = text.match(/\.worktrees\/S\d+-([a-z0-9-]+)/)
      if (!wt) continue
      const stamps = text.split('\n').filter(Boolean).map((l) => { try { return Date.parse(JSON.parse(l).timestamp) } catch { return NaN } }).filter((x) => !Number.isNaN(x))
      const files = new Set()
      for (const u of s.uses.values()) {
        if ((u.name === 'Write' || u.name === 'Edit') && u.input.file_path) {
          const m = String(u.input.file_path).match(/\.superpowers\/sdd\/[^/]+\/(task-[0-9a-z]+-review\.md|branch-review\.md)$/)
          if (m) files.add(m[1])
        }
      }
      for (const file of files) {
        const key = wt[1] + '|' + file
        if (!idx.has(key)) idx.set(key, [])
        idx.get(key).push({ id: f.replace(/^agent-/, '').slice(0, 8), start: Math.min(...stamps), end: Math.max(...stamps) })
      }
    }
  }
  for (const v of idx.values()) v.sort((a, b) => a.start - b.start)
  return idx
}

function step2(root, repo, rtDirs) {
  const spawnIdx = rtDirs.length ? reviewerSpawns(rtDirs) : new Map()
  const resolve = (r) => gitTry(repo, 'rev-parse', '--verify', '--quiet', r + '^{commit}')
  const merges = git(repo, 'log', '--merges', '--first-parent', 'main', '--format=%H %P').split('\n').filter(Boolean)
    .map((l) => { const [m, p1, p2] = l.split(' '); return { m, p1, p2 } })
  const dirOf = new Map()
  for (const mg of merges) {
    const dirs = new Set(git(repo, 'diff', '--name-only', mg.p1, mg.m, '--', '.superpowers/sdd/').split('\n').filter(Boolean).map((p) => p.split('/')[2]))
    for (const d of dirs) if (!dirOf.has(d) || true) dirOf.set(d, mg)
  }
  const result = { merged: 0, noMerge: [], noRanges: [], steps: [] }
  for (const st of readLedgers(root)) {
    const mg = dirOf.get(st.dir)
    if (!mg) { result.noMerge.push(st.dir); continue }
    result.merged++
    const stepKind = planKind(root, st.dir).kind
    const prog = lines(rd(join(root, st.dir, 'progress.md')))
    const progRanges = {}
    for (const l of prog) { const m = l.match(PROG); if (m) progRanges[m[1]] = { base: m[2], tip: m[3] } }
    // passes of task and branch reviews
    const passRows = []
    for (const f of st.revFiles) {
      const isTask = TASK_REVIEW.test(f)
      if (!isTask && f !== 'branch-review.md') continue
      const text = rd(join(root, st.dir, f))
      const ls = lines(text)
      const pl = []
      ls.forEach((l, i) => { if (PASS_LINE.test(l)) pl.push(i) })
      const rkey = isTask ? f.match(TASK_REVIEW)[1] : null
      pl.forEach((i, k) => {
        const isWave = k > 0 && ls.slice(passStart(ls, pl[k - 1], i), i + 1).some((l) => HEAD.test(l) && /fix wave/i.test(l))
        let range = null; let src = null
        for (let x = i; x < Math.min(ls.length, i + 6); x++) { const m = ls[x].match(RANGE); if (m) { range = { base: m[1], tip: m[2] }; src = 'range line'; break } }
        if (!range && k === 0 && isTask && progRanges[rkey]) { range = progRanges[rkey]; src = 'progress line' }
        if (!range && k > 0) {
          // a re-review heading or its first lines may carry the range
          const lo = k > 0 ? pl[k - 1] : 0
          for (let x = lo + 1; x <= i; x++) { if (HEAD.test(ls[x]) && /re-?review|fix wave|fix round/i.test(ls[x])) { const m = ls[x].match(RANGE_ANY); if (m) { range = { base: m[1], tip: m[2] }; src = 'heading'; break } } }
        }
        passRows.push({ file: f, k: k + 1, isTask, rkey, line: i + 1, range, src, heading: k > 0, isWave })
      })
    }
    if (!passRows.some((r) => r.range)) { result.noRanges.push(st.dir); continue }
    const branchCommits = git(repo, 'rev-list', '--reverse', '--first-parent', mg.p1 + '..' + mg.p2).split('\n').filter(Boolean)
    const pos = new Map(branchCommits.map((x, i) => [x, i]))
    // every commit in some task's range (progress lines and review range lines), the "task commits"
    const inTask = new Set()
    const finalTip = {}
    for (const [key, r] of Object.entries(progRanges)) { const t = resolve(r.tip); if (t) finalTip[key] = t }
    const rngs = [...Object.values(progRanges), ...passRows.filter((r) => r.range && r.isTask && r.src !== 'heading').map((r) => r.range)]
    for (const r of rngs) { const bs = resolve(r.base); const t = resolve(r.tip); if (bs && t) for (const x of git(repo, 'rev-list', bs + '..' + t).split('\n').filter(Boolean)) inTask.add(x) }
    const lastTaskTip = (() => {
      let best = null
      for (const t of Object.values(finalTip)) if (!best || gitTry(repo, 'merge-base', '--is-ancestor', best, t) !== null) best = t
      return best
    })()
    const ctime = (x) => Date.parse(git(repo, 'log', '-1', '--format=%cI', x))
    const ledgerCommits = git(repo, 'log', '--first-parent', '--reverse', '--format=%H', mg.p1 + '..' + mg.p2, '--', '.superpowers/sdd/' + st.dir).split('\n').filter(Boolean)
    const stepOut = { dir: st.dir, ledgerCommits: ledgerCommits.length, reviewFilesFirstSeenIn: [...new Set(st.revFiles.map((f) => git(repo, 'log', '--first-parent', '--reverse', '--format=%h', '-1', mg.p1 + '..' + mg.p2, '--', '.superpowers/sdd/' + st.dir + '/' + f)))].length, merge: mg.m.slice(0, 7), branchCommits: branchCommits.length, taskCommits: branchCommits.filter((x) => inTask.has(x)).length, passes: [] }
    const prevTip = {}
    for (const pr of passRows) {
      const rec = { file: pr.file, k: pr.k, src: pr.src, hasRange: !!pr.range, isFixWave: pr.isWave, stepKind }
      if (!pr.range) { stepOut.passes.push(rec); continue }
      const tip = resolve(pr.range.tip)
      if (!tip) { rec.unresolved = true; stepOut.passes.push(rec); continue }
      const ti = pos.get(tip)
      rec.tipOnFirstParentChain = ti !== undefined
      // the commit that first recorded this pass: the oldest version of the file with >= k pass lines. The
      // review was done before it, so commits from it on cannot be in what the reviewer saw.
      const path = '.superpowers/sdd/' + st.dir + '/' + pr.file
      let recorded = null
      for (const x of git(repo, 'log', '--reverse', '--format=%H', mg.p1 + '..' + mg.p2, '--', path).split('\n').filter(Boolean)) {
        const t = gitTry(repo, 'show', x + ':' + path)
        if (t !== null && lines(t).filter((l) => PASS_LINE.test(l)).length >= pr.k) { recorded = x; break }
      }
      const rpos = recorded && pos.has(recorded) ? pos.get(recorded) : branchCommits.length
      rec.recordedAfterTipByCommits = recorded && ti !== undefined ? rpos - ti : null
      rec.recordedInTheCloseOut = recorded ? git(repo, 'diff', '--name-only', recorded + '^', recorded, '--', '.superpowers/sdd/').split('\n').filter(Boolean).length >= 8 : null
      if (ti !== undefined) {
        // the non-task commits after the tip, up to the next task commit: the most a reviewer starting at the tip could add
        const gap = []
        let j = ti + 1
        // A non-task commit that changes work paths (not the ledger, plans or backlog) is a fix-wave commit made
        // after the branch review, so it ends the gap: no review before it could have seen it or what follows.
        let cut = null
        while (j < branchCommits.length && j < rpos && !inTask.has(branchCommits[j])) {
          if (changed(repo, branchCommits[j]).some((p) => !NONWORK(p))) { cut = branchCommits[j]; break }
          gap.push(branchCommits[j]); j++
        }
        rec.gapCutByWorkCommit = cut ? cut.slice(0, 7) : null
        const next = !cut && j < branchCommits.length && inTask.has(branchCommits[j]) ? branchCommits[j] : null
        const gp = new Set()
        for (const x of gap) for (const p of changed(repo, x)) gp.add(p)
        rec.gapCommits = gap.length
        rec.gapMerges = gap.filter((x) => gitTry(repo, 'rev-parse', x + '^2') !== null).length
        rec.gapPathGroups = groupPaths([...gp])
        rec.gapScopePaths = [...gp].filter((p) => groupOf(p) === 'crates/ module/ Cargo.*').length
        rec.gapList = gap.map((x) => ({ sha: x.slice(0, 7), subject: git(repo, 'log', '-1', '--format=%s', x).slice(0, 70), groups: groupPaths(changed(repo, x)) }))
        // task commits after the tip, with their commit time (a read-ahead implementer commits before this review ends)
        rec.laterTaskCommits = branchCommits.slice(ti + 1, rpos).filter((x) => inTask.has(x)).map((x) => ({ sha: x.slice(0, 7), t: ctime(x), scope: changed(repo, x).filter((p) => groupOf(p) === 'crates/ module/ Cargo.*').length, workPaths: changed(repo, x).filter((p) => !NONWORK(p)).length }))
        rec.nextTaskCommit = next ? next.slice(0, 7) : null
        // timing, when the reviewer's transcript is among the --review-times directories
        const slugKey = [...spawnIdx.keys()].find((k) => st.dir.endsWith('-' + k.split('|')[0]) && k.endsWith('|' + pr.file))
        const sp = slugKey ? spawnIdx.get(slugKey)[pr.k - 1] : null
        if (sp) {
          const sum = (xs) => ({ commits: xs.length, scopeCommits: xs.filter((x) => x.scope > 0).length, workCommits: xs.filter((x) => x.workPaths > 0).length, ids: xs.map((x) => x.sha) })
          rec.reviewerSpawn = sp.id
          rec.laterTaskCommitsAtSpawnStart = sum(rec.laterTaskCommits.filter((x) => x.t <= sp.start))
          rec.laterTaskCommitsDuringSpawn = sum(rec.laterTaskCommits.filter((x) => x.t > sp.start && x.t <= sp.end))
        }
      }
      // re-review: what the fix added after the previous pass's tip
      const pk = pr.file
      if (pr.k > 1 && prevTip[pk] && ti !== undefined) {
        const pti = pos.get(prevTip[pk])
        rec.commitsSincePreviousTip = pti === undefined ? null : ti - pti
        rec.tipIsAfterPreviousTip = pti !== undefined && ti > pti
      }
      rec.tipEqualsPreviousTip = pr.k > 1 && prevTip[pk] ? tip === prevTip[pk] : null
      if (pr.isTask && progRanges[pr.rkey]) {
        const pb = resolve(progRanges[pr.rkey].base); const pt = resolve(progRanges[pr.rkey].tip)
        rec.tipInOwnTaskRange = pb && pt ? git(repo, 'rev-list', pb + '..' + pt).split('\n').includes(tip) : null
      }
      prevTip[pk] = tip
      if (pr.isTask && finalTip[pr.rkey]) rec.tipIsTaskFinalTip = tip === finalTip[pr.rkey]
      if ((pr.file === 'branch-review.md' || pr.k > 1) && lastTaskTip) { // the tip against the last task's tip
        const d = git(repo, 'diff', '--name-only', lastTaskTip, tip).split('\n').filter(Boolean)
        rec.tipVsLastTaskTip = d.length === 0 ? 'same tree' : groupPaths(d)
        rec.tipEqualsLastTaskTip = tip === lastTaskTip
      }
      stepOut.passes.push(rec)
    }
    result.steps.push(stepOut)
  }
  // totals
  const all = result.steps.flatMap((s) => s.passes.map((p) => ({ ...p, step: s.dir })))
  const withGap = all.filter((p) => p.gapCommits !== undefined)
  const kind = (p) => (p.file === 'branch-review.md' ? (p.k === 1 ? 'branchFirst' : 'branchFixWave') : p.k === 1 ? 'taskFirst' : 'taskReReview')
  const tot = (set) => {
    const g = {}
    for (const p of set) for (const k of Object.keys(p.gapPathGroups)) g[k] = (g[k] || 0) + 1
    return {
      passes: set.length,
      withGapCommits: set.filter((p) => p.gapCommits > 0).length,
      gapCommits: set.reduce((a, p) => a + p.gapCommits, 0),
      gapMergeCommits: set.reduce((a, p) => a + p.gapMerges, 0),
      passesWhoseGapTouchesEachGroup: g,
      passesWhoseGapTouchesScope: set.filter((p) => p.gapScopePaths > 0).length,
    }
  }
  result.totals = {
    stepsMergedWithRanges: result.steps.length,
    passesRead: all.length, passesWithoutRange: all.filter((p) => !p.hasRange).length,
    passesWithoutRangeByKind: all.filter((p) => !p.hasRange).reduce((a, p) => { const k = kind(p); a[k] = (a[k] || 0) + 1; return a }, {}),
    gapsCutByANonTaskWorkCommit: all.filter((p) => p.gapCutByWorkCommit).length,
    passesTipNotOnFirstParentChain: all.filter((p) => p.hasRange && p.tipOnFirstParentChain === false).length,
    passesUnresolved: all.filter((p) => p.unresolved).length,
    byKind: Object.fromEntries(['taskFirst', 'taskReReview', 'branchFirst', 'branchFixWave'].map((k) => [k, tot(withGap.filter((p) => kind(p) === k))])),
    timed: (() => {
      const t = all.filter((p) => p.reviewerSpawn)
      const byKind = {}
      for (const p of t) {
        const k = kind(p)
        const o = (byKind[k] ||= { passes: 0, laterTaskCommitAtStart: 0, laterScopeCommitAtStart: 0, laterWorkCommitAtStart: 0, laterScopeCommitDuring: 0, laterWorkCommitDuring: 0, ids: { scopeAtStart: [], scopeDuring: [] } })
        o.passes++
        if (p.laterTaskCommitsAtSpawnStart.commits) o.laterTaskCommitAtStart++
        if (p.laterTaskCommitsAtSpawnStart.scopeCommits) { o.laterScopeCommitAtStart++; o.ids.scopeAtStart.push(p.step.slice(0, 10) + p.file.replace('-review.md', '') + '#' + p.k + ':' + p.reviewerSpawn) }
        if (p.laterTaskCommitsAtSpawnStart.workCommits) o.laterWorkCommitAtStart++
        if (p.laterTaskCommitsDuringSpawn.scopeCommits) { o.laterScopeCommitDuring++; o.ids.scopeDuring.push(p.step.slice(0, 10) + p.file.replace('-review.md', '') + '#' + p.k + ':' + p.reviewerSpawn) }
        if (p.laterTaskCommitsDuringSpawn.workCommits) o.laterWorkCommitDuring++
      }
      return { passesWithReviewerTranscript: t.length, passesWithRangeNoTranscript: all.filter((p) => p.hasRange && !p.reviewerSpawn).length, byKind }
    })(),
    gapPassesByStepKind: (() => {
      const o = {}
      for (const p of withGap.filter((q) => q.gapCommits > 0)) { const k = p.stepKind + '/' + kind(p); o[k] = (o[k] || 0) + 1 }
      return o
    })(),
    taskReReviewSplit: (() => {
      const o = {}
      for (const w of ['scopedReReview', 'fixWaveReReview']) {
        const set = all.filter((p) => kind(p) === 'taskReReview' && (w === 'fixWaveReReview') === !!p.isFixWave)
        const rl = set.filter((p) => p.src === 'range line')
        o[w] = {
          passes: set.length, withRange: set.filter((p) => p.hasRange).length,
          rangeFromRangeLine: rl.length, rangeFromHeadingOnly: set.filter((p) => p.src === 'heading').length,
          noRange: set.filter((p) => !p.hasRange).length,
          // range-line passes only: the tip is later than the previous pass's tip and lies in the task's own range
          tipAfterPreviousTipAndInOwnTaskRange: rl.filter((p) => p.tipIsAfterPreviousTip && p.tipInOwnTaskRange).length,
          tipEqualsPreviousTip: rl.filter((p) => p.tipEqualsPreviousTip).length,
          tipOutsideOwnTaskRange: rl.filter((p) => p.tipInOwnTaskRange === false).length,
          tipDiffersFromLastTaskTipInScopePaths: rl.filter((p) => p.tipVsLastTaskTip && p.tipVsLastTaskTip !== 'same tree' && p.tipVsLastTaskTip['crates/ module/ Cargo.*']).length,
          rows: rl.map((p) => ({ at: p.step.slice(0, 10) + p.file.replace('-review.md', '') + '#' + p.k, vsLastTaskTip: p.tipVsLastTaskTip ?? null })),
        }
      }
      return o
    })(),
    reReviewsWithRange: all.filter((p) => kind(p) === 'taskReReview' && p.hasRange).length,
    reReviewsByRangeSource: all.filter((p) => kind(p) === 'taskReReview' && p.hasRange).reduce((a, p) => { a[p.src] = (a[p.src] || 0) + 1; return a }, {}),
    // for a re-review: its range tip is later on the branch than the previous pass's tip (the fix commit is in between)
    reReviewTipAfterPreviousTip: all.filter((p) => kind(p) === 'taskReReview' && p.tipIsAfterPreviousTip).length,
    reReviewTipEqualsTaskFinalTip: all.filter((p) => kind(p) === 'taskReReview' && p.tipIsTaskFinalTip).length,
    reReviewRows: all.filter((p) => kind(p) === 'taskReReview' && p.hasRange).map((p) => ({ at: p.step.slice(0, 10) + p.file.replace('-review.md', '') + '#' + p.k, src: p.src, commitsSincePreviousTip: p.commitsSincePreviousTip ?? null, tipAfterPrev: p.tipIsAfterPreviousTip ?? null, tipIsTaskFinalTip: p.tipIsTaskFinalTip ?? null, tipEqualsPreviousTip: p.tipEqualsPreviousTip ?? null, tipInOwnTaskRange: p.tipInOwnTaskRange ?? null })),
    lastPassOfTaskTipEqualsFinalTip: undefined,
    branchFirstTipEqualsLastTaskTip: all.filter((p) => kind(p) === 'branchFirst' && p.tipEqualsLastTaskTip === true).length,
    branchFirstPasses: all.filter((p) => kind(p) === 'branchFirst' && p.hasRange).length,
    branchFirstTipVsLastTaskTipDiffers: all.filter((p) => kind(p) === 'branchFirst' && p.tipVsLastTaskTip && p.tipVsLastTaskTip !== 'same tree').map((p) => ({ at: p.step, d: p.tipVsLastTaskTip })),
    branchFixWaveRows: all.filter((p) => kind(p) === 'branchFixWave' && p.hasRange).map((p) => ({ at: p.step.slice(0, 10) + p.file.replace('-review.md', '') + '#' + p.k, vsLastTaskTip: p.tipVsLastTaskTip })),
    branchFixWavePasses: all.filter((p) => kind(p) === 'branchFixWave').length,
  }
  delete result.totals.lastPassOfTaskTipEqualsFinalTip
  result.ledgerCommitsPerStep = result.steps.reduce((a, s) => { a[s.ledgerCommits] = (a[s.ledgerCommits] || 0) + 1; return a }, {})
  result.stepsWhoseReviewFilesAllFirstAppearInOneCommit = result.steps.filter((s) => s.reviewFilesFirstSeenIn === 1).length
  result.fixRoundsAndReReviews = {
    taskPassesAfterFirstInRangedSteps: all.filter((p) => p.k > 1 && p.file !== 'branch-review.md').length,
    branchPassesAfterFirstInRangedSteps: all.filter((p) => p.k > 1 && p.file === 'branch-review.md').length,
  }
  result.distinctGapCommits = (() => {
    const m = new Map()
    for (const p of withGap) for (const x of p.gapList) { const e = m.get(x.sha) || { ...x, step: p.step, passes: 0 }; e.passes++; m.set(x.sha, e) }
    return [...m.values()]
  })()
  if (args.includes('--detail')) result.perPass = all
  return result
}

// ---------------------------------------------------------------- Step 3
const FULL_CARGO = /cargo (?:test|nextest run)\b[^&|;\n]*--workspace/
const FULL_NODE = /\.claude\/tools\/tests\/\*\.test\.mjs/
const isFullCheck = (cmd) => FULL_CARGO.test(cmd) || FULL_NODE.test(cmd)
const inScope = (p) => p.startsWith('crates/') || p.startsWith('module/') || /^Cargo\./.test(p)

function spawnsIn(dir) {
  const out = []
  for (const f of readdirSync(dir)) {
    if (!f.endsWith('.jsonl')) continue
    let meta = {}
    try { meta = JSON.parse(readFileSync(join(dir, f.replace('.jsonl', '.meta.json')), 'utf8')) } catch { /* no meta */ }
    if (meta.agentType !== 'implementer') continue
    out.push({ file: join(dir, f), id: f.replace(/^agent-/, '').slice(0, 8) })
  }
  return out
}

function readSpawn(file) {
  const ev = readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean)
  const uses = new Map() // tool_use id -> {name, input, idx}
  const results = new Map() // tool_use id -> {idx, ts}
  let tag = null
  let t0 = null
  ev.forEach((e, idx) => {
    if (t0 === null && e.timestamp) t0 = e.timestamp
    if (tag === null && idx < 5) { const m = JSON.stringify(e).match(/\.worktrees\/(S\d+)-/); if (m) tag = m[1] }
    const c = e.message && e.message.content
    if (!Array.isArray(c)) return
    if (e.type === 'assistant') for (const b of c) if (b.type === 'tool_use' && !uses.has(b.id)) uses.set(b.id, { name: b.name, input: b.input || {}, idx })
    if (e.type === 'user') for (const b of c) if (b.type === 'tool_result' && !results.has(b.tool_use_id)) {
      const text = typeof b.content === 'string' ? b.content : JSON.stringify(b.content)
      results.set(b.tool_use_id, { idx, ts: e.timestamp, text })
    }
  })
  let tEnd = t0
  for (const e of ev) if (e.timestamp && e.timestamp > tEnd) tEnd = e.timestamp
  return { tag, t0, tEnd, uses, results }
}

// The commits of the step branch tagged <tag> (the merge whose subject names step/<tag>-...), in a time window.
// A nested git commit's output is not kept in the transcript, so the spawn's commit is found by its time.
const branchCache = new Map()
function branchCommitsOf(repo, tag) {
  if (branchCache.has(tag)) return branchCache.get(tag)
  let out = null
  const ms = git(repo, 'log', '--merges', '--first-parent', 'main', '--format=%H %P %s').split('\n').filter(Boolean)
  const m = ms.find((l) => new RegExp('step/' + tag + '-').test(l))
  if (m) {
    const [, p1, p2] = m.split(' ')
    out = git(repo, 'log', '--first-parent', '--format=%H %cI', p1 + '..' + p2).split('\n').filter(Boolean).map((l) => { const [h, t] = l.split(' '); return { h, t: Date.parse(t) } })
  }
  branchCache.set(tag, out)
  return out
}

function step3(dirs, repo) {
  const only = opt('--only') ? opt('--only').split(',') : null
  const since = opt('--since'); const until = opt('--until')
  const per = {}
  for (const d of dirs) {
    for (const sp of spawnsIn(d)) {
      const s = readSpawn(sp.file)
      if (only && !only.includes(s.tag)) continue
      if (since && s.t0 < since) continue
      if (until && s.t0 > until) continue
      const key = s.tag || 'unknown'
      const o = (per[key] ||= { implementerSpawns: 0, noFullCheck: [], noCommit: [], unresolvedCommit: [], checked: 0, staleScope: [], staleMinusLedger: [], staleAnyPath: [], notStale: [], scopeEditAfterLastCommit: [] })
      o.implementerSpawns++
      // the spawn's full checks (last by event order) and its edits/writes, all by result order
      const bash = [], edits = [], commits = []
      for (const [id, u] of s.uses) {
        const r = s.results.get(id)
        const at = r ? r.idx : u.idx
        if (u.name === 'Bash') {
          const cmd = String(u.input.command || '')
          if (isFullCheck(cmd)) bash.push({ at })
          if (/\bgit\b[^&|;\n]*\bcommit\b/.test(cmd)) commits.push(at)
        } else if ((u.name === 'Edit' || u.name === 'Write') && u.input.file_path) edits.push({ at, path: String(u.input.file_path).replace(/^.*\.worktrees\/S\d+-[^/]+\//, '') })
      }
      if (bash.length === 0) { o.noFullCheck.push(sp.id); continue }
      if (commits.length === 0) { o.noCommit.push(sp.id); continue } // never ran git commit
      const committed = new Set()
      const bc = branchCommitsOf(repo, s.tag)
      const lo = Date.parse(s.t0) - 1000
      const hi = Date.parse(s.tEnd) + 1000
      for (const c of bc || []) {
        if (c.t < lo || c.t > hi) continue
        for (const p of git(repo, 'diff-tree', '--no-commit-id', '--name-only', '-r', '--root', c.h).split('\n').filter(Boolean)) committed.add(p)
      }
      if (committed.size === 0) { o.unresolvedCommit.push(sp.id); continue }
      o.checked++
      const lastEnd = Math.max(...bash.map((b) => b.at))
      const lastCommit = Math.max(...commits)
      // an edit after the last git commit is not in the commit (unless amended, which is a later git commit)
      const after = edits.filter((e) => e.at > lastEnd && e.at < lastCommit && committed.has(e.path))
      if (edits.some((e) => e.at > lastCommit && inScope(e.path))) o.scopeEditAfterLastCommit.push(sp.id)
      const hit = (pred) => after.some((e) => pred(e.path))
      const sc = hit(inScope); const ml = hit((p) => !p.startsWith('.superpowers/sdd/')); const any = hit(() => true)
      if (sc) o.staleScope.push(sp.id)
      if (ml) o.staleMinusLedger.push(sp.id)
      if (any) o.staleAnyPath.push(sp.id)
      if (!any) o.notStale.push(sp.id)
    }
  }
  const total = { checked: 0, staleScope: 0, staleMinusLedger: 0, staleAnyPath: 0 }
  for (const o of Object.values(per)) { total.checked += o.checked; total.staleScope += o.staleScope.length; total.staleMinusLedger += o.staleMinusLedger.length; total.staleAnyPath += o.staleAnyPath.length }
  return { sources: { dirs, repo, only: opt('--only') || null, since, until }, total, perStep: per }
}

// ---------------------------------------------------------------- main
if (args.includes('--transcripts')) {
  const i = args.indexOf('--transcripts')
  const dirs = []
  for (let j = i + 1; j < args.length && !args[j].startsWith('--'); j++) dirs.push(args[j])
  console.log(JSON.stringify(step3(dirs, opt('--repo') || process.cwd())))
} else {
  const root = args[0]
  if (!root || root.startsWith('--')) { console.error('usage: s65-passes.mjs <sdd-root> [--git <repo>] | --transcripts <dir>...'); process.exit(2) }
  const out = { step1: step1(root) }
  const repo = opt('--git')
  const rt = []
  const ri = args.indexOf('--review-times')
  if (ri >= 0) for (let j = ri + 1; j < args.length && !args[j].startsWith('--'); j++) rt.push(args[j])
  if (repo) out.step2 = step2(root, repo, rt)
  console.log(JSON.stringify(out))
}
