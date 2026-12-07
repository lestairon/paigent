import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DEFAULT_PATHS, CONFIG_FILE, parseArtifactPaths, artifactPaths } from '../lib/artifact-paths.mjs'

const D = { plans: 'docs/superpowers/plans', specs: 'docs/superpowers/specs', ledger: '.superpowers/sdd' }

test('defaults are today\'s directories and frozen', () => {
  assert.deepEqual({ ...DEFAULT_PATHS }, D)
  assert.ok(Object.isFrozen(DEFAULT_PATHS))
  assert.equal(CONFIG_FILE, '.claude/paths.json')
})
test('absent file and {} give defaults', () => {
  assert.deepEqual(parseArtifactPaths(null), { ok: true, paths: D })
  assert.deepEqual(parseArtifactPaths('{}'), { ok: true, paths: D })
})
test('one key replaced, others default', () => {
  assert.deepEqual(parseArtifactPaths('{"ledger":"work/ledger"}'), { ok: true, paths: { ...D, ledger: 'work/ledger' } })
})
test('trailing slash and ./ stripped', () => {
  assert.equal(parseArtifactPaths('{"plans":"./p/plans/"}').paths.plans, 'p/plans')
  assert.equal(parseArtifactPaths('{"specs":"s//"}').paths.specs, 's')
})
for (const [name, json, key] of [
  ['absolute path', '{"plans":"/abs/plans"}', 'plans'],
  ['.. segment', '{"specs":"docs/../x"}', 'specs'],
  ['leading ..', '{"ledger":"../out"}', 'ledger'],
  ['empty string', '{"ledger":""}', 'ledger'],
  ['only ./', '{"ledger":"./"}', 'ledger'],
  ['non-string', '{"plans":3}', 'plans'],
  ['unknown key', '{"plan":"x"}', 'plan'],
]) {
  test('rejects ' + name, () => {
    const r = parseArtifactPaths(json)
    assert.equal(r.ok, false)
    assert.match(r.error, new RegExp('^' + key + ':'))
  })
}
test('rejects malformed JSON and non-objects', () => {
  const r = parseArtifactPaths('{plans')
  assert.equal(r.ok, false)
  assert.match(r.error, /malformed JSON/)
  assert.equal(parseArtifactPaths('[]').ok, false)
  assert.equal(parseArtifactPaths('null').ok, false)
})
test('artifactPaths reads <root>/.claude/paths.json', () => {
  const root = mkdtempSync(join(tmpdir(), 'artifact-paths-'))
  try {
    assert.deepEqual(artifactPaths(root), D)
    mkdirSync(join(root, '.claude'))
    writeFileSync(join(root, CONFIG_FILE), '{"plans":"plans/","ledger":"ledger"}')
    assert.deepEqual(artifactPaths(root), { ...D, plans: 'plans', ledger: 'ledger' })
    writeFileSync(join(root, CONFIG_FILE), '{"specs":"/x"}')
    assert.throws(() => artifactPaths(root), (e) => e instanceof Error && e.message.includes(join(root, CONFIG_FILE)) && e.message.includes('specs'))
  } finally { rmSync(root, { recursive: true, force: true }) }
})
