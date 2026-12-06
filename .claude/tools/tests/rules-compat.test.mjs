import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseSpecRules } from '../../core/lib/spec-rules.mjs'

// S29 §3 and §6.8: the nine new checks are additive. Every real plan, proposal and
// spec of this tree passes them unedited.
const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..', '..', '..')
const CLI = join(ROOT, '.claude', 'tools', 'validate-plan.mjs')
// Fixture plans (F2): copied unchanged from agent-world at tag framework-extraction-point,
// docs/superpowers/plans/2026-11-26-rules-in-specs-and-plans.md and
// docs/superpowers/plans/2026-11-24-pipeline-from-studies-split.md.
const PLANS = join(HERE, 'fixtures', 'rules-compat', 'plans')
const SPECS = join(ROOT, 'docs', 'superpowers', 'specs')
const PIPELINE = '2026-11-24-pipeline-from-studies-design.md'

const NEW = ['rule-format', 'rule-stage', 'rule-id', 'rule-quote', 'trace-missing', 'trace-task', 'trace-unknown', 'trace-untraced', 'reading-id']

const mdFiles = (dir) => readdirSync(dir).filter((f) => f.endsWith('.md')).sort()
const plans = mdFiles(PLANS).filter((f) => !f.endsWith('-split.md'))
const proposals = mdFiles(PLANS).filter((f) => f.endsWith('-split.md'))
const specs = mdFiles(SPECS)

const run = (argv) => {
  const r = spawnSync(process.execPath, [CLI, ...argv], { encoding: 'utf8' })
  return { code: r.status, out: r.stdout, err: r.stderr }
}

const newFindings = (out) =>
  out.split('\n').filter((l) => NEW.some((id) => l.startsWith(`- ✗ ${id} `)))

test('the globs find at least one plan, one proposal and one spec', () => {
  assert.ok(plans.length >= 1, 'plans')
  assert.ok(proposals.length >= 1, 'proposals')
  assert.ok(specs.length >= 1, 'specs')
})

test('every plan gives no rule, trace or reading finding', () => {
  for (const f of plans) {
    const r = run([join(PLANS, f), '--root', ROOT])
    assert.ok(r.code === 0 || r.code === 1, `${f}: exit ${r.code} ${r.err}`)
    assert.deepEqual(newFindings(r.out), [], f)
  }
})

test('every split proposal gives no rule, trace or reading finding', () => {
  for (const f of proposals) {
    const r = run([join(PLANS, f), '--split', '--root', ROOT])
    assert.ok(r.code === 0 || r.code === 1, `${f}: exit ${r.code} ${r.err}`)
    assert.deepEqual(newFindings(r.out), [], f)
  }
})

test('--rules on every spec exits 0 with no output', () => {
  for (const f of specs) {
    const r = run(['--rules', join(SPECS, f)])
    assert.equal(r.code, 0, f)
    assert.equal(r.out, '', f)
  }
})

test('the pipeline spec has the fenced example only: no rules block', () => {
  assert.ok(specs.includes(PIPELINE), 'the pipeline spec is in the specs directory')
  const text = readFileSync(join(SPECS, PIPELINE), 'utf8')
  assert.ok(text.includes('#### Rules'), 'the fenced example is present')
  assert.equal(parseSpecRules(text).blocks.length, 0)
})
