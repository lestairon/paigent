// Decides what the backlog view may read. Every refusal happens before any
// read; IO only through the `fsx` passed in.
//
// A path is first normalised (no absolute paths, backslashes, NUL bytes,
// schemes, or climbing above the root), then refused by name (.env*, .git,
// target, anything outside ALLOWED_TOP), then resolved through symlinks and
// refused again by where it really lands, then refused unless it is a regular
// file of at most MAX_BYTES.

import { realpathSync, statSync } from 'node:fs'
import { join, posix, relative, sep } from 'node:path'

export const ALLOWED_TOP = ['.claude/backlog/', 'docs/', 'bench/', '.superpowers/', 'prompts/', 'scripts/']
// ALLOWED_TOP plus the top segment of each configured root (plans, specs, ledger).
export function allowedTop(paths) {
  const out = [...ALLOWED_TOP]
  for (const p of Object.values(paths && typeof paths === 'object' ? paths : {})) {
    if (typeof p !== 'string' || p === '') continue
    const top = p.split('/')[0] + '/'
    if (!out.includes(top)) out.push(top)
  }
  return out
}
export const MAX_BYTES = 1048576

const SCHEME = /^[a-z][a-z0-9+.-]*:/i

export function normaliseRel(rel) {
  if (typeof rel !== 'string') return null
  const hash = rel.indexOf('#')
  let s = hash === -1 ? rel : rel.slice(0, hash)
  if (s.startsWith('/') || s.includes('\\') || s.includes('\0') || SCHEME.test(s)) return null
  while (s.startsWith('./')) s = s.slice(2)
  const parts = []
  for (const seg of s.split('/')) {
    if (seg === '' || seg === '.') continue
    if (seg === '..') {
      if (parts.length === 0) return null
      parts.pop()
    } else parts.push(seg)
  }
  return parts.length ? parts.join('/') : null
}

export function refusal(rel, top = ALLOWED_TOP) {
  if (typeof rel !== 'string') return 'bad path'
  const segs = rel.toLowerCase().split('/')
  if (segs.some((s) => s.startsWith('.env'))) return 'env file'
  if (segs.includes('.git')) return 'git metadata'
  if (segs.includes('target')) return 'build output'
  if (!top.some((t) => rel.startsWith(t))) return 'not under an allowed directory'
  return null
}

export function linkCandidates(href, from) {
  const out = []
  for (const c of [normaliseRel(href), normaliseRel(posix.dirname(from) + '/' + href)]) {
    if (c !== null && !out.includes(c)) out.push(c)
  }
  return out
}

export function resolveServable(roots, rootKey, rel, fsx = { realpathSync, statSync }, top = ALLOWED_TOP) {
  if (!Object.hasOwn(roots, rootKey)) return { ok: false, status: 404, reason: 'unknown root' }
  const root = roots[rootKey]
  const n = normaliseRel(rel)
  if (n === null) return { ok: false, status: 403, reason: 'bad path' }
  const named = refusal(n, top)
  if (named) return { ok: false, status: 403, reason: named }

  let realRoot
  let real
  try {
    realRoot = fsx.realpathSync(root)
    real = fsx.realpathSync(join(root, n))
  } catch (err) {
    if (err && (err.code === 'ENOENT' || err.code === 'ENOTDIR')) return { ok: false, status: 404, reason: 'not found' }
    return { ok: false, status: 403, reason: 'unreadable' }
  }
  if (real !== realRoot && !real.startsWith(realRoot + sep)) {
    return { ok: false, status: 403, reason: 'outside the root' }
  }
  const landed = refusal(relative(realRoot, real).split(sep).join('/'), top)
  if (landed) return { ok: false, status: 403, reason: landed }

  let st
  try {
    st = fsx.statSync(real)
  } catch (err) {
    if (err && (err.code === 'ENOENT' || err.code === 'ENOTDIR')) return { ok: false, status: 404, reason: 'not found' }
    return { ok: false, status: 403, reason: 'unreadable' }
  }
  if (!st.isFile()) return { ok: false, status: 403, reason: 'not a regular file' }
  if (st.size > MAX_BYTES) return { ok: false, status: 403, reason: 'too large' }
  return { ok: true, abs: join(root, n), real, size: st.size }
}
