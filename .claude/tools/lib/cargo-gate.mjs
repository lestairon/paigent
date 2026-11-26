// Decides whether a shell command may run cargo while a paid run is live.
// Pure: no I/O, never throws. The hook reads the run marker and the pid check;
// this module only judges text.
//
// A command is split by paid-run.mjs's split() into segments. Segments are
// walked in order with a current directory: a segment whose first word is cd
// or pushd moves it. Subshells are flattened by the splitter, so
// '(cd /w/run && cargo t)' is judged as if the cd stayed (conservative on
// purpose). A cargo segment is one whose program, after assignments and the
// wrappers below, is cargo. The string given to bash/sh/zsh -c, or the words
// after eval, in program position, are walked recursively with their own cd
// walk starting at the outer current directory, up to depth 5.
//
// Leading shell reserved words ({ ( ! if then else elif while until do) are
// skipped before the program check and the cd walk, at every depth, because the
// splitter leaves them as a segment's first word; 'builtin' is skipped before
// cd and pushd.
//
// Blind spots (cargo runs, the gate sees no cargo segment, so it allows):
// - wrappers not on the list above: xargs cargo, sudo cargo, doas, a make
//   target or any script file that calls cargo, parallel, watchexec;
// - command cd and command pushd: the directory change is not walked;
// - cargo inside a double-quoted command substitution ("$(cargo t)"),
//   variable indirection ($CARGO t, "${cmd[@]}"), aliases (alias c=cargo; c t)
//   and functions defined outside the command, env -C, text piped into a shell
//   (echo cargo t | bash); a here-document body or an inline function body is
//   split as its own segments, so cargo there is seen;
// - the splitter's own blind spots (paid-run.mjs split): its quoting and
//   operator rules are approximate, so a command it splits wrongly is judged
//   on the wrong words.

import { posix } from 'node:path'
import { split } from './paid-run.mjs'

const SHELLS = new Set(['bash', 'sh', 'zsh'])
const MAX_DEPTH = 5
const ASSIGN = /^[A-Za-z_][A-Za-z0-9_]*=/
const RANK = { allow: 0, ask: 1, deny: 2 }
const RESERVED = new Set(['{', '(', '!', 'if', 'then', 'else', 'elif', 'while', 'until', 'do'])

const base = (w) => w.slice(w.lastIndexOf('/') + 1)
const isAbs = (p) => typeof p === 'string' && p.startsWith('/')
const words0 = (words) => (Array.isArray(words) ? words.filter((w) => typeof w === 'string') : [])

// → index of the program word after assignments and wrappers, or -1 when the
// segment runs nothing (or only looks a program up, as command -v does).
function programIndex(words) {
  const n = words.length
  let i = 0
  while (i < n) {
    const w = words[i]
    const b = base(w)
    if (RESERVED.has(w) || ASSIGN.test(w)) {
      i++
    } else if (b === 'env') {
      i++
      while (i < n) {
        const x = words[i]
        if (x === '-u' || x === '--unset') i += 2
        else if (x === '--') { i++; break }
        else if (ASSIGN.test(x) || x.startsWith('-')) i++
        else break
      }
    } else if (b === 'timeout') {
      i++
      while (i < n && words[i].startsWith('-')) {
        const x = words[i]
        i += x === '-s' || x === '-k' || x === '--signal' || x === '--kill-after' ? 2 : 1
      }
      i++ // the duration
    } else if (b === 'nice') {
      i++
      while (i < n && words[i].startsWith('-')) {
        const x = words[i]
        i += x === '-n' || x === '--adjustment' ? 2 : 1
      }
    } else if (b === 'time') {
      i++
      while (i < n && words[i].startsWith('-')) {
        const x = words[i]
        i += x === '-o' || x === '-f' || x === '--output' || x === '--format' ? 2 : 1
      }
    } else if (b === 'command') {
      i++
      while (i < n && words[i].startsWith('-')) {
        if (words[i] === '-v' || words[i] === '-V') return -1
        i++
      }
    } else if (b === 'exec') {
      i++
      while (i < n && words[i].startsWith('-')) i += words[i] === '-a' ? 2 : 1
    } else if (b === 'nohup') {
      i++
    } else if (b === 'rustup' && words[i + 1] === 'run') {
      i += 2
      while (i < n && words[i].startsWith('-')) i++
      i++ // the toolchain
    } else {
      return i
    }
  }
  return -1
}

// a redirect glued to the program ('cargo>log') is not part of its name
const isCargoWord = (w) => {
  const p = w.replace(/[0-9]*[<>&].*$/, '')
  return p === 'cargo' || p.endsWith('/cargo')
}

export function cargoProgram(words) {
  const ws = words0(words)
  const i = programIndex(ws)
  return i >= 0 && isCargoWord(ws[i])
}

// → nested command strings this segment runs: a shell -c string or eval words.
function nested(words) {
  const i = programIndex(words)
  if (i < 0) return []
  const b = base(words[i])
  if (b === 'eval') return [words.slice(i + 1).join(' ')]
  if (SHELLS.has(b)) {
    for (let k = i + 1; k < words.length && words[k].startsWith('-'); k++) {
      if (/^-[A-Za-z]*c[A-Za-z]*$/.test(words[k]) && words[k + 1] !== undefined) return [words[k + 1]]
    }
  }
  return []
}

const safeSplit = (command) => (typeof command === 'string' ? split(command) : [])

export function hasCargo(command, depth = 0) {
  for (const words of safeSplit(command)) {
    if (cargoProgram(words)) return true
    if (depth < MAX_DEPTH && nested(words).some((c) => hasCargo(c, depth + 1))) return true
  }
  return false
}

const clean = (p) => {
  const n = posix.normalize(p)
  return n.length > 1 ? n.replace(/\/+$/, '') : n
}

export function insideWorktree(dir, worktree) {
  if (!isAbs(dir) || !isAbs(worktree)) return false
  const d = clean(dir)
  const w = clean(worktree)
  if (d !== w && !d.startsWith(w === '/' ? '/' : w + '/')) return false
  const nestedRoot = (w === '/' ? '' : w) + '/.worktrees/'
  return !d.startsWith(nestedRoot) || d.length === nestedRoot.length
}

// → an absolute path, or null when the word cannot be resolved as text.
function resolveWord(word, dir, home) {
  if (word.includes('$') || word.includes('\x60')) return null
  if (word === '~') return home
  if (word.startsWith('~/')) return home === null ? null : clean(posix.join(home, word.slice(2)))
  if (word.startsWith('~')) return null
  if (word.startsWith('/')) return clean(word)
  return dir === null ? null : clean(posix.resolve(dir, word))
}

// → the directory after cd/pushd with these arguments, or null when unknown.
function cdTarget(cmd, args, dir, home) {
  let k = 0
  while (k < args.length && args[k].startsWith('-') && args[k] !== '-') {
    if (args[k] === '--') { k++; break }
    k++
  }
  const a = args[k]
  if (a === undefined) return cmd === 'cd' ? home : null
  if (a === '-' || (cmd === 'pushd' && /^[+-][0-9]+$/.test(a))) return null
  return resolveWord(a, dir, home)
}

function manifests(words, dir, home) {
  const out = []
  for (let k = 0; k < words.length; k++) {
    const w = words[k]
    if (w === '--manifest-path' && words[k + 1] !== undefined) out.push(resolveWord(words[k + 1], dir, home))
    else if (w.startsWith('--manifest-path=')) out.push(resolveWord(w.slice('--manifest-path='.length), dir, home))
  }
  return out
}

const allow = () => ({ decision: 'allow', why: '' })

function judge(words, dir, home, marker) {
  if (marker.kind === 'none') return allow()
  if (marker.kind === 'bad') return { decision: 'ask', why: `run marker is unreadable (${marker.why}); cannot tell whether a paid run is live` }
  const wt = marker.worktree
  if (marker.kind === 'dead') {
    return { decision: 'ask', why: `run marker names worktree ${wt} with pid ${marker.pid}, which is not running; the marker may be stale` }
  }
  const ms = manifests(words, dir, home)
  const live = `paid run pid ${marker.pid} is live in worktree ${wt}`
  if (dir !== null && insideWorktree(dir, wt)) return { decision: 'deny', why: `${live}; cargo would run in ${dir}` }
  const m = ms.find((p) => p !== null && insideWorktree(p, wt))
  if (m !== undefined) return { decision: 'deny', why: `${live}; cargo --manifest-path ${m} is inside it` }
  if (dir === null || ms.includes(null)) {
    return { decision: 'ask', why: `${live}; cannot tell from the text whether cargo runs in it (directory unknown)` }
  }
  return allow()
}

function walk(command, dir, home, marker, depth, out) {
  for (const words of safeSplit(command)) {
    let k = 0
    while (k < words.length && RESERVED.has(words[k])) k++
    if (words[k] === 'builtin') k++
    const first = words[k]
    if (first === 'cd' || first === 'pushd') {
      dir = cdTarget(first, words.slice(k + 1), dir, home)
      continue
    }
    if (depth < MAX_DEPTH) for (const c of nested(words)) walk(c, dir, home, marker, depth + 1, out)
    if (cargoProgram(words)) out.push(judge(words, dir, home, marker))
  }
}

function checkMarker(m) {
  if (m === null || typeof m !== 'object') return { kind: 'bad', why: 'no marker value given' }
  if (m.kind === 'none') return { kind: 'none' }
  if (m.kind === 'bad') return { kind: 'bad', why: typeof m.why === 'string' && m.why !== '' ? m.why : 'marker unreadable' }
  if (m.kind === 'live' || m.kind === 'dead') {
    if (!isAbs(m.worktree)) return { kind: 'bad', why: 'marker worktree is missing or not absolute' }
    if (!Number.isInteger(m.pid) || m.pid <= 1) return { kind: 'bad', why: 'marker pid is not an integer above 1' }
    return { kind: m.kind, worktree: m.worktree, pid: m.pid }
  }
  return { kind: 'bad', why: 'unknown marker kind' }
}

export function cargoDecision(input) {
  try {
    const { command, cwd, home, marker } = input !== null && typeof input === 'object' ? input : {}
    if (typeof command !== 'string') return allow()
    const m = checkMarker(marker)
    const out = []
    walk(command, isAbs(cwd) ? clean(cwd) : null, isAbs(home) ? clean(home) : null, m, 0, out)
    let best = allow()
    for (const r of out) if (RANK[r.decision] > RANK[best.decision]) best = r
    return best
  } catch (e) {
    return { decision: 'ask', why: `cargo gate could not judge the command (${e && e.message ? e.message : 'error'})` }
  }
}

export function parseMarker(text) {
  if (typeof text !== 'string') return { kind: 'none' }
  let v
  try {
    v = JSON.parse(text)
  } catch {
    return { kind: 'bad', why: 'run marker is not valid JSON' }
  }
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return { kind: 'bad', why: 'run marker is not a JSON object' }
  if (!Number.isInteger(v.pid) || v.pid <= 1) return { kind: 'bad', why: 'run marker pid is not an integer above 1' }
  if (!isAbs(v.worktree)) return { kind: 'bad', why: 'run marker worktree is missing or not absolute' }
  return { kind: 'live', worktree: v.worktree, pid: v.pid }
}
