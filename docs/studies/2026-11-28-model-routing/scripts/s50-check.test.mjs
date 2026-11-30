import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { planPaths, tercile, benchmark, trigger1, trigger2, trigger3, reviewFindings, parseCsv } from './s50-check.mjs'

const plan = (n, files) => '### Task ' + n + ': x\n\n**Files:**\n' + files + '\n\n**Interfaces:**\n- Consumes: `not/a/path.mjs`\n\n- [ ] **Step 1:** `also/not.mjs`\n'

test('planPaths: Create and Test naming the same file count once', () => {
  const t = plan(2, '- Create: `a/b.mjs`\n- Create: `a/b.test.mjs`\n- Test: `a/b.test.mjs`')
  assert.deepEqual(planPaths(t, 2), ['a/b.mjs', 'a/b.test.mjs'])
})
test('planPaths: a directory path is one', () => {
  const t = plan(8, '- Create: `a/x.test.mjs`\n- Create: `a/fixtures/s39/`\n- Test: `a/x.test.mjs`')
  assert.equal(planPaths(t, 8).length, 2)
})
test('planPaths: many paths, notes and several tokens per line', () => {
  const lines = []
  for (let i = 0; i < 6; i++) lines.push('- Modify: `p/f' + i + '.mjs` (the line-' + i + ' literal only, `cells[3]`)')
  lines.push('- Modify: `q/a.test.mjs`, `q/b.test.mjs`, `q/c.test.mjs` (the agreement tests only)')
  lines.push('- Test: `q/d.test.mjs` (create)')
  assert.ok(planPaths(plan(1, lines.join('\n')), 1).length >= 9)
  assert.equal(planPaths(plan(1, lines.join('\n')), 1).length, 10)
})
test('planPaths: Test: none is no path; a missing task is empty; steps and Interfaces are not read', () => {
  const t = plan(2, '- Modify: `a/b.md`\n- Test: none')
  assert.deepEqual(planPaths(t, 2), ['a/b.md'])
  assert.deepEqual(planPaths(t, 3), [])
})
const realPlan = (name) => readFileSync(new URL('../../../superpowers/plans/' + name, import.meta.url), 'utf8')
test('planPaths on the real plans named by the brief', () => {
  const s40 = realPlan('2026-11-28-progress-from-files.md')
  assert.equal(planPaths(s40, 2).length, 2)
  assert.equal(planPaths(s40, 8).length, 2)
  assert.ok(planPaths(s40, 8).includes('.claude/tools/tests/fixtures/ledger-rebuild/s39/'))
  assert.ok(planPaths(realPlan('2026-11-28-layer-labels.md'), 1).length >= 9)
  const s75 = planPaths(realPlan('2026-11-30-adopt-nextest-full-check.md'), 2)
  assert.deepEqual(s75, ['.superpowers/sdd/2026-11-30-adopt-nextest-full-check/trial.md'])
  assert.ok(!s75.some((p) => /none/i.test(p)))
})
test('tercile and benchmark', () => {
  assert.equal(tercile(2541), 'small')
  assert.equal(tercile(2542), 'mid')
  assert.equal(tercile(3608), 'mid')
  assert.equal(tercile(3609), 'large')
  assert.equal(benchmark('small'), 0.9)
  assert.equal(benchmark('mid'), 0.98)
  assert.equal(benchmark('large'), 1.24)
})
test('trigger1 fires at 2 own fix rounds, not at 1, ignores fault labels', () => {
  const t = (id, fixRounds, fixRows = []) => ({ id, fixRounds, fixRows })
  assert.equal(trigger1([t('a', 1, [{ fault: 'input' }]), t('b', 0), t('c', 1, [{ fault: null }])]).fired, true)
  const one = trigger1([t('a', 1, [{ fault: 'input' }]), t('b', 0, [{ fault: null }]), t('c', 0)])
  assert.equal(one.fired, false)
  assert.equal(one.deciding, 1)
  assert.equal(one.side, 2)
  const side = trigger1([t('a', 0, [{ fault: 'input' }]), t('b', 0, [{ fault: null }])])
  assert.equal(side.fired, false)
  assert.equal(side.side, 2)
})
test('trigger1 cross-checks the markers', () => {
  const r = trigger1([{ id: 'a', fixRounds: 1, fixRows: [], implTries: 1 }, { id: 'b', fixRounds: 0, fixRows: [], implTries: 1 }])
  assert.deepEqual(r.markerMismatch, ['a'])
})
test('trigger2: an important finding naming a task path fires, even with fault input; minor does not', () => {
  const tasks = [{ id: 'S1 T2', step: 'S1', task: 2, paths: ['.claude/tools/lib/review-passes.mjs', '.claude/tools/tests/review-passes.test.mjs'] }]
  const imp = [{ step: 'S1', severity: 'important', text: 'the regex in lib/review-passes.mjs flags a bullet', fault: 'input' }]
  const r = trigger2(tasks, imp)
  assert.equal(r.fired, true)
  assert.deepEqual(r.hits[0].byPath, ['.claude/tools/lib/review-passes.mjs'])
  assert.equal(trigger2(tasks, [{ step: 'S1', severity: 'minor', text: 'review-passes.mjs is long' }]).fired, false)
  assert.equal(trigger2(tasks, [{ step: 'S2', severity: 'important', text: 'review-passes.mjs' }]).fired, false)
  assert.equal(trigger2(tasks, [{ step: 'S1', severity: 'critical', text: 'something in T2 breaks' }]).fired, true)
  assert.equal(trigger2(tasks, [{ step: 'S1', severity: 'important', text: 'T20 and other-passes.mjs' }]).fired, false)
})
test('trigger3 compares sums and reports per-task exceedances', () => {
  const r = trigger3([{ id: 'a', usd: 1.5, briefChars: 100 }, { id: 'b', usd: 0.2, briefChars: 5000 }])
  assert.equal(r.sumBenchmark, 2.14)
  assert.equal(r.fired, false)
  assert.equal(r.exceedCount, 1)
  assert.equal(r.per[0].exceeds, true)
  assert.equal(trigger3([{ id: 'a', usd: 2.2, briefChars: 100 }, { id: 'b', usd: 0.2, briefChars: 5000 }]).fired, true)
})
test('reviewFindings reads inline and sectioned findings, skips tally lines, carries the fault', () => {
  const txt = '## Findings\n- important: bad regex in x.mjs — check: soft\n- minor: tiny\n\ncritical: none\nimportant: the one above\nminor:\n- under heading\n\nverdict: changes_requested\nfault: input (why)\n'
  const f = reviewFindings(txt, 'S1')
  assert.deepEqual(f.map((x) => x.severity), ['important', 'minor', 'minor'])
  assert.equal(f[0].fault, 'input')
  assert.equal(reviewFindings('critical: none\nimportant: none\nminor:\n- a\n', 'S1').length, 1)
})
test('parseCsv keeps quoted commas', () => {
  assert.deepEqual(parseCsv('a,b\n"x, y",2\n'), [{ a: 'x, y', b: '2' }])
})
