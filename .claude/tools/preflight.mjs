#!/usr/bin/env node
// preflight: checks the dev-pipeline configuration (CLAUDE.md, links, skills,
// agents, rules, hook scripts) against the repo, and runs backlog-check.mjs
// --check, so a stale reference is found before a session relies on it.
//   preflight.mjs [--quiet] [--exit-zero] [--root <dir>]
//   --quiet      print nothing when clean
//   --exit-zero  exit 0 even with findings (a skill's `!` injection line, so
//                the findings reach the model instead of failing the load)
//   --root D     act on D instead of this repo (tests)
// Prints `- ✗ <file>: <rule> — <message>` per finding. Exit 1 on findings
// (0 with --exit-zero), 0 otherwise, 2 on a usage error. Reads only; never writes. The rules live in
// lib/preflight-rules.mjs.
// Agents: only the framework's shipped agents are checked, named by the install
// lock .claude/framework.lock.json, else by the manifest .claude/framework.json,
// else all (lib/preflight-agents.mjs); a project's own agents are not checked, and
// a shipped agent absent on disk is a `missing-agent` finding.

import { spawnSync } from 'node:child_process'
import { accessSync, constants, existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkConfig } from './lib/preflight-rules.mjs'
import { shippedAgents } from './lib/preflight-agents.mjs'
import { DEFAULT_PATHS, artifactPaths } from '../core/lib/artifact-paths.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const USAGE = 'usage: preflight.mjs [--quiet] [--exit-zero] [--root <dir>]\n'

function parseArgs(argv) {
  const opts = { quiet: false, exitZero: false, root: join(HERE, '..', '..') }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--quiet') opts.quiet = true
    else if (a === '--exit-zero') opts.exitZero = true
    else if (a === '--root' && argv[i + 1] !== undefined) opts.root = argv[++i]
    else return null
  }
  return opts
}

function listDir(root, rel) {
  try {
    return readdirSync(join(root, rel)).sort()
  } catch {
    return []
  }
}

function readJson(root, rel) {
  try {
    return JSON.parse(readFileSync(join(root, rel), 'utf8'))
  } catch {
    return null // absent or unreadable: treated as absent
  }
}

function agentSelection(root) {
  const agentFiles = listDir(root, '.claude/agents').filter((f) => f.endsWith('.md')).map((f) => `.claude/agents/${f}`)
  return shippedAgents({ lock: readJson(root, '.claude/framework.lock.json'), manifest: readJson(root, '.claude/framework.json'), agentFiles })
}

// Repo-relative paths of every file the rules read, in a stable order.
function filePaths(root, agents) {
  const paths = ['CLAUDE.md', '.claude/links.md']
  for (const d of listDir(root, '.claude/skills')) paths.push(`.claude/skills/${d}/SKILL.md`)
  paths.push(...agents)
  for (const f of listDir(root, '.claude/rules')) if (f.endsWith('.md')) paths.push(`.claude/rules/${f}`)
  paths.push('.claude/settings.json')
  return paths
}

function loadFiles(root, agents) {
  const files = []
  for (const path of filePaths(root, agents)) {
    try {
      files.push({ path, text: readFileSync(join(root, path), 'utf8') })
    } catch {
      // absent (or a skill directory without SKILL.md): nothing to check
    }
  }
  return files
}

const executable = (p) => {
  try {
    accessSync(p, constants.X_OK)
    return true
  } catch {
    return false
  }
}

// The ✗ lines of backlog-check --check, only where the repo has a backlog.
// --check never writes; the no-flag mode would rewrite the index.
function backlogLines(root) {
  if (!existsSync(join(root, '.claude', 'backlog', 'items'))) return []
  const r = spawnSync(process.execPath, [join(HERE, 'backlog-check.mjs'), '--check', '--root', root], { encoding: 'utf8', timeout: 2500 })
  // a timeout or a failed spawn degrades quietly: no output, no finding
  if (r.error || r.status === null) return []
  const lines = (r.stdout ?? '').split('\n').filter((l) => l.startsWith('- ✗ '))
  if (lines.length === 0 && r.status !== 0) {
    return [`- ✗ .claude/backlog: backlog-check — exited ${r.status ?? 'abnormally'} without a finding${(r.stderr ?? '').trim() ? `: ${r.stderr.trim().split('\n')[0]}` : ''}`]
  }
  return lines
}

// A broken .claude/paths.json is not preflight's to report here: defaults.
function configuredPaths(root) {
  try {
    return artifactPaths(root)
  } catch {
    return DEFAULT_PATHS
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (!opts) {
    process.stderr.write(USAGE)
    return 2
  }
  const agents = agentSelection(opts.root)
  const findings = checkConfig({
    files: loadFiles(opts.root, agents.check),
    exists: (p) => existsSync(join(opts.root, p)),
    isExecutable: (p) => executable(join(opts.root, p)),
    paths: configuredPaths(opts.root),
  })
  const lines = [...findings.map((f) => `- ✗ ${f.file}: ${f.rule} — ${f.message}`), ...agents.missing.map((p) => `- ✗ ${p}: missing-agent — shipped agent \`${p}\` does not exist`), ...backlogLines(opts.root)]
  if (lines.length > 0) process.stdout.write(`${lines.join('\n')}\n`)
  else if (!opts.quiet) process.stdout.write('preflight: configuration matches the repo\n')
  return lines.length === 0 || opts.exitZero ? 0 : 1
}

process.exitCode = main()
