import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tokens, rewrite, NOT_ITEMS, METRIC_DIRS, METRIC_IDS } from '../../../scripts/lib/study-refs.mjs'

const MD = 'docs/studies/2026-11-20-x/study.md'
const cls = (text, path = MD, leave = []) => tokens(text, path, leave).map((t) => t.id + ':' + t.cls)
const out = (text, path = MD, leave = []) => rewrite(text, path, leave).text
const strip = (s) => s.replace(/agent-world:(?=S\d)/g, '')

test('constants', () => {
  assert.deepEqual(NOT_ITEMS, ['S95', 'S96', 'S97', 'S98', 'S99'])
  assert.deepEqual(METRIC_IDS, ['S1', 'S3', 'S5'])
  assert.deepEqual(METRIC_DIRS, ['docs/studies/2026-12-03-spark-cap-stranding/', 'docs/studies/2026-12-04-spark-allowance-test/', 'docs/studies/2026-12-03-economy-levers/'])
})

test('token shape: line, col (0-based), id, word', () => {
  const [t] = tokens('a\nsee S13 now', MD, [])
  assert.deepEqual({ line: t.line, col: t.col, id: t.id, word: t.word, cls: t.cls }, { line: 2, col: 4, id: 'S13', word: 'S13', cls: 'reference' })
})

test('ranges, lists and to-ranges: every id prefixed', () => {
  assert.equal(out('S29-S31 keep for readability and traceability; S9 needs none of them.'),
    'agent-world:S29-agent-world:S31 keep for readability and traceability; agent-world:S9 needs none of them.')
  assert.equal(out("from the owner's set (S26 to S32, S43 to S47), not a step that built the pane (S30, S31, …"),
    "from the owner's set (agent-world:S26 to agent-world:S32, agent-world:S43 to agent-world:S47), not a step that built the pane (agent-world:S30, agent-world:S31, …")
})

test('id pair joined by slash: both ends prefixed', () => {
  assert.deepEqual(cls('the S30/S31 pair'), ['S30:reference', 'S31:reference'])
  assert.equal(out('the S30/S31 pair'), 'the agent-world:S30/agent-world:S31 pair')
})

test('pre-S24 is a reference', () => {
  assert.equal(out('had none (pre-S24 text).'), 'had none (pre-agent-world:S24 text).')
})

test('suffixes keep their form after the prefix', () => {
  assert.equal(out('(S23-D1)'), '(agent-world:S23-D1)')
  assert.equal(out('see S7/T1 and S8/P1'), 'see agent-world:S7/T1 and agent-world:S8/P1')
})

test('path class: file names and slugs', () => {
  for (const l of ['ns.md and pane-S19-2.txt,', 'see pane-S19.txt here', 'at pane-S32.txt:11 the', "pane-S32.txt's rows", 'in .worktrees/S9-v0-e-world-substance now']) {
    assert.deepEqual(tokens(l, MD, []).map((t) => t.cls), ['path'], l)
    assert.equal(rewrite(l, MD, []).changes.length, 0, l)
  }
})

test('code: span, multi-line span and fences', () => {
  assert.deepEqual(cls('the item `.claude/backlog/items/S32-orchestrator-cost-and-review-gaps.md` ("item")'), ['S32:code'])
  assert.deepEqual(cls('start `/step S26` in a new session'), ['S26:code'])
  assert.deepEqual(cls('a `span that\nwraps S13` and S14'), ['S13:code', 'S14:reference'])
  assert.deepEqual(cls('```sh\n/step S13\n```\nafter S14'), ['S13:code', 'S14:reference'])
  assert.deepEqual(cls('  ~~~\n  S13\n  ~~~\nS14'), ['S13:code', 'S14:reference'])
})

test('link target and URL left, link text rewritten', () => {
  assert.deepEqual(cls('[S13 plan](../S13/plan.md) and https://x.org/S14'), ['S13:reference', 'S13:link', 'S14:link'])
  assert.equal(out('[S13 plan](../S13/plan.md)'), '[agent-world:S13 plan](../S13/plan.md)')
})

test('blockquote left, and quote outranks not-item', () => {
  assert.deepEqual(cls('> A new session asks for progress.md file to continue with S2, is it needed?'), ['S2:quote'])
  assert.deepEqual(cls('> S99 here'), ['S99:quote'])
})

test('heading rewritten', () => {
  assert.equal(out('# S18 split during planning: logic layer'), '# agent-world:S18 split during planning: logic layer')
})

test('metric rule limited to the three economy directories', () => {
  const lev = 'docs/studies/2026-12-03-economy-levers/notes.md'
  assert.deepEqual(cls('No paid run can fail S5: paid runs last 3 to 5 days', lev), ['S5:metric'])
  assert.deepEqual(cls('| S13 s1 | `02030a3` | 14.7 |', lev), ['S13:reference'])
  assert.deepEqual(cls('which is not built (S13 Task 17, ruling 4 option ii). Should S5 on it bind the cap', 'docs/studies/2026-12-03-spark-cap-stranding/report.md'), ['S13:reference', 'S5:metric'])
  assert.deepEqual(cls('S11 (fast-ticks-parallel-seeds) and S5 (v0-d1-economy).', 'docs/studies/2026-12-01-speculation-and-lanes/design.md'), ['S11:reference', 'S5:reference'])
})

test('not-item ids stay bare', () => {
  assert.deepEqual(cls('fixture S99 and S95'), ['S99:not-item', 'S95:not-item'])
})

test('non-md files: every token not-prose', () => {
  assert.deepEqual(cls('S13,S14\nS5', 'docs/studies/x/data/a.csv'), ['S13:not-prose', 'S14:not-prose', 'S5:not-prose'])
  assert.deepEqual(cls("const STEPS = ['S32', 'S33']", 'docs/studies/x/scripts/classify.mjs'), ['S32:not-prose', 'S33:not-prose'])
  assert.equal(rewrite('S13', 'docs/studies/x/a.csv', []).changes.length, 0)
})

test('leave entries: listed, keyed by file, line and token', () => {
  const f = 'docs/studies/2026-11-26-session-ideas/study.md'
  const leave = [{ file: f, line: 2, token: 'S1', reason: 'example' }, { file: f, line: 2, token: 'S10', reason: 'example' }]
  assert.deepEqual(cls('S1 here\nno S1/S10 prefix case in the CLI test', f, leave), ['S1:reference', 'S1:listed', 'S10:listed'])
  assert.deepEqual(cls('no S1/S10 prefix', 'docs/studies/other/study.md', leave), ['S1:reference', 'S10:reference'])
})

test('already prefixed is skipped', () => {
  assert.deepEqual(cls('see agent-world:S13 and S14'), ['S13:prefixed', 'S14:reference'])
})

test('wide regex: no token inside identifiers, both ends of digits', () => {
  assert.deepEqual(cls('XS13 S13a_ S1234 _S5'), ['S13:reference', 'S1234:reference'])
})

const REAL = [
  "from the owner's set (S26 to S32, S43 to S47), not a step that built the pane (S30, S31, …",
  'S29-S31 keep for readability and traceability; S9 needs none of them.',
  'had none (pre-S24 text).',
  'the item `.claude/backlog/items/S32-orchestrator-cost-and-review-gaps.md` ("item")',
  '(S23-D1) and S30/S31 and S7/T1',
  'ns.md and pane-S19-2.txt, pane-S32.txt\'s',
  '[decided, S9 2026-11-09]',
  '> A new session asks for progress.md file to continue with S2, is it needed?',
  'start `/step S26` in a new session',
  '# S18 split during planning: logic layer',
  '```', 'S13 in fence', '```', 'S5 and S99 and [x](a/S4.md)',
].join('\r\n')

test('rewrite is idempotent and only inserts the prefix', () => {
  const r1 = rewrite(REAL, MD, [])
  assert.ok(r1.changes.length > 0)
  for (const c of r1.changes) assert.equal(strip(c.new), c.old)
  assert.equal(strip(r1.text), REAL)
  assert.equal(rewrite(r1.text, MD, []).changes.length, 0)
  assert.equal(tokens(r1.text, MD, []).filter((t) => t.cls === 'reference').length, 0)
})

test('code spans do not pair across table rows', () => {
  const t = '| a | `x | y |\n| S25 | S26 prose |\n| b | z\` |'
  assert.deepEqual(cls(t), ['S25:reference', 'S26:reference'])
})

test('real line study.md:575 shape: S25 reference, leave entries fire', () => {
  const p = 'docs/studies/2026-11-26-session-ideas/study.md'
  const pre = '| S24 | x | `a` and `b |\n'
  const l575 = '| S25-D18 | Deferred-records tools | no S1/S10 prefix case |'
  const t = '| h | `open |\n' + l575 + '\n| S30 | close\` |'
  assert.deepEqual(cls(t, p), ['S25:reference', 'S1:reference', 'S10:reference', 'S30:reference'])
  const leave = [{ file: p, line: 2, token: 'S1' }, { file: p, line: 2, token: 'S10' }]
  assert.deepEqual(cls(t, p, leave), ['S25:reference', 'S1:listed', 'S10:listed', 'S30:reference'])
})

test('a genuine span wrapped across prose lines stays code', () => {
  assert.deepEqual(cls('run `/step\nS26 --x` now; S27'), ['S26:code', 'S27:reference'])
})

test('code spans do not pair across list items or headings', () => {
  assert.deepEqual(cls('- a `x\n- S25 between\n- b `y'), ['S25:reference'])
  assert.deepEqual(cls('# h `x\nS25 between `y'), ['S25:reference'])
})

test('fix round: a -word suffix is a reference, file names and paths stay path', () => {
  assert.equal(out('S18-style tool steps'), 'agent-world:S18-style tool steps')
  assert.equal(out('on S15-sized tasks'), 'on agent-world:S15-sized tasks')
  assert.equal(out('a S25-sized step'), 'a agent-world:S25-sized step')
  assert.deepEqual(cls('see S43-slug.md here'), ['S43:path'])
  assert.deepEqual(cls('at pane-S32.txt now'), ['S32:path'])
  assert.deepEqual(cls('on step/S50-routing-reversal-check today'), ['S50:path'])
})

test('fix round: link text is a reference, the link target stays bare', () => {
  assert.equal(out('Backlog item: [S52](../../../.claude/backlog/items/S52-layer-labels.md).'),
    'Backlog item: [agent-world:S52](../../../.claude/backlog/items/S52-layer-labels.md).')
})
