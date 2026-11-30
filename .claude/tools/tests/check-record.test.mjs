// S65 T5: the check-record tool. Temporary git repos under os.tmpdir(); no cargo.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync, execFileSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { keyOf, parseCheckLog, splitPlanLine, buildRecord, verifyRecord, MECHANISMS, SCOPE_NAME } from '../lib/check-record.mjs'

const CLI = join(dirname(fileURLToPath(import.meta.url)), '..', 'check-record.mjs')
const ENV = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.invalid', GIT_CONFIG_NOSYSTEM: '1' }
for (const k of ['GIT_DIR', 'GIT_INDEX_FILE', 'GIT_WORK_TREE']) delete ENV[k]
const sha = (s) => createHash('sha256').update(s).digest('hex')
const git = (repo, ...args) => execFileSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', '-C', repo, ...args], { encoding: 'utf8', env: ENV })
const LEDGER = '.superpowers/sdd/x'
const PLAN = 'true && node -e 0'

function repo(t) {
  const dir = mkdtempSync(join(tmpdir(), 's65-check-record-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  git(dir, 'init', '-q', '-b', 'main')
  writeFileSync(join(dir, '.gitignore'), 'target/\n')
  writeFileSync(join(dir, 'a.txt'), 'a\n')
  writeFileSync(join(dir, 'run.sh'), '#!/bin/sh\n')
  chmodSync(join(dir, 'run.sh'), 0o755)
  writeFileSync(join(dir, 'target.txt'), 'pointed at\n')
  symlinkSync('target.txt', join(dir, 'link'))
  mkdirSync(join(dir, LEDGER), { recursive: true })
  writeFileSync(join(dir, LEDGER, 'progress.md'), 'p\n')
  git(dir, 'add', '-A')
  git(dir, 'commit', '-q', '-m', 'c')
  return dir
}
const cli = (dir, ...args) => {
  const r = spawnSync(process.execPath, [CLI, ...args], { cwd: dir, env: ENV, encoding: 'utf8' })
  let json = null
  try { json = JSON.parse(r.stdout.trim().split('\n').at(-1)) } catch {}
  return { code: r.status, out: r.stdout, json }
}
const wtKey = (dir) => { const r = cli(dir, 'key'); assert.equal(r.code, 0, r.out); return r.out.trim() }
const tipKey = (dir, tip = 'HEAD') => keyOf(git(dir, 'ls-tree', '-r', '-z', tip).split('\0').filter(Boolean).map((l) => {
  const t = l.indexOf('\t'); const [mode, , id] = l.slice(0, t).split(' '); return { mode, sha: id, path: l.slice(t + 1) }
}))

// The check's command line in the braced form, run by the given shell.
function runCheck(dir, shell, plan, task = 1, pass = 1) {
  const log = LEDGER + '/task-' + task + '-check-' + pass + '.log'
  const line = 'echo TREE=$(node ' + JSON.stringify(CLI) + ' key) && ( PS4="+trace> "; set -x; ' + plan + ' )'
  const braced = '{ ' + line + '; } > ' + log + ' 2>&1; e=$?; echo EXIT=$e >> ' + log + '; exit $e'
  const r = spawnSync(shell, ['-c', braced], { cwd: dir, env: ENV, encoding: 'utf8' })
  if (r.error) assert.fail('shell binary missing: ' + shell + ' (' + r.error.message + ')')
  return { code: r.status, text: readFileSync(join(dir, log), 'utf8') }
}
const writeRec = (dir, task = 1, pass = 1) => cli(dir, 'write', '--ledger', LEDGER, '--task', String(task), '--pass', String(pass))
const verify = (dir, cmd = PLAN, tip = 'HEAD', task = 1) => cli(dir, 'verify', '--ledger', LEDGER, '--task', String(task), '--tip', tip, '--cmd', cmd)

// ------------------------------------------------------------------ the key
test('a clean working tree at C keys exactly as C does, with an executable and a symlink', (t) => {
  const dir = repo(t)
  assert.match(git(dir, 'ls-tree', 'HEAD', 'run.sh'), /^100755 /)
  assert.match(git(dir, 'ls-tree', 'HEAD', 'link'), /^120000 /)
  assert.equal(wtKey(dir), tipKey(dir))
})

test('each in-scope change moves the working-tree key; sdd and ignored paths do not', (t) => {
  const dir = repo(t)
  const base = wtKey(dir)
  const changed = (fn, undo) => { fn(); const k = wtKey(dir); undo(); assert.equal(wtKey(dir), base); return k }
  assert.notEqual(changed(() => writeFileSync(join(dir, 'a.txt'), 'b\n'), () => writeFileSync(join(dir, 'a.txt'), 'a\n')), base, 'unstaged edit')
  assert.notEqual(changed(() => { writeFileSync(join(dir, 'a.txt'), 'c\n'); git(dir, 'add', 'a.txt') }, () => { writeFileSync(join(dir, 'a.txt'), 'a\n'); git(dir, 'add', 'a.txt') }), base, 'staged edit')
  assert.notEqual(changed(() => writeFileSync(join(dir, 'new.txt'), 'n\n'), () => rmSync(join(dir, 'new.txt'))), base, 'untracked file')
  assert.notEqual(changed(() => chmodSync(join(dir, 'a.txt'), 0o755), () => chmodSync(join(dir, 'a.txt'), 0o644)), base, 'mode change')
  assert.notEqual(changed(() => { rmSync(join(dir, 'link')); symlinkSync('a.txt', join(dir, 'link')) }, () => { rmSync(join(dir, 'link')); symlinkSync('target.txt', join(dir, 'link')) }), base, 'symlink retarget')
  // a symlink is keyed by its link text: editing the target's content changes target.txt only
  assert.equal(changed(() => writeFileSync(join(dir, LEDGER, 'progress.md'), 'q\n'), () => writeFileSync(join(dir, LEDGER, 'progress.md'), 'p\n')), base, 'sdd edit')
  assert.equal(changed(() => writeFileSync(join(dir, LEDGER, 'new.md'), 'n\n'), () => rmSync(join(dir, LEDGER, 'new.md'))), base, 'sdd untracked')
  assert.equal(changed(() => { mkdirSync(join(dir, 'target')); writeFileSync(join(dir, 'target', 'o'), 'o\n') }, () => rmSync(join(dir, 'target'), { recursive: true })), base, 'ignored path')
})

test('keyOf applies the scope and sorts', () => {
  const e = [{ mode: '100644', sha: 'b'.repeat(40), path: 'z' }, { mode: '100644', sha: 'a'.repeat(40), path: 'a' }]
  assert.equal(keyOf(e), keyOf([...e].reverse()))
  assert.equal(keyOf(e), keyOf([...e, { mode: '100644', sha: 'c'.repeat(40), path: '.superpowers/sdd/p/x.md' }]))
  assert.notEqual(keyOf(e), keyOf([...e, { mode: '100644', sha: 'c'.repeat(40), path: '.superpowers/other.md' }]))
  assert.equal(SCOPE_NAME, 'worktree-minus-sdd')
})

// ------------------------------------------------------------------ parseCheckLog
const K = 'f'.repeat(64)
const NEXTEST = '     Summary [  66.012s] 1851 tests run: 1851 passed (2 slow), 46 skipped'
const DOC = 'test result: ok. 3 passed; 0 failed; 2 ignored; 0 measured; 0 filtered out; finished in 0.01s'
test('parseCheckLog: a braced EXIT=0 log with nextest and doc counts', () => {
  const log = ['TREE=' + K, '+trace> cargo nextest run --workspace', NEXTEST, '+trace> cargo test --workspace --doc', DOC, DOC.replace('3 passed', '4 passed'), 'EXIT=0', ''].join('\n')
  const p = parseCheckLog(log)
  assert.equal(p.startKey, K)
  assert.deepEqual(p.commands, ['cargo nextest run --workspace', 'cargo test --workspace --doc'])
  assert.equal(p.exitLine, 'EXIT=0')
  assert.equal(p.exit, 0)
  assert.deepEqual(p.counts, { nextest: { run: 1851, passed: 1851, skipped: 46 }, doc: { passed: 7, failed: 0, ignored: 4 }, node: null })
})
test('parseCheckLog: EXIT=101, no EXIT line, the false-pass form, an empty TREE=, a ++trace line, node counts', () => {
  const p101 = parseCheckLog('TREE=' + K + '\n+trace> cargo fmt --all --check\nEXIT=101\n')
  assert.equal(p101.exit, 101); assert.equal(p101.exitLine, 'EXIT=101')
  const none = parseCheckLog('TREE=' + K + '\n+trace> true\n')
  assert.equal(none.exitLine, null); assert.equal(none.exit, null)
  const fake = parseCheckLog('ℹ pass 3\nℹ fail 0\nEXIT=0\n')
  assert.equal(fake.startKey, null); assert.deepEqual(fake.commands, []); assert.equal(fake.exit, 0)
  assert.deepEqual(fake.counts.node, { pass: 3, fail: 0 })
  assert.equal(parseCheckLog('TREE=\n+trace> true\nEXIT=0\n').startKey, null)
  assert.equal(parseCheckLog('TREE=' + K.slice(1) + '\n').startKey, null)
  const nested = parseCheckLog('TREE=' + K + '\n++trace> echo nested\n+trace> echo nested\nEXIT=0\n')
  assert.deepEqual(nested.commands, ['echo nested'])
  assert.deepEqual(parseCheckLog(null).commands, [])
})
test('splitPlanLine splits on top-level && only and normalises whitespace', () => {
  assert.deepEqual(splitPlanLine("  a   b && node --test '.claude/x && y/*.mjs'&&  ( c && d )  "), ['a b', "node --test '.claude/x && y/*.mjs'", '( c && d )'])
  assert.deepEqual(splitPlanLine(''), [])
})

// ------------------------------------------------------------------ one test per mechanism
function goodCase() {
  const log = 'TREE=' + K + '\n+trace> true\n+trace> node -e 0\nEXIT=0\n'
  const record = buildRecord({ key: K, log, logName: 'task-1-check-1.log' })
  return { record, facts: { tipKey: K, dirty: [], planLine: PLAN, log } }
}
test('the good case reuses, and buildRecord holds exactly the ruled fields', () => {
  const { record, facts } = goodCase()
  assert.deepEqual(Object.keys(record).sort(), ['command', 'counts', 'exitLine', 'key', 'log', 'logSha256', 'scope', 'startKey'])
  assert.equal(record.command, 'true && node -e 0')
  assert.equal(record.scope, 'worktree-minus-sdd')
  assert.deepEqual(verifyRecord(record, facts), { reuse: true, failed: [] })
  assert.deepEqual(MECHANISMS, ['key', 'clean-at-review', 'start-end-key', 'cmd', 'log-file', 'marker', 'log-hash', 'log-binds-key'])
})
const OTHER = 'e'.repeat(64)
const breakers = {
  key: (c) => { c.facts.tipKey = OTHER },
  'clean-at-review': (c) => { c.facts.dirty = ['a.txt', '.superpowers/sdd/x/p.md'] },
  'start-end-key': (c) => { c.record.startKey = OTHER },
  cmd: (c) => { c.facts.planLine = 'true' },
  'log-file': (c) => { c.facts.log = null },
  marker: (c) => { c.facts.log = c.facts.log.replace('EXIT=0', 'EXIT=1'); c.record.logSha256 = sha(c.facts.log) },
  'log-hash': (c) => { c.facts.log = c.facts.log.replace('+trace> true\n', '+trace> true\nedited after the record\n') },
  'log-binds-key': (c) => { c.facts.log = c.facts.log.replace('TREE=' + K, 'TREE=' + OTHER); c.record.logSha256 = sha(c.facts.log) },
}
for (const name of ['key', 'clean-at-review', 'start-end-key', 'cmd', 'log-file', 'marker', 'log-hash', 'log-binds-key']) {
  test('mechanism ' + name + ' rejects on its own', () => {
    const c = goodCase()
    breakers[name](c)
    assert.deepEqual(verifyRecord(c.record, c.facts), { reuse: false, failed: [name] })
  })
}
test('verifyRecord never throws on garbage', () => {
  assert.equal(verifyRecord(null, {}).reuse, false)
  assert.equal(verifyRecord('x', null).reuse, false)
  assert.equal(verifyRecord({}, { log: 7 }).reuse, false)
})
test('an sdd-only dirty path does not fail clean-at-review', () => {
  const c = goodCase(); c.facts.dirty = ['.superpowers/sdd/x/task-1-check-1.json']
  assert.equal(verifyRecord(c.record, c.facts).reuse, true)
})

// ------------------------------------------------------------------ zsh and bash write the same log
test('a zsh-written and a bash-written log give the same commands, write and verify', (t) => {
  const seen = []
  for (const [i, shell] of ['zsh', 'bash'].entries()) {
    const dir = repo(t)
    const r = runCheck(dir, shell, PLAN)
    assert.equal(r.code, 0, shell + ': ' + r.text)
    const p = parseCheckLog(r.text)
    seen.push(p.commands)
    assert.equal(p.startKey, wtKey(dir), shell)
    const w = writeRec(dir)
    assert.equal(w.code, 0, shell + ' write: ' + w.out)
    const v = verify(dir)
    assert.equal(v.code, 0, shell + ' verify: ' + v.out)
    assert.equal(v.json.reuse, true)
    assert.equal(v.json.record, 'task-1-check-1.json')
  }
  assert.deepEqual(seen[0], ['true', 'node -e 0'])
  assert.deepEqual(seen[0], seen[1])
})

// ------------------------------------------------------------------ the CLI round trip
test('CLI: write then verify across commits, dirt, sdd changes, cmd and arguments', (t) => {
  const dir = repo(t)
  assert.equal(verify(dir).code, 1, 'no record yet')
  assert.equal(runCheck(dir, 'bash', PLAN).code, 0)
  const w = writeRec(dir)
  assert.equal(w.code, 0, w.out)
  const rec = JSON.parse(readFileSync(join(dir, LEDGER, 'task-1-check-1.json'), 'utf8'))
  assert.equal(rec.log, 'task-1-check-1.log')
  assert.equal(rec.key, tipKey(dir))
  let v = verify(dir)
  assert.equal(v.code, 0, v.out)
  assert.deepEqual(Object.keys(v.json).sort(), ['counts', 'failed', 'record', 'reuse', 'tail'])
  assert.match(v.json.tail, /EXIT=0$/)

  // a change only under .superpowers/sdd/, committed and untracked
  writeFileSync(join(dir, LEDGER, 'progress.md'), 'later\n')
  git(dir, 'commit', '-qam', 'ledger')
  writeFileSync(join(dir, LEDGER, 'task-1-report.md'), 'r\n')
  v = verify(dir); assert.equal(v.code, 0, v.out)

  v = verify(dir, 'true'); assert.equal(v.code, 1); assert.ok(v.json.failed['task-1-check-1.json'].includes('cmd'), v.out)

  writeFileSync(join(dir, 'stray.txt'), 's\n')
  v = verify(dir); assert.equal(v.code, 1); assert.ok(v.json.failed['task-1-check-1.json'].includes('clean-at-review'), v.out)
  rmSync(join(dir, 'stray.txt'))

  const r = cli(dir, 'verify', '--ledger', LEDGER, '--task', '1', '--cmd', PLAN)
  assert.equal(r.code, 2, 'missing --tip'); assert.ok(r.json && r.json.error, r.out)

  writeFileSync(join(dir, 'a.txt'), 'changed\n')
  git(dir, 'commit', '-qam', 'scoped')
  v = verify(dir); assert.equal(v.code, 1); assert.ok(v.json.failed['task-1-check-1.json'].includes('key'), v.out)

  // the fix round's pair is accepted at the new commit; pass 1's record is rejected there by key
  assert.equal(runCheck(dir, 'zsh', PLAN, 1, 2).code, 0)
  assert.equal(writeRec(dir, 1, 2).code, 0)
  assert.ok(existsSync(join(dir, LEDGER, 'task-1-check-1.json')))
  v = verify(dir); assert.equal(v.code, 0, v.out)
  assert.equal(v.json.record, 'task-1-check-2.json')
  assert.deepEqual(v.json.failed['task-1-check-1.json'], ['key'])
})

test('CLI: write refuses a failing, unbound or untraced log and writes nothing', (t) => {
  const dir = repo(t)
  const k = wtKey(dir)
  const cases = {
    'EXIT=1': 'TREE=' + k + '\n+trace> false\nEXIT=1\n',
    'no TREE line': '+trace> true\nEXIT=0\n',
    'empty TREE': 'TREE=\n+trace> true\nEXIT=0\n',
    'no trace': 'TREE=' + k + '\nEXIT=0\n',
    'false pass form': 'ok\nEXIT=0\n',
  }
  for (const [name, text] of Object.entries(cases)) {
    writeFileSync(join(dir, LEDGER, 'task-3-check-1.log'), text)
    const w = writeRec(dir, 3, 1)
    assert.equal(w.code, 1, name + ': ' + w.out)
    assert.ok(w.json && w.json.error, name)
    assert.equal(existsSync(join(dir, LEDGER, 'task-3-check-1.json')), false, name)
  }
  assert.equal(writeRec(dir, 4, 1).code, 1, 'missing log')
})
