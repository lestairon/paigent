import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync, execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, readFileSync, existsSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), '..', 'sdd', 'review-package.ts')
const made = []

function git(cwd, ...args) {
  return execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, encoding: 'utf8' }).trim()
}
function repo() {
  const d = realpathSync(mkdtempSync(join(tmpdir(), 'sdd-rp-')))
  made.push(d)
  git(d, 'init', '-q')
  return d
}
function run(cwd, ...args) {
  return spawnSync('node', [SCRIPT, ...args], { cwd, encoding: 'utf8' })
}
after(() => { for (const d of made) rmSync(d, { recursive: true, force: true }) })

function setup() {
  const r = repo()
  writeFileSync(join(r, 'plan.md'), '# plan\n')
  writeFileSync(join(r, 'a.txt'), 'l1\nl2\nl3\n')
  git(r, 'add', '.')
  git(r, 'commit', '-qm', 'base commit')
  const base = git(r, 'rev-parse', 'HEAD')
  writeFileSync(join(r, 'a.txt'), 'l1\nl2 changed\nl3\n')
  git(r, 'commit', '-qam', 'second subject')
  writeFileSync(join(r, 'b.txt'), 'new\n')
  git(r, 'add', 'b.txt')
  git(r, 'commit', '-qm', 'third subject')
  return { r, base, head: git(r, 'rev-parse', 'HEAD') }
}

test('a two-commit range writes the four sections in order to the default name', () => {
  const { r, base, head } = setup()
  const out = run(r, 'plan.md', base, head)
  assert.equal(out.status, 0)
  const sb = git(r, 'rev-parse', '--short', base)
  const sh = git(r, 'rev-parse', '--short', head)
  const f = join(r, '.superpowers/sdd/plan', `review-${sb}..${sh}.diff`)
  assert.ok(existsSync(f))
  const text = readFileSync(f, 'utf8')
  const at = ['# Review package: ' + sb + '..' + sh, '## Commits', 'second subject', 'third subject', '## Files changed', 'M\ta.txt', 'A\tb.txt', '## Diff', '-l2', '+l2 changed'].map((s) => text.indexOf(s))
  assert.ok(at.every((i) => i >= 0), String(at))
  assert.deepEqual(at, [...at].sort((a, b) => a - b))
  assert.equal(text.startsWith('# Review package: '), true)
  assert.match(out.stdout, new RegExp('^wrote ' + f.replace(/[.]/g, '\\.') + ': 2 commit\\(s\\), ' + Buffer.byteLength(text) + ' bytes\n$'))
})

test('the diff carries -U10 context', () => {
  const r = repo()
  writeFileSync(join(r, 'plan.md'), 'p\n')
  const lines = Array.from({ length: 30 }, (_, i) => 'line' + i)
  writeFileSync(join(r, 'f.txt'), lines.join('\n') + '\n')
  git(r, 'add', '.')
  git(r, 'commit', '-qm', 'one')
  const base = git(r, 'rev-parse', 'HEAD')
  lines[15] = 'CHANGED'
  writeFileSync(join(r, 'f.txt'), lines.join('\n') + '\n')
  git(r, 'commit', '-qam', 'two')
  assert.equal(run(r, 'plan.md', base, 'HEAD', 'o.diff').status, 0)
  const text = readFileSync(join(r, 'o.diff'), 'utf8')
  assert.match(text, / line5\n/)
  assert.match(text, / line25\n/)
})

test('-C and an explicit OUTFILE work', () => {
  const { r, base, head } = setup()
  const out = run(tmpdir(), '-C', r, 'plan.md', base, head, 'x.diff')
  assert.equal(out.status, 0)
  assert.ok(existsSync(join(r, 'x.diff')))
})

test('a bad BASE exits 2', () => {
  const { r, head } = setup()
  assert.equal(run(r, 'plan.md', 'nonesuch', head).status, 2)
})

test('HEAD not descending from BASE exits 3', () => {
  const { r, base, head } = setup()
  assert.equal(run(r, 'plan.md', head, base).status, 3)
})

test('an empty range exits 3', () => {
  const { r, head } = setup()
  const out = run(r, 'plan.md', head, head, 'o.diff')
  assert.equal(out.status, 3)
  assert.equal(existsSync(join(r, 'o.diff')), false)
})

test('usage errors exit 2, and a repo with no commit exits 2', () => {
  const { r, base, head } = setup()
  assert.equal(run(r, 'plan.md', base).status, 2)
  const e = repo()
  writeFileSync(join(e, 'plan.md'), 'p\n')
  assert.equal(run(e, 'plan.md', 'a', 'b').status, 2)
})
