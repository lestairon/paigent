#!/usr/bin/env node
// The full-check record (S65). Runs not the check itself: the
// check runs through the shell as
//   echo TREE=$(node .claude/tools/check-record.mjs key) && ( PS4="+trace> "; set -x; <plan's full check> )
// in the braced EXIT= form, and this tool reads its finished log.
//
//   check-record.mjs key [--root <worktree>]
//   check-record.mjs write --ledger <dir> --task <N> --pass <k> [--root <worktree>]
//   check-record.mjs verify --ledger <dir> --task <N> --tip <commit> --cmd <plan's full check> [--root <worktree>]
//
// verify exits 0 on reuse, 1 when the reviewer must run the check, 2 on bad
// arguments. Errors are one JSON line on stdout.
import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, readFileSync, readdirSync, readlinkSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { artifactPaths } from '../core/lib/artifact-paths.mjs'
import { buildRecord, inScope, keyOf, parseCheckLog, verifyRecord } from './lib/check-record.mjs'

const ENV = { ...process.env }
for (const k of ['GIT_DIR', 'GIT_INDEX_FILE', 'GIT_WORK_TREE']) delete ENV[k]
const git = (root, args, input) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', env: ENV, input, maxBuffer: 1 << 28, stdio: ['pipe', 'pipe', 'pipe'] })

class ArgError extends Error {}
function fail(op, error, code) {
  process.stdout.write(JSON.stringify({ op, error }) + '\n')
  process.exit(code)
}

function parseArgs(argv) {
  const opts = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!a.startsWith('--')) throw new ArgError('unexpected argument ' + a)
    if (i + 1 >= argv.length) throw new ArgError(a + ' needs a value')
    opts[a.slice(2)] = argv[++i]
  }
  return opts
}
const need = (opts, name) => {
  if (typeof opts[name] !== 'string' || opts[name] === '') throw new ArgError('missing --' + name)
  return opts[name]
}
const posInt = (opts, name) => {
  const v = need(opts, name)
  if (!/^[1-9]\d*$/.test(v)) throw new ArgError('--' + name + ' must be a positive integer')
  return v
}
function rootOf(opts) {
  try { return git(resolve(opts.root ?? '.'), ['rev-parse', '--show-toplevel']).trim() } catch { throw new ArgError('not a git worktree: ' + (opts.root ?? '.')) }
}

const nul = (s) => s.split('\0').filter(Boolean)
const lsTree = (out) => nul(out).map((l) => {
  const t = l.indexOf('\t')
  const [mode, , sha] = l.slice(0, t).split(' ')
  return { mode, sha, path: l.slice(t + 1) }
})

// The key of a commit's tree.
const ledgerOf = (root) => artifactPaths(root).ledger

function commitKey(root, tip) {
  return keyOf(lsTree(git(root, ['ls-tree', '-r', '-z', tip])), ledgerOf(root))
}

// The key of the working tree: tracked paths that still exist plus untracked
// ones (ignored paths out), hashed as a commit of them would store them.
function workTreeKey(root) {
  const ledger = ledgerOf(root)
  const names = [...new Set(nul(git(root, ['ls-files', '-z', '-c', '-o', '--exclude-standard'])))].filter((p) => inScope(p, ledger))
  const gitlinks = new Map()
  for (const l of nul(git(root, ['ls-files', '-s', '-z']))) {
    const m = /^160000 ([0-9a-f]+) \d+\t(.*)$/s.exec(l)
    if (m) gitlinks.set(m[2], m[1])
  }
  const entries = []
  const regular = []
  for (const p of names) {
    let st
    try { st = lstatSync(join(root, p)) } catch { continue }
    if (st.isSymbolicLink()) entries.push({ mode: '120000', sha: git(root, ['hash-object', '--stdin'], readlinkSync(join(root, p))).trim(), path: p })
    else if (st.isFile()) regular.push({ p, mode: st.mode & 0o111 ? '100755' : '100644' })
    else if (gitlinks.has(p)) entries.push({ mode: '160000', sha: gitlinks.get(p), path: p })
  }
  if (regular.length) {
    const ids = git(root, ['hash-object', '--stdin-paths'], regular.map((r) => r.p).join('\n') + '\n').trim().split('\n')
    regular.forEach((r, i) => entries.push({ mode: r.mode, sha: ids[i], path: r.p }))
  }
  return keyOf(entries, ledger)
}

// Paths git status shows as changed, staged or untracked (renames give both names).
function dirtyPaths(root) {
  const out = git(root, ['status', '--porcelain=v1', '-z', '--untracked-files=all']).split('\0')
  const paths = []
  for (let i = 0; i < out.length; i++) {
    const e = out[i]
    if (!e) continue
    paths.push(e.slice(3))
    if (/[RC]/.test(e.slice(0, 2))) paths.push(out[++i])
  }
  return paths
}

const readOrNull = (p) => { try { return readFileSync(p, 'utf8') } catch { return null } }

function cmdKey(opts) {
  process.stdout.write(workTreeKey(rootOf(opts)) + '\n')
  process.exit(0)
}

function cmdWrite(opts) {
  const ledger = resolve(need(opts, 'ledger'))
  const task = posInt(opts, 'task')
  const pass = posInt(opts, 'pass')
  const root = rootOf(opts)
  const base = 'task-' + task + '-check-' + pass
  const logName = base + '.log'
  const log = readOrNull(join(ledger, logName))
  if (log === null) fail('write', 'no log at ' + join(ledger, logName), 1)
  const p = parseCheckLog(log)
  if (p.exitLine !== 'EXIT=0') fail('write', 'the log does not end EXIT=0 (last line: ' + JSON.stringify(p.exitLine) + ')', 1)
  if (p.startKey === null) fail('write', 'the log does not open with TREE=<key>', 1)
  if (p.commands.length === 0) fail('write', 'the log holds no "+trace> " line', 1)
  const record = buildRecord({ key: workTreeKey(root), log, logName })
  writeFileSync(join(ledger, base + '.json'), JSON.stringify(record, null, 2) + '\n')
  process.stdout.write(JSON.stringify({ op: 'write', record: base + '.json', key: record.key, startKey: record.startKey }) + '\n')
  process.exit(0)
}

function cmdVerify(opts) {
  const ledger = resolve(need(opts, 'ledger'))
  const task = posInt(opts, 'task')
  const tip = need(opts, 'tip')
  const planLine = need(opts, 'cmd')
  const root = rootOf(opts)
  let tipKey
  try { tipKey = commitKey(root, git(root, ['rev-parse', '--verify', tip + '^{commit}']).trim()) } catch { throw new ArgError('--tip is not a commit: ' + tip) }
  const dirty = dirtyPaths(root)
  const re = new RegExp('^task-' + task + '-check-\\d+\\.json$')
  const files = existsSync(ledger) ? readdirSync(ledger).filter((f) => re.test(f)).sort((a, b) => Number(a.match(/(\d+)\.json$/)[1]) - Number(b.match(/(\d+)\.json$/)[1])) : []
  const failed = {}
  let accepted = null
  for (const f of files) {
    let record = null
    try { record = JSON.parse(readFileSync(join(ledger, f), 'utf8')) } catch {}
    const name = record && typeof record.log === 'string' && /^[^/\\]+$/.test(record.log) && record.log !== '..' ? record.log : null
    const log = name === null ? null : readOrNull(join(ledger, name))
    const v = verifyRecord(record, { tipKey, dirty, planLine, log, ledger: ledgerOf(root) })
    failed[f] = v.failed
    if (v.reuse && accepted === null) accepted = { f, record, log }
  }
  const out = {
    reuse: accepted !== null,
    record: accepted ? accepted.f : null,
    failed,
    counts: accepted ? accepted.record.counts ?? null : null,
    tail: accepted ? accepted.log.replace(/\n+$/, '').split('\n').slice(-15).join('\n') : null,
  }
  process.stdout.write(JSON.stringify(out) + '\n')
  process.exit(accepted ? 0 : 1)
}

const [sub, ...rest] = process.argv.slice(2)
try {
  const opts = parseArgs(rest)
  if (sub === 'key') cmdKey(opts)
  else if (sub === 'write') cmdWrite(opts)
  else if (sub === 'verify') cmdVerify(opts)
  else throw new ArgError('usage: check-record.mjs key|write|verify [options]')
} catch (e) {
  fail(sub ?? null, e.message, e instanceof ArgError ? 2 : 1)
}
