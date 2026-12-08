// Builds the OpenCode adapter files from the shipped framework files: one
// agent per role and model tier (.opencode/agents/<role>-<tier>.md), the /step
// command and the plugin. Pure: no IO; the caller passes read(path) -> text | null.
//
// The agent frontmatter shape (mode: subagent, model: <provider/model>, an
// ordered permissions list of { action, resource, effect } where the last
// matching rule wins, edit rules gating file writes by path glob) comes from
// rows 2-4 of docs/studies/2026-12-07-harness-portability/matrix.md, read through
// a summarising fetch of OpenCode's docs. It is unverified until the trial log
// (docs/opencode-trial.md) records a live run; agentFrontmatter is the one place
// to change it.

import { splitPrompt, fragmentMarkers } from './harness-fragment.mjs'

export const ROLES = ['planner', 'implementer', 'reviewer', 'saboteur']
export const TIERS = ['opus', 'sonnet']
export const DEFAULT_MODELS = { opus: 'anthropic/claude-opus-4-5', sonnet: 'anthropic/claude-sonnet-4-5' }
export const SOURCES = {
  agent: (r) => '.claude/agents/' + r + '.md',
  fragment: (r) => '.claude/adapters/opencode/fragments/' + r + '.md',
  command: '.claude/adapters/opencode/commands/step.md',
  plugin: '.claude/adapters/opencode/plugins/pipeline.js',
}

const OUT = {
  agent: (r, t) => '.opencode/agents/' + r + '-' + t + '.md',
  command: '.opencode/commands/step.md',
  plugin: '.opencode/plugins/pipeline.js',
}

const rule = (action, resource, effect) => ({ action, resource, effect })

function editAllows(dirs) {
  const out = []
  for (const d of dirs) {
    out.push(rule('edit', d + '/**', 'allow'))
    out.push(rule('edit', '.worktrees/*/' + d + '/**', 'allow'))
  }
  return out
}

function roleRules(role, paths) {
  if (role === 'planner') {
    return [rule('edit', '*', 'deny'), ...editAllows([paths.plans, paths.ledger]), rule('bash', '*', 'deny'), rule('subagent', '*', 'deny')]
  }
  if (role === 'reviewer') return [rule('edit', '*', 'deny'), ...editAllows([paths.ledger]), rule('subagent', '*', 'deny')]
  if (role === 'implementer') return [rule('edit', '*', 'allow'), rule('subagent', '*', 'deny')]
  if (role === 'saboteur') return [rule('edit', '*', 'deny'), rule('subagent', '*', 'deny')]
  throw new Error('unknown role: ' + role)
}

// description: the source agent's raw "description: ..." line, copied as is.
export function agentFrontmatter(role, tier, { paths, models, description }) {
  const model = { ...DEFAULT_MODELS, ...(models ?? {}) }[tier]
  if (!model) throw new Error('unknown tier: ' + tier)
  const lines = ['---']
  if (description) lines.push(description)
  lines.push('mode: subagent', 'model: ' + model, 'permissions:')
  for (const r of roleRules(role, paths)) {
    lines.push('  - action: ' + r.action, '    resource: ' + JSON.stringify(r.resource), '    effect: ' + r.effect)
  }
  lines.push('---')
  return lines.join('\n')
}

// The source agent with its frontmatter dropped and its claude-code fragment
// swapped for the OpenCode one; returns { body } (the lines after the
// frontmatter, ending as the source ends) or { error }.
function swapFragment(path, text, fragment) {
  const split = splitPrompt(text)
  if (split.errors.length) return { error: path + ': ' + split.errors.join('; ') }
  const cc = split.fragments.filter((f) => f.harness === 'claude-code')
  if (cc.length !== 1) return { error: path + ': expected one claude-code fragment, found ' + cc.length }
  const desc = split.lines.find((l) => l.where === 'frontmatter' && l.text.startsWith('description:'))
  if (!desc) return { error: path + ': no description in the frontmatter' }
  const fmEnd = split.lines.filter((l) => l.where === 'frontmatter').length
  const raw = text.split('\n') // keeps a final '' when the text ends with a newline
  const { from, to } = cc[0]
  const m = fragmentMarkers('opencode')
  const block = [m.begin, '', fragment.replace(/\n+$/, ''), '', m.end]
  const body = [...raw.slice(fmEnd, from - 1), ...block, ...raw.slice(to)].join('\n')
  return { body, description: desc.text }
}

export function openCodeFiles({ read, paths, models }) {
  const files = {}
  const errors = []
  for (const role of ROLES) {
    const agentPath = SOURCES.agent(role)
    const fragPath = SOURCES.fragment(role)
    const agent = read(agentPath)
    const fragment = read(fragPath)
    if (agent == null) errors.push(agentPath + ': missing')
    if (fragment == null) errors.push(fragPath + ': missing')
    if (agent == null || fragment == null) continue
    const swapped = swapFragment(agentPath, agent, fragment)
    if (swapped.error) { errors.push(swapped.error); continue }
    for (const tier of TIERS) {
      const fm = agentFrontmatter(role, tier, { paths, models, description: swapped.description })
      files[OUT.agent(role, tier)] = fm + '\n' + swapped.body
    }
  }
  for (const key of ['command', 'plugin']) {
    const text = read(SOURCES[key])
    if (text == null) errors.push(SOURCES[key] + ': missing')
    else files[OUT[key]] = text
  }
  return { files, errors }
}
