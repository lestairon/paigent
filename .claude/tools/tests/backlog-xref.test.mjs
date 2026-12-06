import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { refsIn, splitRef } from '../../core/lib/backlog-xref.mjs'
import { checkItems } from '../../core/lib/backlog-rules.mjs'
import { parseItem } from '../../core/lib/backlog-parse.mjs'

const CHECK = join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-check.mjs')

const itemText = (id, { depends, evidence = 'plain note' } = {}) =>
  ['---', `id: ${id}`, `title: "t ${id}"`, 'kind: step', 'status: planned', 'order: 10',
    ...(depends ? [`depends: [${depends.join(', ')}]`] : []), '---', '## Evidence', `- 2026-12-06 — ${evidence}`, ''].join('\n')
const item = (id, opts) => parseItem(itemText(id, opts), `.claude/backlog/items/${id}.md`)
const facts = (sibling) => ({ exists: () => true, onMain: () => null, ...(sibling === undefined ? {} : { sibling }) })
const rules = (fs) => fs.map((f) => `${f.rule}:${f.level ?? 'error'}`)

test('refsIn finds tokens and skips colon-space, URLs and link targets', () => {
  assert.deepEqual(refsIn('see agent-world:S90 and agent-world:S90'), [{ repo: 'agent-world', id: 'S90' }])
  assert.deepEqual(refsIn('(agent-world: docs/x.md) https://a.b/c'), [])
  assert.deepEqual(refsIn('[x](agent-world:S1)'), [])
  assert.deepEqual(splitRef('research:R2'), { repo: 'research', id: 'R2' })
  assert.equal(splitRef('F2'), null)
})

for (const where of ['depends', 'evidence']) {
  const its = () => [item('F1', where === 'depends' ? { depends: ['agent-world:S90'] } : { evidence: 'tracks agent-world:S90' })]
  test(`${where}: absent sibling is a warning`, () => {
    assert.deepEqual(rules(checkItems(its(), facts(() => null))), ['xref-unchecked:warning'])
    assert.deepEqual(rules(checkItems(its(), facts())), ['xref-unchecked:warning'])
  })
  test(`${where}: sibling lacking the id is xref-unknown`, () => {
    assert.deepEqual(rules(checkItems(its(), facts(() => [item('S1')]))), ['xref-unknown:error'])
  })
  test(`${where}: sibling with the id is fine`, () => {
    assert.deepEqual(checkItems(its(), facts(() => [item('S90')])), [])
  })
}

test("a 'self' reference gives one finding in depends and evidence", () => {
  const sib = (r) => (r === 'agent-pipeline' ? 'self' : null)
  const msg = 'agent-pipeline:F99 is not an item in agent-pipeline (this repo)'
  assert.deepEqual(checkItems([item('F1', { depends: ['agent-pipeline:F99'] })], facts(sib)), [{ id: 'F1', rule: 'xref-unknown', message: msg }])
  assert.deepEqual(checkItems([item('F1', { evidence: 'tracks agent-pipeline:F99' })], facts(sib)), [{ id: 'F1', rule: 'xref-unknown', message: msg }])
  assert.deepEqual(rules(checkItems([item('F1', { depends: ['agent-pipeline:F1'] })], facts(sib))), ['self-dependency:error'])
  assert.deepEqual(rules(checkItems([item('F1', { depends: ['F99'] })], facts(sib))), ['unknown-dependency:error'])
  assert.deepEqual(checkItems([item('F1', { depends: ['agent-pipeline:F2'] }), item('F2')], facts(sib)), [])
})

function tree({ sibling, worktree = false } = {}) {
  const parent = mkdtempSync(join(tmpdir(), 'xref-'))
  const main = join(parent, 'agent-pipeline')
  let root = main
  if (worktree) {
    root = join(main, '.worktrees', 'x')
    mkdirSync(join(main, '.git', 'worktrees', 'x'), { recursive: true })
    writeFileSync(join(main, '.git', 'worktrees', 'x', 'commondir'), '../..\n')
    mkdirSync(root, { recursive: true })
    writeFileSync(join(root, '.git'), `gitdir: ${join(main, '.git', 'worktrees', 'x')}\n`)
  }
  mkdirSync(join(root, '.claude', 'backlog', 'items'), { recursive: true })
  writeFileSync(join(root, '.claude', 'backlog', 'items', 'F1.md'), itemText('F1', { depends: ['agent-world:S90'] }))
  if (sibling) {
    const dir = join(parent, 'agent-world', '.claude', 'backlog', 'items')
    mkdirSync(dir, { recursive: true })
    for (const id of sibling) writeFileSync(join(dir, `${id}.md`), itemText(id))
  }
  spawnSync(process.execPath, [CHECK, '--root', root]) // writes the index
  return root
}
const run = (root, flag = '--check') => spawnSync(process.execPath, [CHECK, flag, '--root', root], { encoding: 'utf8' })

test('CLI: absent sibling warns and exits 0', () => {
  const r = run(tree())
  assert.equal(r.status, 0, r.stdout)
  assert.match(r.stdout, /- ! F1: xref-unchecked/)
})
test('CLI: sibling without the id exits 1', () => {
  const r = run(tree({ sibling: ['S1'] }))
  assert.equal(r.status, 1, r.stdout)
  assert.match(r.stdout, /xref-unknown/)
})
test('CLI: sibling with the id gives no finding', () => {
  const r = run(tree({ sibling: ['S90'] }))
  assert.equal(r.status, 0, r.stdout)
  assert.doesNotMatch(r.stdout, /xref/)
})
test('CLI: a worktree root finds the sibling beside the main checkout', () => {
  const r = run(tree({ sibling: ['S1'], worktree: true }))
  assert.equal(r.status, 1, r.stdout)
  assert.match(r.stdout, /xref-unknown/)
})
test('CLI: --summary shows a warnings line and exits 0', () => {
  const r = run(tree(), '--summary')
  assert.equal(r.status, 0)
  assert.match(r.stdout, /warnings: 1/)
})
