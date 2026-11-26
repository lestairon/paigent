import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const CLI = join(HERE, '..', 'validate-plan.mjs')
const GOOD = join(HERE, 'fixtures', 'rules', 'spec-good.md')
const BAD = join(HERE, 'fixtures', 'rules', 'spec-bad.md')
const PIPELINE = join(HERE, '..', '..', '..', 'docs', 'superpowers', 'specs', '2026-11-24-pipeline-from-studies-design.md')

const run = (argv) => {
  const r = spawnSync(process.execPath, [CLI, ...argv], { encoding: 'utf8' })
  return { code: r.status, out: r.stdout, err: r.stderr }
}

test('--rules on spec-bad.md: exit 1, one line per check id', () => {
  const r = run(['--rules', BAD])
  assert.equal(r.code, 1)
  const lines = r.out.trimEnd().split('\n')
  assert.deepEqual(lines.map((l) => /^- ✗ (\S+) — /.exec(l)?.[1]), ['rule-format', 'rule-stage', 'rule-id', 'rule-quote'])
})

test('--rules on spec-good.md and on the real pipeline spec: exit 0, no output', () => {
  for (const p of [GOOD, PIPELINE]) {
    const r = run(['--rules', p])
    assert.equal(r.code, 0, p)
    assert.equal(r.out, '', p)
  }
})

test('--rules usage errors exit 2', () => {
  for (const argv of [['--rules'], ['--rules', 'a.md', '--split', 'b.md'], ['plan.md', '--rules', 'a.md'], ['--rules', 'a.md', 'plan.md'], ['--rules', 'a.md', '--rules', 'b.md']]) {
    const r = run(argv)
    assert.equal(r.code, 2, argv.join(' '))
    assert.match(r.err, /^usage: validate-plan\.mjs/, argv.join(' '))
  }
})

test('--rules on a missing file: exit 2, cannot read', () => {
  const r = run(['--rules', join(HERE, 'fixtures', 'rules', 'no-such-spec.md')])
  assert.equal(r.code, 2)
  assert.equal(r.out, '')
  assert.match(r.err, /^validate-plan: cannot read /)
})
