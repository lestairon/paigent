import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { splitPrompt, sharedLines, harnessSyntaxHits } from '../lib/harness-fragment.mjs'
import { DEFAULT_PATHS } from '../../core/lib/artifact-paths.mjs'
import { ROLES, TIERS, DEFAULT_MODELS, SOURCES, openCodeFiles } from '../lib/opencode-adapter.mjs'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const read = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : null)
const gen = (opts = {}) => openCodeFiles({ read, paths: DEFAULT_PATHS, ...opts })
const agentOut = (r, t) => '.opencode/agents/' + r + '-' + t + '.md'

const EXPECTED = [
  ...['planner', 'implementer', 'reviewer', 'saboteur'].flatMap((r) => ['opus', 'sonnet'].map((t) => agentOut(r, t))),
  '.opencode/commands/step.md',
  '.opencode/plugins/pipeline.js',
]

// The ordered permission rules, parsed back out of the frontmatter text.
function rules(text) {
  const fm = splitPrompt(text).lines.filter((l) => l.where === 'frontmatter').map((l) => l.text).join('\n')
  const re = /^  - action: (\S+)\n    resource: "([^"]*)"\n    effect: (\S+)$/gm
  return [...fm.matchAll(re)].map((m) => m[1] + ' ' + m[2] + ' ' + m[3])
}

test('exactly the ten output paths, no errors', () => {
  const { files, errors } = gen()
  assert.deepEqual(errors, [])
  assert.deepEqual(Object.keys(files).sort(), [...EXPECTED].sort())
  assert.deepEqual(ROLES, ['planner', 'implementer', 'reviewer', 'saboteur'])
  assert.deepEqual(TIERS, ['opus', 'sonnet'])
})

test('each agent body is the source with only the frontmatter and the fragment block swapped', () => {
  const { files } = gen()
  for (const r of ROLES) {
    const src = read(SOURCES.agent(r))
    const s = splitPrompt(src)
    const srcFm = s.lines.filter((l) => l.where === 'frontmatter').map((l) => l.text)
    const srcFrag = s.fragments.find((f) => f.harness === 'claude-code')
    const srcFragLines = src.split('\n').slice(srcFrag.from - 1, srcFrag.to)
    for (const t of TIERS) {
      const out = files[agentOut(r, t)]
      const g = splitPrompt(out)
      assert.deepEqual(g.errors, [], r + '-' + t)
      const fmLen = g.lines.filter((l) => l.where === 'frontmatter').length
      const frag = g.fragments.find((f) => f.harness === 'opencode')
      const raw = out.split('\n')
      // put the source frontmatter and claude-code block back: the result is the source, whole
      const back = [...srcFm, ...raw.slice(fmLen, frag.from - 1), ...srcFragLines, ...raw.slice(frag.to)].join('\n')
      assert.equal(back, src, r + '-' + t)
      assert.deepEqual(sharedLines(out).map((l) => l.text), sharedLines(src).map((l) => l.text), r + '-' + t)
      assert.ok(out.endsWith('\n') === src.endsWith('\n'), r + '-' + t + ' trailing newline')
    }
  }
})

test('each agent carries the Task 1 fragment as its one opencode fragment and no harness syntax', () => {
  const { files } = gen()
  for (const r of ROLES) {
    const fragment = read(SOURCES.fragment(r)).replace(/\n+$/, '')
    for (const t of TIERS) {
      const out = files[agentOut(r, t)]
      const s = splitPrompt(out)
      assert.equal(s.fragments.length, 1, r + '-' + t)
      assert.equal(s.fragments[0].harness, 'opencode')
      assert.equal(s.fragments[0].text, '\n' + fragment + '\n', r + '-' + t)
      const lines = s.lines.filter((l) => l.where !== 'frontmatter')
      assert.ok(lines.some((l) => l.where === 'fragment') && lines.some((l) => l.where === 'shared'))
      assert.deepEqual(harnessSyntaxHits(lines), [], r + '-' + t)
    }
  }
})

const wt = (d) => ['edit ' + d + '/** allow', 'edit .worktrees/*/' + d + '/** allow']

test('permissions per role: deny first, then only the allowed directories; no subagents', () => {
  const { files } = gen()
  const { plans, ledger } = DEFAULT_PATHS
  const want = {
    planner: ['edit * deny', ...wt(plans), ...wt(ledger), 'bash * deny', 'subagent * deny'],
    reviewer: ['edit * deny', ...wt(ledger), 'subagent * deny'],
    implementer: ['edit * allow', 'subagent * deny'],
    saboteur: ['edit * deny', 'subagent * deny'],
  }
  for (const r of ROLES) {
    for (const t of TIERS) assert.deepEqual(rules(files[agentOut(r, t)]), want[r], r + '-' + t)
  }
  for (const t of TIERS) assert.ok(!rules(files[agentOut('saboteur', t)]).some((x) => x.startsWith('edit ') && x.endsWith(' allow')))
})

test('frontmatter: source description, subagent mode, tier model', () => {
  const { files } = gen()
  for (const r of ROLES) {
    const desc = read(SOURCES.agent(r)).split('\n').find((l) => l.startsWith('description:'))
    for (const t of TIERS) {
      const fm = splitPrompt(files[agentOut(r, t)]).lines.filter((l) => l.where === 'frontmatter').map((l) => l.text)
      assert.deepEqual(fm.slice(0, 5), ['---', desc, 'mode: subagent', 'model: ' + DEFAULT_MODELS[t], 'permissions:'], r + '-' + t)
    }
  }
})

test('non-default paths give globs under those directories', () => {
  const paths = { plans: 'work/plans', specs: 'work/specs', ledger: 'work/ledger' }
  const { files, errors } = gen({ paths })
  assert.deepEqual(errors, [])
  assert.deepEqual(rules(files[agentOut('planner', 'opus')]), ['edit * deny', ...wt('work/plans'), ...wt('work/ledger'), 'bash * deny', 'subagent * deny'])
  assert.deepEqual(rules(files[agentOut('reviewer', 'sonnet')]), ['edit * deny', ...wt('work/ledger'), 'subagent * deny'])
  for (const p of EXPECTED.filter((p) => p.startsWith('.opencode/agents/'))) {
    assert.ok(!files[p].includes('docs/superpowers/plans/**') && !files[p].includes('.superpowers/sdd/**'), p)
  }
})

test('a models override changes only its tier', () => {
  const { files } = gen({ models: { opus: 'x/y' } })
  for (const r of ROLES) {
    assert.ok(files[agentOut(r, 'opus')].split('\n').includes('model: x/y'), r)
    assert.ok(files[agentOut(r, 'sonnet')].split('\n').includes('model: ' + DEFAULT_MODELS.sonnet), r)
    assert.ok(!files[agentOut(r, 'sonnet')].includes('model: x/y'), r)
  }
})

test('the command and the plugin are their sources byte for byte', () => {
  const { files } = gen()
  assert.equal(files['.opencode/commands/step.md'], read(SOURCES.command))
  assert.equal(files['.opencode/plugins/pipeline.js'], read(SOURCES.plugin))
})

test('a missing source agent is an error naming it, and its files are not emitted', () => {
  const missing = SOURCES.agent('saboteur')
  const { files, errors } = openCodeFiles({ read: (p) => (p === missing ? null : read(p)), paths: DEFAULT_PATHS })
  assert.equal(errors.length, 1)
  assert.ok(errors[0].includes('.claude/agents/saboteur.md'), errors[0])
  assert.ok(!Object.keys(files).some((p) => p.includes('saboteur-')))
  assert.equal(Object.keys(files).length, 8)
})

test('an agent without exactly one claude-code fragment is an error, and its files are not emitted', () => {
  const p = SOURCES.agent('reviewer')
  const { files, errors } = openCodeFiles({ read: (q) => (q === p ? '---\ndescription: d\n---\nno fragment\n' : read(q)), paths: DEFAULT_PATHS })
  assert.equal(errors.length, 1)
  assert.ok(errors[0].startsWith(p + ':'), errors[0])
  assert.ok(!Object.keys(files).some((q) => q.includes('reviewer-')))
})
