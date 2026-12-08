// Framework install planning: git reads of a pinned source and a pure action plan.
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, statSync } from 'node:fs';
import { join, isAbsolute } from 'node:path';
import { openCodeFiles } from './opencode-adapter.mjs';

const git = (source, args, enc = 'utf8') => execFileSync('git', ['-c', 'maintenance.auto=false', '-c', 'gc.auto=0', ...args],
  { cwd: source, encoding: enc, maxBuffer: 256 * 1024 * 1024 });

export const LOCK = '.claude/framework.lock.json';
const PROTECTED = ['.claude/backlog/', '.claude/backlog.md', '.claude/settings.json', '.claude/settings.local.json',
  '.claude/framework.json', LOCK];

export function safePath(p) {
  if (typeof p !== 'string' || p === '' || isAbsolute(p) || p.includes('\\') || p.includes('\0')) return false;
  return p.split('/').every(s => s !== '' && s !== '.' && s !== '..');
}

export function isProtected(p) {
  if (!p.startsWith('.claude/')) return true;
  return PROTECTED.some(x => x.endsWith('/') ? p.startsWith(x) : p === x);
}

// Generated harness files: the only paths outside .claude/ an install may write or delete.
export const GENERATED = ['.opencode/agents/', '.opencode/commands/', '.opencode/plugins/'];

export function isGenerated(p) {
  return safePath(p) && GENERATED.some(x => p.startsWith(x));
}

const allowed = p => safePath(p) && (isGenerated(p) || !isProtected(p));

export function resolveCommit(source, ref) {
  return git(source, ['rev-parse', '--verify', ref + '^{commit}']).trim();
}

export function readAt(source, commit, path) {
  if (!safePath(path)) throw new Error('unsafe path: ' + path);
  return git(source, ['show', commit + ':' + path], 'buffer');
}

export function frameworkFiles(source, commit) {
  const m = JSON.parse(readAt(source, commit, '.claude/framework.json').toString('utf8'));
  const inc = (m.include || []).map(e => '.claude/' + e);
  const exc = (m.exclude || []).map(e => '.claude/' + e);
  const hit = (p, e) => e.endsWith('/') ? p.startsWith(e) : p === e;
  const all = git(source, ['ls-tree', '-r', '--name-only', '-z', commit, '--', '.claude/']).split('\0').filter(Boolean);
  return all.filter(p => inc.some(e => hit(p, e)) && !exc.some(e => hit(p, e)) && allowed(p)).sort();
}

// The files a harness adapter generates from the source commit: { files, contents, errors }.
// No harness: nothing. 'opencode': openCodeFiles over the commit's files (a git error reads as missing).
export function generatedFiles(source, commit, harness, { paths, models } = {}) {
  if (!harness) return { files: [], contents: {}, errors: [] };
  if (harness !== 'opencode') return { files: [], contents: {}, errors: ['unknown harness: ' + harness] };
  const read = p => { try { return readAt(source, commit, p).toString('utf8'); } catch { return null; } };
  const out = openCodeFiles({ read, paths, models });
  const files = Object.keys(out.files).filter(allowed).sort();
  const contents = {};
  for (const p of files) contents[p] = Buffer.from(out.files[p], 'utf8');
  return { files, contents, errors: out.errors };
}

function sameFile(abs, buf) {
  try { return statSync(abs).isFile() && readFileSync(abs).equals(buf); } catch { return false; }
}

// The first symlinked component of p (repo-relative), from .claude down; the target root itself is not checked (F3-D2).
export function symlinkIn(target, p) {
  const parts = p.split('/');
  for (let i = 0; i < parts.length; i++) {
    const rel = parts.slice(0, i + 1).join('/');
    let st;
    try { st = lstatSync(join(target, rel)); } catch (e) { if (e.code === 'ENOENT' || e.code === 'ENOTDIR') return null; throw e; }
    if (st.isSymbolicLink()) return rel;
  }
  return null;
}

export function planInstall({ mode, target, files, contents, oldLock, oldFiles, force }) {
  // A lock entry counts as owned only when the old commit really shipped it (F3-D1).
  const shipped = new Set(Array.isArray(oldFiles) ? oldFiles : []);
  const locked = new Set((oldLock && Array.isArray(oldLock.files) ? oldLock.files : []).filter(p => shipped.has(p) && allowed(p)));
  const next = files.filter(allowed);
  const nextSet = new Set(next);
  const writes = [], conflicts = [], deletes = [];
  for (const p of next) {
    const abs = join(target, p);
    const buf = contents[p];
    if (!Buffer.isBuffer(buf)) throw new Error('no contents for ' + p);
    if (sameFile(abs, buf)) continue;
    const owned = mode === 'sync' && locked.has(p);
    if (existsSync(abs) && !owned && !force) conflicts.push(p);
    else writes.push(p);
  }
  for (const p of locked) if (!nextSet.has(p) && existsSync(join(target, p))) deletes.push(p);
  const symlinks = [...new Set([...writes, ...deletes, LOCK].map(p => symlinkIn(target, p)).filter(Boolean))].sort();
  return { writes, deletes: deletes.sort(), conflicts, symlinks };
}
