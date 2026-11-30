// Tests for s64-parse.mjs, the S64 log parser. Run: node --test <this file>
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseLog, collect, runsCsv, binariesCsv, parity, failures, RUNS_COLUMNS, BINARIES_COLUMNS } from './s64-parse.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const fx = join(here, 'fixtures', 's64')
const read = (p) => readFileSync(join(fx, p), 'utf8')
const phase = (run, name) => run.phases.find((p) => p.name === name)

test('counts sum over binaries, doctests included, under (a)', () => {
  const run = parseLog(read('logs/ab-solo-cold-a-1.log'), 'ab-solo-cold-a-1.log')
  const t = phase(run, 'tests')
  assert.deepEqual([t.passed, t.failed, t.ignored], [6, 1, 1])
  assert.equal(t.binaries.length, 3)
  assert.equal(t.binaries.find((b) => b.binary === 'doc:world_core').tests, 1)
  assert.equal(t.binaries.find((b) => b.binary === 'app (tests/app.rs)').seconds, 25.28)
})

test('nextest counts come from the Summary line and binaries from PASS/FAIL lines, deduplicated', () => {
  const run = parseLog(read('logs/ab-solo-cold-b-1.log'), 'ab-solo-cold-b-1.log')
  const t = phase(run, 'tests')
  assert.deepEqual([t.passed, t.failed, t.ignored], [5, 1, 1])
  const app = t.binaries.find((b) => b.binary === 'lab::app')
  assert.equal(app.tests, 3)
  assert.equal(app.seconds, 34)
  assert.equal(app.max_test_s, 20)
  assert.deepEqual([phase(run, 'doc').passed, phase(run, 'doc').ignored], [1, 0])
})

test('parity: (a) passed equals (b) nextest passed plus --doc passed, module-test excluded', () => {
  const runs = collect(join(fx, 'logs'))
  const p = parity(runs).find((x) => x.batch === 'ab' && x.state === 'cold' && x.run === '1')
  assert.equal(p.a_passed, 6)
  assert.equal(p.b_passed, 6)
  assert.equal(p.a_ignored, 1)
  assert.equal(p.b_ignored, 1)
  assert.equal(p.ok, true)
})

test('phase walls are end minus start', () => {
  const run = parseLog(read('logs/ab-solo-cold-a-1.log'), 'ab-solo-cold-a-1.log')
  assert.equal(phase(run, 'fmt').wall_s, 1.25)
  assert.equal(phase(run, 'clippy').wall_s, 9.25)
  assert.equal(phase(run, 'tests').exit, 101)
  assert.equal(run.total.wall_s, 60.5)
  assert.equal(run.total.exit, 101)
})

test('lock waits are counted per phase and named by lock', () => {
  const run = parseLog(read('logs/ab-solo-cold-a-1.log'), 'ab-solo-cold-a-1.log')
  assert.equal(phase(run, 'clippy').lock_waits, 3)
  assert.equal(phase(run, 'clippy').lock_kinds, 'build directory:2;package cache:1')
  assert.equal(run.total.lock_waits, 3)
})

test('a run whose gate shows others>0 is invalid, and its repeat is kept beside it', () => {
  const runs = collect(join(fx, 'logs'))
  const warm = runs.filter((r) => r.batch === 'ab' && r.state === 'warm')
  assert.deepEqual(warm.map((r) => [r.run, r.valid]), [['2', 0], ['2r', 1]])
})

test('failed test names are listed', () => {
  const runs = collect(join(fx, 'logs'))
  const f = failures(runs)
  assert.deepEqual(f.map((x) => [x.runner, x.test]), [['a', 'app::bad'], ['b', 'lab::app app::bad']])
})

test('collect drops dry, prime and aborted-* runs unless asked', () => {
  const runs = collect(join(fx, 'logs'))
  assert.ok(runs.every((r) => r.batch !== 'dry' && r.run !== 'prime'))
  assert.equal(runs.filter((r) => r.batch === 'ab' && r.state === 'cold' && r.runner === 'a').length, 1)
  const all = collect(join(fx, 'logs'), { all: true })
  assert.ok(all.some((r) => r.batch === 'dry'))
  assert.ok(all.some((r) => r.run === 'prime'))
  assert.ok(all.every((r) => !r.file.includes('aborted-')))
})

test('CSVs have the fixed columns, a total row per run, and are byte-identical across calls', () => {
  const runs = collect(join(fx, 'logs'))
  const csv = runsCsv(runs)
  assert.equal(csv.split('\n')[0], RUNS_COLUMNS.join(','))
  assert.equal(RUNS_COLUMNS.slice(0, 19).join(','), 'batch,case,state,runner,run,side,valid,phase,wall_s,exit,passed,failed,ignored,binaries,bin_max_s,bin_sum_s,lock_waits,target_bytes,load1')
  assert.equal(BINARIES_COLUMNS.join(','), 'batch,case,state,runner,run,side,binary,tests,seconds,max_test_s')
  assert.equal(csv, runsCsv(collect(join(fx, 'logs'))))
  assert.equal(binariesCsv(runs), binariesCsv(collect(join(fx, 'logs'))))
  const totals = csv.split('\n').filter((l) => l.split(',')[7] === 'total')
  assert.equal(totals.length, runs.length)
  const cTests = csv.split('\n').find((l) => l.startsWith('c,same,cold,b,1,tests,1,total,'))
  assert.ok(cTests.endsWith(',500.000000000,531.000000000'))
})

test('real (a) excerpt from the dry run: libtest blocks, a failing binary and a doctest block', () => {
  const run = parseLog(read('real/dry-solo-cold-a-1.excerpt.log'), 'real/dry-solo-cold-a-1.excerpt.log')
  assert.deepEqual([run.batch, run.state, run.runner, run.run, run.side, run.valid], ['dry', 'cold', 'a', '1', '-', 1])
  const t = phase(run, 'tests')
  assert.deepEqual([t.passed, t.failed, t.ignored, t.exit], [20, 1, 1, 101])
  assert.equal(t.binaries.length, 3)
  assert.equal(t.binaries.find((b) => b.binary === 'run_worlds (tests/run_worlds.rs)').seconds, 30.12)
  assert.ok(t.binaries.some((b) => b.binary === 'doc:store_client'))
  assert.deepEqual(t.failures, ['ctrl_c_reaches_every_world_as_an_operator_quit_and_the_launcher_waits'])
  assert.equal(run.target_bytes, 28158001666)
})

test('real (b) excerpt from the dry run: nextest counter lines, Summary counts and the --doc phase', () => {
  const run = parseLog(read('real/dry-solo-warm-b-1.excerpt.log'), 'real/dry-solo-warm-b-1.excerpt.log')
  const t = phase(run, 'tests')
  assert.deepEqual([t.passed, t.failed, t.ignored, t.exit], [1851, 0, 45, 0])
  assert.equal(t.binaries.find((b) => b.binary === 'cognition').tests, 5)
  assert.equal(t.binaries.find((b) => b.binary === 'lab::run_worlds').max_test_s, 0.211)
  const d = phase(run, 'doc')
  assert.deepEqual([d.passed, d.failed, d.ignored, d.binaries.length], [0, 0, 1, 10])
  assert.deepEqual([run.total.passed, run.total.ignored], [1851, 46])
})
