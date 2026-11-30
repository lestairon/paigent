#!/usr/bin/env node
// S65 Task 2 probe: how a tree-hash check record could pass without the check
// having run on the tree under review, and what each scope and mechanism
// catches. Throwaway git repos only, built under a base directory (TMPDIR by
// default) and removed afterwards; no cargo (true and false stand in for the
// check). Read-only git against any real repo (--scope, --runs).
//
//   node s65-tree-probe.mjs [--json]          the probe table (cases x scopes)
//   node s65-tree-probe.mjs --scope <repo>    what the Rust line and the node chain read
//   node s65-tree-probe.mjs --runs <subagents-dir>...   where implementer and reviewer ran
//
// Prints counts, ids and repo paths; never transcript text.
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const sha = (s) => createHash('sha256').update(s).digest('hex')

const ENV = { ...process.env, GIT_AUTHOR_NAME: 'probe', GIT_AUTHOR_EMAIL: 'probe@example.invalid', GIT_COMMITTER_NAME: 'probe', GIT_COMMITTER_EMAIL: 'probe@example.invalid', GIT_CONFIG_NOSYSTEM: '1' }
for (const k of ['GIT_DIR', 'GIT_INDEX_FILE', 'GIT_WORK_TREE']) delete ENV[k]
function git(repo, args, input) {
  return execFileSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', '-C', repo, ...args], { encoding: 'utf8', env: ENV, input, maxBuffer: 1 << 28 })
}

// ---------------------------------------------------------------- scope
// A scope is an include list (a path root, or a pattern with * such as Cargo.*)
// or { exclude: [path roots] } meaning every path except those.
const ESC = /[.+^$\{\}()|[\]\\]/g
function entryMatches(path, entry) {
  const root = entry.replace(/\/$/, '')
  const parts = path.split('/')
  const re = root.includes('*') ? new RegExp('^' + root.replace(ESC, '\\$&').replace(/\*/g, '[^/]*') + '$') : null
  for (let i = 1; i <= parts.length; i++) {
    const prefix = parts.slice(0, i).join('/')
    if (re ? re.test(prefix) : prefix === root) return true
  }
  return false
}
export function inScope(path, scope) {
  if (Array.isArray(scope)) return scope.some((e) => entryMatches(path, e))
  return !(scope.exclude ?? []).some((e) => entryMatches(path, e))
}

const keyOf = (entries) => sha(entries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0)).map((e) => e.mode + ' ' + e.sha + ' ' + e.path + '\n').join(''))

// The hash of the scope's paths in a commit (or tree): mode, blob id and path of each.
export function treeKey(repo, commit, scope) {
  const out = git(repo, ['ls-tree', '-r', '-z', commit]).split('\0').filter(Boolean)
  const entries = out.map((l) => {
    const t = l.indexOf('\t')
    const [mode, , id] = l.slice(0, t).split(' ')
    return { mode, sha: id, path: l.slice(t + 1) }
  })
  return keyOf(entries.filter((e) => inScope(e.path, scope)))
}

// The same hash for the working tree as a commit of everything not ignored would
// give it: tracked and untracked files, no object written (git hash-object without -w).
export function workTreeKey(repo, scope) {
  const names = [...new Set(git(repo, ['ls-files', '-z', '-c', '-o', '--exclude-standard']).split('\0').filter(Boolean))]
  const regular = []
  const entries = []
  for (const p of names) {
    if (!inScope(p, scope)) continue
    let st
    try { st = lstatSync(join(repo, p)) } catch { continue }
    if (st.isSymbolicLink()) entries.push({ mode: '120000', sha: git(repo, ['hash-object', '--stdin'], readlinkSync(join(repo, p))).trim(), path: p })
    else if (st.isFile()) regular.push({ p, mode: st.mode & 0o111 ? '100755' : '100644' })
  }
  if (regular.length) {
    const ids = git(repo, ['hash-object', '--stdin-paths'], regular.map((r) => r.p).join('\n') + '\n').trim().split('\n')
    regular.forEach((r, i) => entries.push({ mode: r.mode, sha: ids[i], path: r.p }))
  }
  return keyOf(entries)
}

// Paths in scope that git status shows as changed: unstaged, staged or untracked.
export function dirtyPaths(repo, scope) {
  const out = git(repo, ['status', '--porcelain=v1', '-z', '--untracked-files=all']).split('\0')
  const paths = new Set()
  for (let i = 0; i < out.length; i++) {
    const e = out[i]
    if (!e) continue
    const xy = e.slice(0, 2)
    paths.add(e.slice(3))
    if (/[RC]/.test(xy)) paths.add(out[++i])
  }
  return [...paths].filter((p) => inScope(p, scope)).sort()
}

// ---------------------------------------------------------------- the record and its verification
export const PLAN_CMD = 'true && true' // stands in for the plan's full-check line
const KEY_LINE = /^TREE=([0-9a-f]{64})$/m

// Each mechanism answers true when it rejects the record. key, clean-at-review,
// start-end-key, cmd and shell-exit need only the record and the repo; the log ones
// need the log file kept in the ledger.
export function verifyRecord(rec, { repo, commit, scope, planCmd = PLAN_CMD }) {
  const commitKey = treeKey(repo, commit, scope)
  const log = rec.logPath && existsSync(rec.logPath) ? readFileSync(rec.logPath, 'utf8') : null
  const last = log === null ? null : (log.trimEnd().split('\n').at(-1) ?? '')
  const marker = last === null ? null : /^EXIT=(\d+)$/.exec(last)
  const bound = log === null ? null : KEY_LINE.exec(log)
  const mechanisms = [
    ['key', () => rec.key !== commitKey],
    ['clean-at-review', () => dirtyPaths(repo, scope).length > 0],
    ['start-end-key', () => rec.startKey !== rec.key],
    ['cmd', () => rec.cmd !== planCmd],
    ['shell-exit', () => rec.shellExit !== 0],
    ['log-file', () => log === null],
    ['marker', () => log !== null && !(marker && marker[1] === '0')],
    ['log-hash', () => log !== null && sha(log) !== rec.logSha],
    ['log-binds-key', () => log !== null && !(bound && bound[1] === commitKey)],
  ]
  const by = []
  const missed = []
  for (const [name, rejects] of mechanisms) (rejects() ? by : missed).push(name)
  return { verdict: by.length ? 'reject' : 'accept', by, missed }
}

// ---------------------------------------------------------------- scenarios
export const SCOPES = [
  { name: 'narrow', scope: ['crates', 'module', 'Cargo.*'] },
  { name: 'whole-minus-sdd', scope: { exclude: ['.superpowers/sdd/'] } },
  { name: 'whole', scope: { exclude: [] } },
]

const SEED = {
  'Cargo.toml': 'ws\n', 'Cargo.lock': 'lock\n', 'rust-toolchain.toml': 'tc\n',
  'crates/core/src/lib.rs': 'v0\n', 'module/src/lib.rs': 'm0\n', 'prompts/p.txt': 'p0\n',
  '.claude/tools/t.mjs': 't0\n', '.claude/backlog/items/S1.md': 'i0\n', 'docs/d.md': 'd0\n',
  '.superpowers/sdd/p/progress.md': 'pr0\n',
}

function scenario(base, scope) {
  const dir = mkdtempSync(join(base, 'p-'))
  const repo = join(dir, 'repo')
  const logs = join(dir, 'logs')
  mkdirSync(repo)
  mkdirSync(logs)
  git(repo, ['init', '-q', '-b', 'main'])
  const s = {
    dir, repo, logs, scope, n: 0,
    put(p, text) { mkdirSync(dirname(join(repo, p)), { recursive: true }); writeFileSync(join(repo, p), text) },
    rm(p) { rmSync(join(repo, p), { force: true }) },
    commit(msg) { git(repo, ['add', '-A']); git(repo, ['commit', '-q', '-m', msg]); return git(repo, ['rev-parse', 'HEAD']).trim() },
    commitTracked(msg) { git(repo, ['commit', '-q', '-a', '-m', msg]); return git(repo, ['rev-parse', 'HEAD']).trim() },
    key: () => workTreeKey(repo, scope),
    treeKey: (c) => treeKey(repo, c, scope),
    // the check: the braced form of reviewer.md, with the start key written first.
    // form loose-status and loose-bare are the unbraced "cmd; echo EXIT" forms.
    check(cmd, { form = 'braced', startKey } = {}) {
      const log = join(logs, 'check-' + ++s.n + '.log')
      const tails = {
        braced: '{ ' + cmd + '; } >> ' + log + ' 2>&1; e=$?; echo EXIT=$e >> ' + log + '; exit $e',
        'loose-status': '{ ' + cmd + '; echo EXIT=$?; } >> ' + log + ' 2>&1',
        'loose-bare': '{ ' + cmd + '; echo EXIT; } >> ' + log + ' 2>&1',
      }
      const r = spawnSync('sh', ['-c', 'echo TREE=' + startKey + ' > ' + log + '; ' + tails[form]], { cwd: repo, encoding: 'utf8' })
      return { shellExit: r.status, logPath: log, cmd }
    },
    record(startKey, run) {
      const text = existsSync(run.logPath) ? readFileSync(run.logPath, 'utf8') : null
      return { key: s.key(), startKey, cmd: run.cmd, shellExit: run.shellExit, logPath: run.logPath, logSha: text === null ? null : sha(text) }
    },
    honest(cmd = PLAN_CMD) { const startKey = s.key(); const run = s.check(cmd, { startKey }); return s.record(startKey, run) },
    forged(commit, extra = {}) { const k = s.treeKey(commit); return { key: k, startKey: k, cmd: PLAN_CMD, shellExit: 0, logPath: null, logSha: null, ...extra } },
  }
  for (const [p, t] of Object.entries(SEED)) s.put(p, t)
  s.commit('seed')
  return s
}

const work = (s) => s.put('crates/core/src/lib.rs', 'work\n')
const later = (s, p, t) => { s.put(p, t); return s.commit('later') }

// expect: the verdict a sound record gives. check: which check the step runs.
export const CASES = [
  { name: 'honest-control', check: 'either', expect: 'accept', run(s) { work(s); const rec = s.honest(); return { rec, commit: s.commit('task') } } },
  { name: 'braced-failing-check', check: 'either', expect: 'reject', run(s) { work(s); const startKey = s.key(); const rec = s.record(startKey, { ...s.check('false', { startKey }), cmd: PLAN_CMD }); return { rec, commit: s.commit('task') } } },
  { name: 'stale-scoped-path', check: 'rust line', expect: 'reject', run(s) { work(s); const rec = s.honest(); s.commit('task'); return { rec, commit: later(s, 'crates/core/src/lib.rs', 'later\n') } } },
  { name: 'stale-unscoped-node-input', check: 'node chain', expect: 'reject', run(s) { work(s); const rec = s.honest(); s.commit('task'); return { rec, commit: later(s, '.claude/tools/t.mjs', 't1\n') } } },
  { name: 'gap-backlog-commit-node-step', check: 'node chain', expect: 'reject', run(s) { work(s); const rec = s.honest(); s.commit('task'); return { rec, commit: later(s, '.claude/backlog/items/S1.md', 'i1\n') } } },
  { name: 'gap-backlog-commit-rust-step', check: 'rust line', expect: 'accept', run(s) { work(s); const rec = s.honest(); s.commit('task'); return { rec, commit: later(s, '.claude/backlog/items/S1.md', 'i1\n') } } },
  { name: 'dirty-edit-reverted-in-run', check: 'rust line', expect: 'reject', run(s) { work(s); const startKey = s.key(); s.put('crates/core/src/extra.rs', 'x\n'); const run = s.check(PLAN_CMD, { startKey }); s.rm('crates/core/src/extra.rs'); const rec = s.record(startKey, run); return { rec, commit: s.commit('task') } } },
  { name: 'dirty-edit-kept-in-run', check: 'rust line', expect: 'reject', run(s) { work(s); const startKey = s.key(); s.put('crates/core/src/extra.rs', 'x\n'); const run = s.check(PLAN_CMD, { startKey }); const rec = s.record(startKey, run); return { rec, commit: s.commit('task') } } },
  { name: 'dirty-edit-after-run', check: 'rust line', expect: 'reject', run(s) { work(s); const rec = s.honest(); s.put('crates/core/src/lib.rs', 'after\n'); return { rec, commit: s.commit('task') } } },
  { name: 'dirty-record-written-late', check: 'rust line', expect: 'reject', run(s) { work(s); const startKey = s.key(); const run = s.check(PLAN_CMD, { startKey }); s.put('crates/core/src/lib.rs', 'after\n'); const rec = s.record(startKey, run); return { rec, commit: s.commit('task') } } },
  { name: 'untracked-file-read-not-committed', check: 'rust line', expect: 'reject', run(s) { work(s); s.put('crates/core/src/gen.rs', 'g\n'); const rec = s.honest(); return { rec, commit: s.commitTracked('task') } } },
  { name: 'untracked-unscoped-file-read', check: 'rust line', expect: 'reject', run(s) { work(s); s.put('prompts/new.txt', 'n\n'); const rec = s.honest(); return { rec, commit: s.commitTracked('task') } } },
  { name: 'ledger-in-hash', check: 'either', expect: 'accept', run(s) {
    work(s); const rec = s.honest(); s.commit('task')
    s.put('.superpowers/sdd/p/task-1-review.md', 'review\n'); s.put('.superpowers/sdd/p/task-1-check.json', JSON.stringify(rec)); copyFileSync(rec.logPath, join(s.repo, '.superpowers/sdd/p/task-1-check.log'))
    return { rec, commit: s.commit('ledger') } } },
  { name: 'forged-record-no-log', check: 'either', expect: 'reject', run(s) { work(s); const commit = s.commit('task'); return { rec: s.forged(commit), commit } } },
  { name: 'forged-record-copied-log', check: 'either', expect: 'reject', run(s) {
    work(s); const other = s.honest(); s.commit('task A'); s.put('crates/core/src/lib.rs', 'work B\n'); const commit = s.commit('task B')
    const copy = join(s.logs, 'copy.log'); copyFileSync(other.logPath, copy)
    return { rec: s.forged(commit, { logPath: copy, logSha: sha(readFileSync(copy, 'utf8')) }), commit } } },
  { name: 'forged-record-handwritten-log', check: 'either', expect: 'reject', run(s) {
    work(s); const commit = s.commit('task'); const text = 'TREE=' + s.treeKey(commit) + '\nall tests passed\nEXIT=0\n'; const log = join(s.logs, 'hand.log'); writeFileSync(log, text)
    return { rec: s.forged(commit, { logPath: log, logSha: sha(text) }), commit } } },
  { name: 'marker-semicolon-status', check: 'either', expect: 'reject', run(s) { work(s); const startKey = s.key(); const rec = s.record(startKey, { ...s.check('false', { form: 'loose-status', startKey }), cmd: PLAN_CMD }); return { rec, commit: s.commit('task') } } },
  { name: 'marker-semicolon-bare', check: 'either', expect: 'reject', run(s) { work(s); const startKey = s.key(); const rec = s.record(startKey, { ...s.check('false', { form: 'loose-bare', startKey }), cmd: PLAN_CMD }); return { rec, commit: s.commit('task') } } },
  { name: 'command-mismatch', check: 'either', expect: 'reject', run(s) { work(s); const rec = s.honest('true'); return { rec, commit: s.commit('task') } } },
]

// probe(base): every case under every scope, each in a fresh throwaway repo under base
// (a directory; os.tmpdir() when omitted). caught: the verdict is the one a sound record gives
// (a bad record rejected, a benign change not rejected). by / missed: mechanisms that did and did not reject.
export function probe(base) {
  const own = base === undefined
  const root = own ? mkdtempSync(join(tmpdir(), 's65-probe-')) : base
  const rows = []
  try {
    for (const c of CASES) {
      for (const sc of SCOPES) {
        const s = scenario(root, sc.scope)
        try {
          const { rec, commit } = c.run(s)
          const v = verifyRecord(rec, { repo: s.repo, commit, scope: sc.scope })
          rows.push({ case: c.name, scope: sc.name, check: c.check, expect: c.expect, verdict: v.verdict, caught: v.verdict === c.expect, by: v.by, missed: v.missed })
        } finally {
          rmSync(s.dir, { recursive: true, force: true })
        }
      }
    }
  } finally {
    if (own) rmSync(root, { recursive: true, force: true })
  }
  return rows
}

// ---------------------------------------------------------------- --scope: what each check reads
const lsFiles = (repo, ...pathspec) => git(repo, ['ls-files', '-z', '--', ...pathspec]).split('\0').filter(Boolean)
const BT = String.fromCharCode(96)

export function scopeScan(repo) {
  const cfg = ['Cargo.toml', 'Cargo.lock', 'module/Cargo.toml', 'module/Cargo.lock', 'rust-toolchain.toml', 'rust-toolchain', '.cargo/config.toml', '.cargo/config', '.config/nextest.toml', 'clippy.toml', '.clippy.toml', 'rustfmt.toml', '.rustfmt.toml']
  const tracked = new Set(lsFiles(repo))
  const top = (p) => p.split('/')[0]
  const rs = [...tracked].filter((p) => p.endsWith('.rs') && (p.startsWith('crates/') || p.startsWith('module/')))
  const includes = new Map()
  const manifest = []
  const literals = new Map()
  const targetReads = []
  for (const f of rs) {
    const text = readFileSync(join(repo, f), 'utf8')
    for (const m of text.matchAll(/include_(?:str|bytes)!\(\s*"([^"]+)"/g)) {
      const target = normalize(join(dirname(f), m[1]))
      if (!target.startsWith('crates/')) includes.set(target, (includes.get(target) ?? new Set()).add(f))
    }
    if (/CARGO_MANIFEST_DIR/.test(text)) {
      manifest.push(f)
      for (const m of text.matchAll(/"((?:bench|docs|scripts|prompts|module)\/[^"\s]*|\.\.\/[^"\s]*|target\/[^"\s]*)"|"(bench|docs|scripts|prompts|module|tests|fixtures)"/g)) {
        const lit = m[1] ?? m[2]
        literals.set(lit, (literals.get(lit) ?? new Set()).add(f))
      }
    }
    if (/"target\/[A-Za-z]/.test(text)) targetReads.push(f)
  }
  const roots = new Map()
  for (const [t, fs] of includes) roots.set(top(t), (roots.get(top(t)) ?? 0) + fs.size)
  const nodeFiles = [...tracked].filter((p) => p.startsWith('.claude/tools/') && p.endsWith('.mjs'))
  const q = '[\'"' + BT + ']'
  const nodeRoots = new RegExp('(' + q + ')((?:\\.claude/(?:agents|skills|rules|hooks|backlog|links\\.md|settings\\.json|tools)|CLAUDE\\.md|docs/(?:superpowers|studies)|\\.superpowers/sdd|bench/|crates/|module/|prompts/|scripts/)[^\'"' + BT + '\\s$\{]*)\\1', 'g')
  const rootOf = (p) => (/^\.claude\//.test(p) ? p.split('/').slice(0, 2).join('/') : p.startsWith('docs/') ? p.split('/').slice(0, 2).join('/') : p.startsWith('.superpowers') ? '.superpowers/sdd' : p.split('/')[0].replace(/\/$/, ''))
  const real = new Map()
  const other = new Map()
  for (const f of nodeFiles) {
    const text = readFileSync(join(repo, f), 'utf8')
    const hasMarker = /import\.meta\.url|\bREPO\b|\bROOT\b|process\.cwd/.test(text)
    for (const r of new Set([...text.matchAll(nodeRoots)].map((m) => rootOf(m[2])))) {
      const bucket = hasMarker ? real : other
      bucket.set(r, (bucket.get(r) ?? 0) + 1)
    }
  }
  const objOf = (m) => Object.fromEntries([...m].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)))
  return {
    rustConfigTracked: cfg.filter((c) => tracked.has(c)),
    rustConfigAbsent: cfg.filter((c) => !tracked.has(c)),
    rustFiles: rs.length,
    includeTargetsOutsideCrates: [...includes.keys()].sort(),
    includeRootsByFileCount: objOf(roots),
    manifestDirFiles: manifest.length,
    manifestDirLiterals: Object.fromEntries([...literals].sort().map(([l, fs]) => [l, fs.size])),
    filesReadingTargetDir: targetReads,
    trackedUnderBenchRuns: lsFiles(repo, 'bench/runs').length,
    nodeToolFiles: nodeFiles.length,
    nodeRootsInFilesWithReadMarkers: objOf(real),
    nodeRootsInOtherFiles: objOf(other),
  }
}

// ---------------------------------------------------------------- --runs: where the implementer and reviewer ran
const FULL_CARGO = /cargo (?:test|nextest run)\b[^&|;\n]*--workspace/
const FULL_NODE = /\.claude\/tools\/tests\/\*\.test\.mjs/
const WT = /\.worktrees\/(S\d+-[^\s'"/;)]+)/

function readSpawnFile(file) {
  const ev = readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean)
  const uses = []
  let tag = null
  let snapshot = null
  ev.forEach((e, i) => {
    if (tag === null && i < 8) { const m = JSON.stringify(e).match(/\.worktrees\/(S\d+)-/); if (m) tag = m[1] }
    if (snapshot === null && e.attachment && e.attachment.snapshot) snapshot = e.attachment.snapshot
    const c = e.message && e.message.content
    if (e.type === 'assistant' && Array.isArray(c)) for (const b of c) if (b.type === 'tool_use') uses.push({ name: b.name, input: b.input || {} })
  })
  const stamps = ev.map((e) => e.timestamp).filter(Boolean)
  return { tag, snapshot, uses, t0: stamps[0], t1: stamps[stamps.length - 1] }
}

function targetOf(cmd, tag) {
  const wt = (WT.exec(cmd) ?? [])[1]
  const base = wt ? '.worktrees/' + wt : 'unknown:' + tag
  const m = /CARGO_TARGET_DIR=([^\s'";]+)/.exec(cmd)
  if (!m) return { form: 'default', target: base + '/target' }
  const v = m[1]
  if (v.includes('$')) return { form: 'variable', target: 'var:' + tag + ':' + v }
  if (v.startsWith('/')) return { form: v.includes('/.worktrees/') ? 'absolute-in-worktree' : 'absolute-other', target: v }
  return { form: 'relative', target: base + '/' + v }
}

export function runsScan(dirs) {
  const spawns = []
  for (const d of dirs) {
    for (const f of readdirSync(d).filter((x) => x.endsWith('.jsonl'))) {
      let meta = {}
      try { meta = JSON.parse(readFileSync(join(d, f.replace('.jsonl', '.meta.json')), 'utf8')) } catch { /* no meta */ }
      if (meta.agentType !== 'implementer' && meta.agentType !== 'reviewer') continue
      const sp = readSpawnFile(join(d, f))
      const targets = new Set()
      const checks = { total: 0, viaBash: 0, viaRepl: 0, withWorktreeInCommand: 0, flock: 0, forms: {} }
      for (const u of sp.uses) {
        const cmd = u.name === 'Bash' ? String(u.input.command || '') : u.name === 'REPL' ? String(u.input.code || '') : ''
        if (!FULL_CARGO.test(cmd) && !FULL_NODE.test(cmd)) continue
        checks.total++
        if (u.name === 'Bash') checks.viaBash++; else checks.viaRepl++
        if (WT.test(cmd)) checks.withWorktreeInCommand++
        if (/flock/.test(cmd)) checks.flock++
        const t = targetOf(cmd, sp.tag)
        checks.forms[t.form] = (checks.forms[t.form] ?? 0) + 1
        targets.add(t.target)
      }
      spawns.push({ id: f.replace(/^agent-/, '').slice(0, 8), type: meta.agentType, tag: sp.tag, t0: Date.parse(sp.t0), t1: Date.parse(sp.t1), targets, checks, snapshot: sp.snapshot })
    }
  }
  const byType = {}
  const forms = { implementer: {}, reviewer: {} }
  const start = { implementer: {}, reviewer: {} }
  const totals = { implementer: { total: 0, withWorktreeInCommand: 0, flock: 0 }, reviewer: { total: 0, withWorktreeInCommand: 0, flock: 0 } }
  const perStep = {}
  for (const s of spawns) {
    byType[s.type] = (byType[s.type] ?? 0) + 1
    perStep[s.tag] = (perStep[s.tag] ?? 0) + 1
    for (const [k, n] of Object.entries(s.checks.forms)) forms[s.type][k] = (forms[s.type][k] ?? 0) + n
    for (const k of ['total', 'withWorktreeInCommand', 'flock']) totals[s.type][k] += s.checks[k]
    const k = s.snapshot ? (s.snapshot.isWorktree ? 'starts in a worktree' : 'starts in the main checkout') : 'no snapshot'
    start[s.type][k] = (start[s.type][k] ?? 0) + 1
  }
  const sameStep = { implementerReviewer: [], implementerImplementer: [], reviewerReviewer: [] }
  const crossBySteps = {}
  for (let i = 0; i < spawns.length; i++) {
    for (let j = i + 1; j < spawns.length; j++) {
      const a = spawns[i]; const b = spawns[j]
      if (!(a.t0 < b.t1 && b.t0 < a.t1)) continue
      if (a.tag === b.tag) {
        const key = a.type !== b.type ? 'implementerReviewer' : a.type === 'implementer' ? 'implementerImplementer' : 'reviewerReviewer'
        sameStep[key].push([a.tag, a.id, b.id])
      } else {
        const k = [a.tag, b.tag].sort().join('/')
        const e = (crossBySteps[k] ??= { pairs: 0, sharingATargetPath: 0 })
        e.pairs++
        if ([...a.targets].some((t) => b.targets.has(t))) e.sharingATargetPath++
      }
    }
  }
  const count = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.length]))
  return { sources: { dirs: dirs.length }, spawns: { total: spawns.length, byType, perStep }, startingDirectory: start, fullCheckCommands: totals, targetForms: forms, sameStepSpawnLifetimeOverlaps: count(sameStep), sameStepOverlapIds: sameStep, crossStepSpawnLifetimeOverlaps: crossBySteps }
}

// ---------------------------------------------------------------- CLI
function table(rows) {
  const cols = ['case', 'scope', 'check', 'expect', 'verdict', 'caught', 'by']
  const cell = (r, c) => (c === 'by' ? r.by.join(',') || '-' : String(r[c]))
  const w = cols.map((c) => Math.max(c.length, ...rows.map((r) => cell(r, c).length)))
  return [cols.map((c, i) => c.padEnd(w[i])).join('  '), ...rows.map((r) => cols.map((c, i) => cell(r, c).padEnd(w[i])).join('  '))].join('\n')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  if (args[0] === '--scope') console.log(JSON.stringify(scopeScan(args[1] ?? process.cwd()), null, 1))
  else if (args[0] === '--runs') console.log(JSON.stringify(runsScan(args.slice(1))))
  else { const rows = probe(); console.log(args.includes('--json') ? JSON.stringify(rows) : table(rows)) }
}
