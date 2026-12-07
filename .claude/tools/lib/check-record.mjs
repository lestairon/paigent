// The full-check record (S65, owner ruling 2026-11-30 on s65-proposal.md
// sections 2.1 to 2.5). Pure: no git, no fs, and no function here throws.
// The CLI (.claude/tools/check-record.mjs) gathers the facts from git and the
// ledger and hands them to these functions.
import { createHash } from 'node:crypto'
import { DEFAULT_PATHS } from '../../core/lib/artifact-paths.mjs'

export const SCOPE_NAME = 'worktree-minus-sdd'
export const MECHANISMS = ['key', 'clean-at-review', 'start-end-key', 'cmd', 'log-file', 'marker', 'log-hash', 'log-binds-key']

const KEY_RE = /^[0-9a-f]{64}$/
const TRACE = '+trace> '

export const sha256 = (s) => createHash('sha256').update(String(s)).digest('hex')
const str = (s) => (typeof s === 'string' ? s : '')
const lines = (text) => str(text).replace(/\r/g, '').split('\n')

// The scope (Q3 a): every path but those under the ledger directory
// (DEFAULT_PATHS.ledger unless the caller passes the configured one).
export function inScope(path, ledger = DEFAULT_PATHS.ledger) {
  const p = str(path)
  return p !== '' && p !== ledger && !p.startsWith(ledger + '/')
}

// sha256 over the sorted lines "<mode> <blob sha> <path>" of every path in scope.
export function keyOf(entries, ledger = DEFAULT_PATHS.ledger) {
  const list = (Array.isArray(entries) ? entries : [])
    .filter((e) => e && typeof e === 'object' && inScope(e.path, ledger))
    .map((e) => ({ mode: str(e.mode), sha: str(e.sha), path: str(e.path) }))
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
  return sha256(list.map((e) => e.mode + ' ' + e.sha + ' ' + e.path + '\n').join(''))
}

const norm = (s) => s.trim().replace(/\s+/g, ' ')

// The plan's full check split on its top-level &&: outside quotes, parentheses
// and braces. Each command trimmed and its whitespace runs made one space.
export function splitPlanLine(line) {
  const s = str(line)
  const out = []
  let cur = ''
  let quote = null
  let depth = 0
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (quote) {
      cur += c
      if (c === '\\' && quote === '"' && i + 1 < s.length) cur += s[++i]
      else if (c === quote) quote = null
      continue
    }
    if (c === '\\' && i + 1 < s.length) { cur += c + s[++i]; continue }
    if (c === "'" || c === '"') { quote = c; cur += c; continue }
    if (c === '(' || c === '{') depth++
    if ((c === ')' || c === '}') && depth > 0) depth--
    if (c === '&' && s[i + 1] === '&' && depth === 0) { out.push(cur); cur = ''; i++; continue }
    cur += c
  }
  out.push(cur)
  return out.map(norm).filter((c) => c !== '')
}

function sumOf(text, re, n) {
  let found = false
  const total = Array(n).fill(0)
  for (const l of lines(text)) {
    const m = re.exec(l)
    if (!m) continue
    found = true
    for (let i = 0; i < n; i++) total[i] += Number(m[i + 1])
  }
  return found ? total : null
}

function countsOf(text) {
  let nextest = null
  for (const l of lines(text)) {
    const m = /\b(\d+) tests? run: (\d+) passed/.exec(l)
    if (!m) continue
    const sk = /\b(\d+) skipped/.exec(l)
    nextest = { run: Number(m[1]), passed: Number(m[2]), skipped: sk ? Number(sk[1]) : 0 }
  }
  const doc = sumOf(text, /^test result: \w+\. (\d+) passed; (\d+) failed; (\d+) ignored/, 3)
  const pass = sumOf(text, /^(?:ℹ|#) pass (\d+)\s*$/, 1)
  const fail = sumOf(text, /^(?:ℹ|#) fail (\d+)\s*$/, 1)
  return {
    nextest,
    doc: doc ? { passed: doc[0], failed: doc[1], ignored: doc[2] } : null,
    node: pass || fail ? { pass: pass ? pass[0] : null, fail: fail ? fail[0] : null } : null,
  }
}

// What a check's log says: the key bound on its first line, the traced
// commands (one-level "+trace> " lines only), the EXIT= marker and the counts.
export function parseCheckLog(text) {
  const ls = lines(text)
  while (ls.length && ls.at(-1) === '') ls.pop()
  const first = /^TREE=(.*)$/.exec(ls[0] ?? '')
  const startKey = first && KEY_RE.test(first[1]) ? first[1] : null
  const commands = ls.filter((l) => l.startsWith(TRACE)).map((l) => norm(l.slice(TRACE.length))).filter((c) => c !== '')
  const em = /^EXIT=(\d+)$/.exec(ls.at(-1) ?? '')
  return { startKey, commands, exitLine: em ? em[0] : null, exit: em ? Number(em[1]) : null, counts: countsOf(text) }
}

// The record write produces. facts: { key, log, logName }.
export function buildRecord(facts) {
  const f = facts && typeof facts === 'object' ? facts : {}
  const p = parseCheckLog(f.log)
  return {
    key: typeof f.key === 'string' ? f.key : null,
    startKey: p.startKey,
    command: p.commands.join(' && '),
    exitLine: p.exitLine,
    counts: p.counts,
    logSha256: sha256(str(f.log)),
    log: typeof f.logName === 'string' ? f.logName : null,
    scope: SCOPE_NAME,
  }
}

// The 8 mechanisms (2.5). facts: { tipKey, dirty: [paths git status shows],
// planLine: the plan's full check, log: the log's text or null when absent }.
export function verifyRecord(record, facts) {
  const r = record && typeof record === 'object' ? record : {}
  const f = facts && typeof facts === 'object' ? facts : {}
  const log = typeof f.log === 'string' ? f.log : null
  const ls = log === null ? [] : lines(log)
  while (ls.length && ls.at(-1) === '') ls.pop()
  const key = typeof r.key === 'string' && KEY_RE.test(r.key) ? r.key : null
  const traced = splitPlanLine(r.command)
  const plan = splitPlanLine(f.planLine)
  const holds = {
    key: key !== null && key === f.tipKey,
    'clean-at-review': Array.isArray(f.dirty) && !f.dirty.some((p) => inScope(p, typeof f.ledger === 'string' ? f.ledger : DEFAULT_PATHS.ledger)),
    'start-end-key': key !== null && r.startKey === key,
    cmd: plan.length > 0 && traced.length === plan.length && traced.every((c, i) => c === plan[i]),
    'log-file': log !== null,
    marker: log === null || ls.at(-1) === 'EXIT=0',
    'log-hash': log === null || sha256(log) === r.logSha256,
    'log-binds-key': log === null || (key !== null && ls[0] === 'TREE=' + key),
  }
  const failed = MECHANISMS.filter((m) => !holds[m])
  return { reuse: failed.length === 0, failed }
}
