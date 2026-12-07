// Pure checks of the dev-pipeline configuration against the repo.
//
// checkConfig({ files, exists, isExecutable? }) → [{ file, rule, message }]
//   files         [{ path, text }]: repo-relative path with forward slashes
//   exists(path)  true when the repo-relative path exists
//   isExecutable  optional; used for hook scripts run directly (not via bash)
//   paths         optional { plans, specs, ledger } (artifactPaths); a path or
//                 rule glob under a default root configured elsewhere is
//                 satisfied when the configured root exists
// Rules: missing-path, unknown-agent, bad-frontmatter, rule-without-paths,
// hook-not-found.

import { DEFAULT_PATHS } from '../../core/lib/artifact-paths.mjs'

// Agent types Claude Code provides itself; no .claude/agents file is needed.
const MODEL_NAMES = new Set(['fable', 'opus', 'sonnet', 'haiku'])
const BUILT_IN_AGENTS = new Set(['Explore', 'Plan', 'general-purpose', 'claude', 'claude-code-guide', 'statusline-setup'])

const SETTINGS = '.claude/settings.json'
const isSkill = (p) => /^\.claude\/skills\/[^/]+\/SKILL\.md$/.test(p)
const isAgent = (p) => /^\.claude\/agents\/[^/]+\.md$/.test(p)
const isRule = (p) => /^\.claude\/rules\/[^/]+\.md$/.test(p)
const scansPaths = (p) => p === 'CLAUDE.md' || p === '.claude/links.md' || isSkill(p) || isAgent(p) || isRule(p)

const unquote = (s) => s.trim().replace(/^(["'])(.*)\1$/, '$2')

// Splits on commas that are not inside braces, so `src/{a,b}/**` stays whole.
function splitTopLevel(s) {
  const parts = []
  let depth = 0
  let start = 0
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '{') depth++
    else if (s[i] === '}') depth = Math.max(0, depth - 1)
    else if (s[i] === ',' && depth === 0) {
      parts.push(s.slice(start, i))
      start = i + 1
    }
  }
  parts.push(s.slice(start))
  return parts.map(unquote).filter((x) => x !== '')
}

// → { fields: Map<key, value>, lists: Map<key, string[]>, body } or null when
// the text has no frontmatter. Handles `key: value`, `key:` followed by
// `- item` lines (indented or not), and `key: [a, b]`; that is all the
// pipeline's files use. A scalar value is also its own one-item list.
function parseFrontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text)
  if (!m) return null
  const fields = new Map()
  const lists = new Map()
  let current = null
  for (const line of m[1].split(/\r?\n/)) {
    const item = /^\s*-\s+(.*)$/.exec(line)
    if (item && current !== null && fields.get(current) === '') {
      lists.get(current).push(unquote(item[1]))
      continue
    }
    const kv = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line)
    if (!kv) continue
    const [, key, value] = kv
    const v = value.trim()
    fields.set(key, v)
    current = key
    const inline = /^\[(.*)\]$/.exec(v)
    if (inline) lists.set(key, splitTopLevel(inline[1]))
    else lists.set(key, v === '' || /^[>|][+-]?$/.test(v) ? [] : [unquote(v)])
  }
  return { fields, lists, body: text.slice(m[0].length) }
}

// A backticked word is a repo path when it has a `/`, no `<`, `*` or
// `$`, and its first segment is an existing top-level entry. A trailing
// `:line` suffixes, a `#anchor`, a trailing `/` and a leading `./` are not part of
// the path; `../` paths and `path::symbol` are not repo paths.
//
// A backticked command (it has spaces) is checked word by word, after a
// leading `${CLAUDE_PROJECT_DIR}/` or `$CLAUDE_PROJECT_DIR/` is stripped from
// each word, so `node ${CLAUDE_PROJECT_DIR}/.claude/tools/x.mjs --check`
// checks `.claude/tools/x.mjs`.
function candidatePaths(text) {
  const out = []
  for (const m of text.matchAll(/`([^`\n]+)`/g)) {
    for (const word of m[1].trim().split(/\s+/)) {
      const s = word
        .replace(/^\$\{CLAUDE_PROJECT_DIR\}\/|^\$CLAUDE_PROJECT_DIR\//, '')
        .replace(/^\.\//, '')
        .replace(/#.*$/, '')
        .replace(/(?::\d+(?:-\d+)?)+$/, '')
      if (!s.includes('/') || /[<*$]/.test(s) || s.includes('::') || s.startsWith('../')) continue
      out.push(s.replace(/\/+$/, ''))
    }
  }
  return out
}

// With configured artifact paths ({ plans, specs, ledger }), a path under a
// default root that is configured elsewhere maps onto the configured root
// when that one exists; → the mapped path, or null when nothing maps.
function relocate(p, exists, paths) {
  if (!paths) return null
  for (const key of Object.keys(DEFAULT_PATHS)) {
    const def = DEFAULT_PATHS[key]
    const conf = paths[key]
    if (typeof conf !== 'string' || conf === def || !exists(conf)) continue
    if (p === def || p.startsWith(def + '/')) return conf + p.slice(def.length)
  }
  return null
}

function missingPaths(file, exists, paths) {
  const findings = []
  const seen = new Set()
  for (const p of candidatePaths(file.text)) {
    if (seen.has(p)) continue
    seen.add(p)
    const first = p.split('/')[0]
    if (first === '' || !exists(first)) continue
    if (relocate(p, exists, paths) !== null) continue
    if (!exists(p)) findings.push({ file: file.path, rule: 'missing-path', message: `\`${p}\` does not exist` })
  }
  return findings
}

function unknownAgents(file, exists) {
  const names = []
  for (const m of file.text.matchAll(/^[ \t]*agent:[ \t]*["']?([\w-]+)["']?[ \t]*$/gm)) names.push(m[1])
  for (const m of file.text.matchAll(/\bspawn\s+`([\w-]+)`/gi)) names.push(m[1])
  const findings = []
  for (const name of new Set(names)) {
    if (BUILT_IN_AGENTS.has(name) || MODEL_NAMES.has(name.toLowerCase()) || exists(`.claude/agents/${name}.md`)) continue
    findings.push({ file: file.path, rule: 'unknown-agent', message: `names agent \`${name}\` but .claude/agents/${name}.md does not exist` })
  }
  return findings
}

function frontmatterFindings(file) {
  const fm = parseFrontmatter(file.text)
  const kind = isSkill(file.path) ? 'skill' : 'agent'
  const required = kind === 'skill' ? ['name', 'description'] : ['name', 'description', 'tools']
  const bad = (message) => ({ file: file.path, rule: 'bad-frontmatter', message })
  if (!fm) return [bad(`${kind} has no frontmatter; needs ${required.join(', ')}`)]
  const missing = required.filter((k) => !fm.fields.has(k))
  const findings = missing.length > 0 ? [bad(`${kind} frontmatter lacks ${missing.join(', ')}`)] : []
  if (kind === 'agent' && !/^[ \t]*output-contract:/m.test(fm.body)) findings.push(bad('agent body has no `output-contract:` line'))
  return findings
}

// The directory a glob needs to exist: its leading segments free of glob
// characters. A glob with no glob characters at all names a file or a
// directory, so its parent must exist (or itself, with a trailing slash).
function literalPrefix(glob) {
  const segs = glob.replace(/^\.\//, '').split('/')
  const lit = []
  for (const s of segs) {
    if (/[*?[\]{}]/.test(s)) return lit.join('/')
    lit.push(s)
  }
  if (lit[lit.length - 1] === '') lit.pop()
  else lit.pop()
  return lit.join('/')
}

function ruleFindings(file, exists, paths) {
  const bad = (message) => ({ file: file.path, rule: 'rule-without-paths', message })
  const fm = parseFrontmatter(file.text)
  const globs = fm?.lists.get('paths') ?? []
  if (globs.length === 0) return [bad('rule has no `paths:` frontmatter list')]
  const findings = []
  for (const g of globs) {
    const prefix = literalPrefix(g)
    if (prefix !== '' && relocate(prefix, exists, paths) !== null) continue
    if (prefix !== '' && !exists(prefix)) findings.push(bad(`glob \`${g}\` points into \`${prefix}\`, which does not exist`))
  }
  return findings
}

function* hookCommands(node) {
  if (Array.isArray(node)) for (const n of node) yield* hookCommands(n)
  else if (node && typeof node === 'object') {
    if (typeof node.command === 'string') yield node.command
    for (const v of Object.values(node)) if (typeof v === 'object') yield* hookCommands(v)
  }
}

function hookFindings(file, exists, isExecutable) {
  const bad = (message) => ({ file: file.path, rule: 'hook-not-found', message })
  let json
  try {
    json = JSON.parse(file.text)
  } catch (e) {
    return [bad(`settings.json is not valid JSON: ${e instanceof Error ? e.message : String(e)}`)]
  }
  const findings = []
  const seen = new Set()
  for (const command of hookCommands(json.hooks ?? {})) {
    for (const m of command.matchAll(/(?:\$\{?CLAUDE_PROJECT_DIR\}?["']?\/|(?<![\w./-]))(\.claude\/[^\s"'|;&)]+)/g)) {
      const path = m[1]
      if (seen.has(`${command}\0${path}`)) continue
      seen.add(`${command}\0${path}`)
      if (!exists(path)) {
        findings.push(bad(`hook script \`${path}\` does not exist`))
        continue
      }
      // `bash script` and `node script` need no executable bit; a script run
      // directly does.
      const before = command.slice(0, m.index).replace(/["']$/, '')
      const interpreted = /(?:^|[\s;&|(])(?:bash|sh|zsh|node)\s+(?:-[\w-]+\s+)*$/.test(before)
      if (!interpreted && isExecutable && !isExecutable(path)) findings.push(bad(`hook script \`${path}\` is run directly but is not executable`))
    }
  }
  return findings
}

export function checkConfig({ files, exists, isExecutable, paths }) {
  const findings = []
  for (const file of files) {
    if (scansPaths(file.path)) findings.push(...missingPaths(file, exists, paths))
    if (isSkill(file.path)) findings.push(...unknownAgents(file, exists))
    if (isSkill(file.path) || isAgent(file.path)) findings.push(...frontmatterFindings(file))
    if (isRule(file.path)) findings.push(...ruleFindings(file, exists, paths))
    if (file.path === SETTINGS) findings.push(...hookFindings(file, exists, isExecutable))
  }
  return findings
}
