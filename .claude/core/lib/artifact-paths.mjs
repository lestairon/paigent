// The project's artifact directories (plans, specs, ledger), read from
// .claude/paths.json. Every key is optional; an absent file or key keeps the default.
import { readFileSync, existsSync } from 'node:fs'
import { join, isAbsolute } from 'node:path'

export const DEFAULT_PATHS = Object.freeze({
  plans: 'docs/superpowers/plans',
  specs: 'docs/superpowers/specs',
  ledger: '.superpowers/sdd',
})
export const CONFIG_FILE = '.claude/paths.json'

function normalize(key, value) {
  if (typeof value !== 'string') return { error: `${key}: must be a string` }
  if (value.trim() === '') return { error: `${key}: must not be empty` }
  if (isAbsolute(value) || /^[A-Za-z]:[\\/]/.test(value)) return { error: `${key}: must be repo-relative, got an absolute path` }
  let p = value.replace(/\\/g, '/')
  while (p.startsWith('./')) p = p.slice(2)
  p = p.replace(/\/+$/, '').replace(/\/{2,}/g, '/')
  const segs = p.split('/')
  if (segs.includes('..')) return { error: `${key}: must not contain a '..' segment` }
  const kept = segs.filter((s) => s !== '.')
  if (kept.length === 0 || kept.some((s) => s === '')) return { error: `${key}: must not be empty` }
  return { path: kept.join('/') }
}

export function parseArtifactPaths(text) {
  if (text === null || text === undefined) return { ok: true, paths: { ...DEFAULT_PATHS } }
  let data
  try { data = JSON.parse(text) } catch (e) { return { ok: false, error: `malformed JSON: ${e.message}` } }
  if (data === null || typeof data !== 'object' || Array.isArray(data)) return { ok: false, error: 'must be a JSON object' }
  const paths = { ...DEFAULT_PATHS }
  for (const key of Object.keys(data)) {
    if (!Object.hasOwn(DEFAULT_PATHS, key)) return { ok: false, error: `${key}: unknown key (known: ${Object.keys(DEFAULT_PATHS).join(', ')})` }
    const r = normalize(key, data[key])
    if (r.error) return { ok: false, error: r.error }
    paths[key] = r.path
  }
  return { ok: true, paths }
}

export function artifactPaths(root) {
  const file = join(root, CONFIG_FILE)
  const r = parseArtifactPaths(existsSync(file) ? readFileSync(file, 'utf8') : null)
  if (!r.ok) throw new Error(`${file}: ${r.error}`)
  return r.paths
}
