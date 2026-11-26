// context-pack.mjs CLI against a fixture tree (S28, D7; plan 2026-11-26-read-ahead, Task 7).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { main, parseArgs } from '../context-pack.mjs'

const FIXTURE = fileURLToPath(new URL('./fixtures/context-pack/', import.meta.url))
const LINE = /^context-pack: .+ \(\d+ sections, 1 siblings\)$/

function copy() {
  const root = mkdtempSync(join(tmpdir(), 'context-pack-'))
  cpSync(FIXTURE, root, { recursive: true })
  return root
}

test('a child step gets a pack: exit 0, one line, the title and the sibling summary', () => {
  const dir = mkdtempSync(join(tmpdir(), 'context-pack-out-'))
  const out = join(dir, 'nested', 'S99.md')
  const r = main(['--item', 'S99', '--root', FIXTURE, '--out', out])
  assert.equal(r.code, 0, r.err)
  assert.match(r.out, LINE)
  assert.ok(r.out.startsWith('context-pack: ' + out + ' ('), r.out)
  assert.ok(!r.out.includes('\n'), 'one line')
  const text = readFileSync(out, 'utf8')
  assert.ok(text.startsWith('# Context pack: S99 (S90 P2)'), text.slice(0, 60))
  assert.ok(text.includes('did: built the first child thing'))
  assert.ok(text.includes('### S98: First child (S90 P1)'))
  assert.ok(text.includes('`a/one.mjs`'))
  assert.ok(!text.includes('S97'), 'an open sibling is not a closed sibling')
  assert.ok(r.out.includes('(2 sections, 1 siblings)'), r.out)
  rmSync(dir, { recursive: true, force: true })
})

test('the default --out is <root>/.superpowers/sdd/context-packs/<id>.md', () => {
  const root = copy()
  const r = main(['--item', 'S99', '--root', root])
  assert.equal(r.code, 0, r.err)
  const out = join(root, '.superpowers', 'sdd', 'context-packs', 'S99.md')
  assert.ok(existsSync(out))
  assert.equal(r.out, 'context-pack: ' + out + ' (2 sections, 1 siblings)')
  rmSync(root, { recursive: true, force: true })
})

test('an item without parent: gives exit 1 and one line', () => {
  const r = main(['--item', 'S90', '--root', FIXTURE, '--out', join(mkdtempSync(join(tmpdir(), 'cp-')), 'x.md')])
  assert.equal(r.code, 1)
  assert.equal(r.out, 'context-pack: none: S90 has no parent')
})

test('a parent without split: gives exit 1', () => {
  const root = copy()
  const f = join(root, '.claude/backlog/items/S90-umbrella.md')
  writeFileSync(f, readFileSync(f, 'utf8').replace('split: docs/split.md\n', ''))
  const r = main(['--item', 'S99', '--root', root])
  assert.equal(r.code, 1)
  assert.equal(r.out, 'context-pack: none: S90 has no split')
  rmSync(root, { recursive: true, force: true })
})

test('no part becoming the item gives exit 1 with the lib reason', () => {
  const root = copy()
  const f = join(root, 'docs/split.md')
  writeFileSync(f, readFileSync(f, 'utf8').replace('**Becomes:** S99', '**Becomes:** —'))
  const r = main(['--item', 'S99', '--root', root])
  assert.equal(r.code, 1)
  assert.equal(r.out, 'context-pack: none: no part becomes S99')
  rmSync(root, { recursive: true, force: true })
})

test('usage errors give exit 2 with the usage on stderr', () => {
  for (const argv of [['--item', 'S99', '--bogus', 'x'], ['--root', FIXTURE], ['--item'], ['--item', 'S1', '--root', FIXTURE]]) {
    const r = main(argv)
    assert.equal(r.code, 2, argv.join(' '))
    assert.ok(r.err.includes('usage: context-pack.mjs'), argv.join(' '))
    assert.equal(r.out, undefined)
  }
  assert.deepEqual(parseArgs(['--item', 'S99']), { opts: { item: 'S99' } })
})

test('an unreadable spec or proposal gives exit 2', () => {
  for (const f of ['docs/spec.md', 'docs/split.md']) {
    const root = copy()
    rmSync(join(root, f))
    const r = main(['--item', 'S99', '--root', root])
    assert.equal(r.code, 2, f)
    assert.ok(r.err.startsWith('unreadable'), r.err)
    rmSync(root, { recursive: true, force: true })
  }
})

test('siblings are closed items with the same parent, in order:, and a missing ledger reads not recorded', () => {
  const root = copy()
  writeFileSync(
    join(root, '.claude/backlog/items/S96-zeroth-child.md'),
    ['---', 'id: S96', 'title: "Zeroth child"', 'kind: step', 'status: closed', 'parent: S90', 'order: 0', 'plan: docs/plans/2026-11-20-zeroth.md', '---', ''].join('\n'),
  )
  writeFileSync(join(root, '.claude/backlog/items/S95-other.md'), ['---', 'id: S95', 'title: "Other parent"', 'kind: step', 'status: closed', 'parent: S80', 'order: 1', '---', ''].join('\n'))
  const out = join(root, 'pack.md')
  const r = main(['--item', 'S99', '--root', root, '--out', out])
  assert.equal(r.code, 0, r.err)
  assert.match(r.out, /\(2 sections, 2 siblings\)$/)
  const text = readFileSync(out, 'utf8')
  const a = text.indexOf('### S96: Zeroth child')
  const b = text.indexOf('### S98: First child (S90 P1)')
  assert.ok(a > 0 && b > a, 'order: order')
  assert.ok(!text.includes('S95'))
  const s96 = text.slice(a, b)
  assert.ok(s96.includes('summary: not recorded'), s96)
  assert.ok(s96.includes('plan: docs/plans/2026-11-20-zeroth.md'))
  rmSync(root, { recursive: true, force: true })
})

test('the CLI never prints the pack', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cp-'))
  const r = main(['--item', 'S99', '--root', FIXTURE, '--out', join(dir, 'p.md')])
  assert.ok(!r.out.includes('# Context pack'))
  rmSync(dir, { recursive: true, force: true })
})
