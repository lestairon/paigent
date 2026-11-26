// spawn-wait: both report shapes, plan 2026-11-25-orchestrator-cost-and-review-gaps (S32).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, appendFileSync, utimesSync, renameSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { waitLine } from '../lib/spawn-wait.mjs'

const cli = fileURLToPath(new URL('../spawn-wait.mjs', import.meta.url))
const GOOD = '# Report\n\n## Summary\ndid: built it\nfound: nothing\ndiffers: none\nopen: none\nsafe: none\n'

function dir(fn) {
  const d = mkdtempSync(join(tmpdir(), 'spawn-wait-'))
  try {
    return fn(d)
  } finally {
    rmSync(d, { recursive: true, force: true })
  }
}

function run(...a) {
  const r = spawnSync(process.execPath, [cli, ...a], { encoding: 'utf8' })
  assert.ok(!(r.stdout + r.stderr).includes('CANARY-7f3a'))
  return r
}

test('waitLine: no marker is WAITING with code 3', () => {
  const r = waitLine({ marker: '/x/task-1.done', markerText: null, report: '/x/r.md', reportText: null, reportFresh: false, waitedMs: 12000 })
  assert.equal(r.code, 3)
  assert.match(r.line, /^WAITING task-1\.done after 12(\.0)? s$/)
})

test('waitLine: marker, fresh report with a summary is code 0 with the first word', () => {
  const a = { marker: '/x/task-1.done', markerText: 'DONE\n', report: '/x/r.md', reportText: GOOD, reportFresh: true, waitedMs: 0 }
  assert.deepEqual(waitLine(a), { code: 0, line: 'DONE task-1.done /x/r.md' })
  assert.deepEqual(waitLine({ ...a, markerText: 'DONE_WITH_CONCERNS\nsecond line' }), { code: 0, line: 'DONE_WITH_CONCERNS task-1.done /x/r.md' })
})

test('waitLine: marker with a missing, summary-less or stale report is LOST with code 1', () => {
  const a = { marker: '/x/task-1.done', markerText: 'DONE', report: '/x/r.md', reportText: GOOD, reportFresh: true, waitedMs: 0 }
  const lost = { code: 1, line: 'LOST task-1.done /x/r.md' }
  assert.deepEqual(waitLine({ ...a, reportText: null, reportFresh: false }), lost)
  assert.deepEqual(waitLine({ ...a, reportText: '# Report\nno block\n' }), lost)
  assert.deepEqual(waitLine({ ...a, reportText: '## Summary\nfound: x\n' }), lost)
  assert.deepEqual(waitLine({ ...a, reportFresh: false }), lost)
})

test('CLI hand-back shape: marker and report exist at start, exit 0 at once', () => dir((d) => {
  writeFileSync(join(d, 'm.done'), 'DONE\n')
  writeFileSync(join(d, 'r.md'), GOOD)
  const r = run('--marker', join(d, 'm.done'), '--report', join(d, 'r.md'), '--since', String(Date.now() - 5000), '--grace', '0')
  assert.equal(r.status, 0)
  assert.equal(r.stdout, 'DONE m.done ' + join(d, 'r.md') + '\n')
}))

test('CLI notification shape: marker and report appear after start, exit 0', async () => {
  const d = mkdtempSync(join(tmpdir(), 'spawn-wait-'))
  try {
    const since = Date.now()
    const child = spawn(process.execPath, [cli, '--marker', join(d, 'm.done'), '--report', join(d, 'r.md'), '--since', String(since), '--poll', '50', '--grace', '0', '--timeout', '5000'])
    let out = ''
    child.stdout.on('data', (c) => (out += c))
    const code = new Promise((res) => child.on('close', res))
    await new Promise((r) => setTimeout(r, 300))
    writeFileSync(join(d, 'r.md'), GOOD)
    writeFileSync(join(d, 'm.tmp'), 'DONE\n')
    renameSync(join(d, 'm.tmp'), join(d, 'm.done'))
    assert.equal(await code, 0)
    assert.match(out, /^DONE m\.done /)
  } finally {
    rmSync(d, { recursive: true, force: true })
  }
})

test('CLI marker present but report without a summary: exit 1 LOST', () => dir((d) => {
  writeFileSync(join(d, 'm.done'), 'DONE\n')
  writeFileSync(join(d, 'r.md'), '# Report\nnothing here\n')
  const r = run('--marker', join(d, 'm.done'), '--report', join(d, 'r.md'), '--since', String(Date.now() - 5000), '--grace', '0')
  assert.equal(r.status, 1)
  assert.match(r.stdout, /^LOST m\.done /)
}))

test('CLI fix round: a summary from before --since is LOST until a new block is appended', () => dir((d) => {
  writeFileSync(join(d, 'm.done'), 'DONE\n')
  const rep = join(d, 'r.md')
  writeFileSync(rep, GOOD)
  const old = new Date(Date.now() - 60000)
  utimesSync(rep, old, old)
  const args = ['--marker', join(d, 'm.done'), '--report', rep, '--since', String(Date.now() - 1000), '--grace', '0']
  const a = run(...args)
  assert.equal(a.status, 1)
  assert.match(a.stdout, /^LOST /)
  appendFileSync(rep, '\n' + GOOD.slice(GOOD.indexOf('## Summary')))
  const b = run(...args)
  assert.equal(b.status, 0)
  assert.match(b.stdout, /^DONE /)
}))

test('CLI no marker: timeout prints WAITING and exits 3', () => dir((d) => {
  const r = run('--marker', join(d, 'm.done'), '--report', join(d, 'r.md'), '--since', '0', '--timeout', '200', '--poll', '50')
  assert.equal(r.status, 3)
  assert.match(r.stdout, /^WAITING m\.done after /)
}))

test('CLI a marker with another name does not satisfy the wait', () => dir((d) => {
  writeFileSync(join(d, 'other.done'), 'DONE\n')
  writeFileSync(join(d, 'r.md'), GOOD)
  const r = run('--marker', join(d, 'm.done'), '--report', join(d, 'r.md'), '--since', '0', '--timeout', '200', '--poll', '50')
  assert.equal(r.status, 3)
}))

test('CLI usage errors exit 2 with USAGE on stderr', () => dir((d) => {
  const ok = ['--marker', join(d, 'm'), '--report', join(d, 'r'), '--since', '0']
  const cases = [
    ['--report', join(d, 'r'), '--since', '0'],
    ['--marker', join(d, 'm'), '--report', join(d, 'r')],
    ['--marker', join(d, 'm'), '--since', '0'],
    [...ok, '--bogus', '1'],
    [...ok, '--timeout', 'soon'],
    [...ok, '--poll', '0'],
    [...ok, '--grace'],
  ]
  for (const c of cases) {
    const r = run(...c)
    assert.equal(r.status, 2, c.join(' '))
    assert.match(r.stderr, /USAGE/)
    assert.equal(r.stdout, '')
  }
}))

test('CLI never prints report content', () => dir((d) => {
  writeFileSync(join(d, 'm.done'), 'DONE\nCANARY-7f3a\n')
  writeFileSync(join(d, 'r.md'), GOOD + 'found: CANARY-7f3a\n')
  const r = run('--marker', join(d, 'm.done'), '--report', join(d, 'r.md'), '--since', '0', '--grace', '0')
  assert.equal(r.status, 0)
  assert.ok(!r.stdout.includes('CANARY'))
}))
