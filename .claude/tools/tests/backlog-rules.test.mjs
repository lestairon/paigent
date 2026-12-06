import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkItems } from '../../core/lib/backlog-rules.mjs'

const item = (meta, extra = {}) => ({
  file: `${meta.id ?? 'x'}.md`,
  meta: { title: 't', kind: 'step', status: 'planned', order: 1, ...meta },
  evidence: [],
  decisions: [],
  errors: [],
  ...extra,
})
const facts = ({ missing = [], onMain = [], git = true } = {}) => ({
  exists: (p) => !missing.includes(p),
  onMain: (c) => (git ? onMain.includes(c) : null),
})
const rules = (findings) => findings.map((f) => f.rule)

test('a valid step and criterion produce no findings', () => {
  const items = [
    item({ id: 'S1', status: 'closed', commit: 'abc1234', tests: ['K1'], order: 1 }),
    item({ id: 'K1', kind: 'criterion', status: 'open', order: 2 }),
  ]
  assert.deepEqual(checkItems(items, facts({ onMain: ['abc1234'] })), [])
})

test('missing-path: a plan that does not exist is reported with its path', () => {
  const f = checkItems([item({ id: 'S1', plan: 'docs/nope.md' })], facts({ missing: ['docs/nope.md'] }))
  assert.deepEqual(rules(f), ['missing-path'])
  assert.equal(f[0].id, 'S1')
  assert.match(f[0].message, /docs\/nope\.md/)
})

test('missing-path: an evidence link to a deleted file is reported with its path', () => {
  const it = item({ id: 'S1' }, { evidence: [{ date: '2026-11-10', text: 'x', links: ['bench/results/gone.md'] }] })
  const f = checkItems([it], facts({ missing: ['bench/results/gone.md'] }))
  assert.deepEqual(rules(f), ['missing-path'])
  assert.match(f[0].message, /bench\/results\/gone\.md/)
})

test('missing-path: an http link is not treated as a repo path', () => {
  const it = item({ id: 'S1' }, { evidence: [{ date: '2026-11-10', text: 'x', links: ['https://claude.ai/artifact/abc'] }] })
  assert.deepEqual(checkItems([it], { exists: () => false, onMain: () => null }), [])
})

test('closed-not-on-main: a closed step whose commit is not on main', () => {
  const f = checkItems([item({ id: 'S1', status: 'closed', commit: 'abc1234' })], facts({ onMain: [] }))
  assert.deepEqual(rules(f), ['closed-not-on-main'])
  assert.match(f[0].message, /abc1234/)
})

test('closed-not-on-main is skipped when git is unavailable', () => {
  const f = checkItems([item({ id: 'S1', status: 'closed', commit: 'abc1234' })], facts({ git: false }))
  assert.deepEqual(f, [])
})

test('closed-without-commit: a closed step that names no commit', () => {
  assert.deepEqual(rules(checkItems([item({ id: 'S1', status: 'closed' })], facts())), ['closed-without-commit'])
})

test('judged-without-note: met or failed needs evidence linking a run note', () => {
  for (const status of ['met', 'failed']) {
    const bare = item({ id: 'K1', kind: 'criterion', status }, { evidence: [{ date: '2026-11-10', text: 'x', links: ['docs/x.md'] }] })
    assert.deepEqual(rules(checkItems([bare], facts())), ['judged-without-note'], status)
    const noted = item({ id: 'K1', kind: 'criterion', status }, { evidence: [{ date: '2026-11-10', text: 'x', links: ['bench/results/x.md'] }] })
    assert.deepEqual(checkItems([noted], facts()), [], status)
  }
})

test('judged-without-note: a link to a run note that does not exist does not count', () => {
  const it = item({ id: 'K1', kind: 'criterion', status: 'met' }, { evidence: [{ date: '2026-11-10', text: 'x', links: ['bench/results/x.md'] }] })
  assert.deepEqual(rules(checkItems([it], facts({ missing: ['bench/results/x.md'] }))).sort(), ['judged-without-note', 'missing-path'])
})

test('unknown-criterion: a step tested by a criterion that is not an item', () => {
  const f = checkItems([item({ id: 'S1', tests: ['K9'] })], facts())
  assert.deepEqual(rules(f), ['unknown-criterion'])
  assert.match(f[0].message, /K9/)
})

test('unknown-criterion: tests may not point at a step', () => {
  const f = checkItems([item({ id: 'S1', tests: ['S2'] }), item({ id: 'S2', order: 2 })], facts())
  assert.deepEqual(rules(f), ['unknown-criterion'])
})

test('two-in-progress: one finding naming both, none when both say why', () => {
  const a = item({ id: 'S1', status: 'in-progress', order: 1 })
  const b = item({ id: 'S2', status: 'in-progress', order: 2 })
  const f = checkItems([a, b], facts())
  assert.deepEqual(rules(f), ['two-in-progress'])
  assert.match(f[0].message, /S1.*S2/)
  const pa = item({ id: 'S1', status: 'in-progress', order: 1, parallel: 'independent crates' })
  const pb = item({ id: 'S2', status: 'in-progress', order: 2, parallel: 'independent crates' })
  assert.deepEqual(checkItems([pa, pb], facts()), [])
})

test('duplicate-id: two items sharing an id', () => {
  const f = checkItems([item({ id: 'S1' }), item({ id: 'S1', order: 2 })], facts())
  assert.deepEqual(rules(f), ['duplicate-id'])
})

test('bad-status: a status from the other kind, and an unknown kind', () => {
  assert.deepEqual(rules(checkItems([item({ id: 'K1', kind: 'criterion', status: 'closed' })], facts())), ['bad-status'])
  assert.deepEqual(rules(checkItems([item({ id: 'S1', kind: 'epic' })], facts())), ['bad-status'])
})

test('parse: one finding per parse error, id falls back to the file name', () => {
  const broken = { file: 'broken.md', meta: {}, evidence: [], decisions: [], errors: ['unterminated frontmatter', 'missing required key: id'] }
  const f = checkItems([broken], facts())
  assert.deepEqual(rules(f), ['parse', 'parse'])
  assert.equal(f[0].id, 'broken.md')
  assert.match(f[0].message, /unterminated/)
})

test('bad-commit: a closed step must name a hex commit id, not a branch or expression', () => {
  for (const commit of ['main', 'HEAD', 'abc1234~1']) {
    const f = checkItems([item({ id: 'S1', status: 'closed', commit })], { exists: () => true, onMain: () => true })
    assert.deepEqual(rules(f), ['bad-commit'], commit)
  }
})

test('closed-not-on-main: a commit that is not an object in the repo says so', () => {
  const f = checkItems([item({ id: 'S1', status: 'closed', commit: 'deadbee' })], { exists: () => true, onMain: () => 'missing' })
  assert.deepEqual(rules(f), ['closed-not-on-main'])
  assert.match(f[0].message, /deadbee is not a commit in this repository/)
})

test('main-unresolved: with requireGit, closed steps that cannot be checked are one finding', () => {
  const closed = [item({ id: 'S1', status: 'closed', commit: 'abc1234' }), item({ id: 'S2', status: 'closed', commit: 'abc1235', order: 2 })]
  const f = checkItems(closed, { exists: () => true, onMain: () => null, requireGit: true })
  assert.deepEqual(rules(f), ['main-unresolved'])
  assert.deepEqual(checkItems(closed, { exists: () => true, onMain: () => null }), [])
})

test('judged-without-note: a directory, or a path that escapes bench/results, is not a run note', () => {
  const crit = (link) => item({ id: 'K1', kind: 'criterion', status: 'met' }, { evidence: [{ date: '2026-11-10', text: 'x', links: [link] }] })
  const f = { exists: () => true, isFile: (p) => p !== 'bench/results' && p !== 'bench/results/' , onMain: () => null }
  assert.deepEqual(rules(checkItems([crit('bench/results/')], f)), ['judged-without-note'])
  assert.deepEqual(rules(checkItems([crit('bench/results/../../docs/p.md')], f)), ['judged-without-note'])
  assert.deepEqual(checkItems([crit('./bench/results/n.md#section')], f), [])
})

test('missing-path: an anchor or a leading ./ does not make an existing file look missing', () => {
  const it = item({ id: 'S1' }, { evidence: [{ date: '2026-11-10', text: 'x', links: ['./docs/a.md#part'] }] })
  assert.deepEqual(checkItems([it], { exists: (p) => p === 'docs/a.md', onMain: () => null }), [])
})

test('unknown-dependency: a local depends id that names no item', () => {
  const f = checkItems([item({ id: 'S1', depends: ['S9'] })], facts())
  assert.deepEqual(rules(f), ['unknown-dependency'])
  assert.match(f[0].message, /S9/)
})

test('a depends id naming an existing item is no finding', () => {
  assert.deepEqual(checkItems([item({ id: 'S1', depends: ['S2'] }), item({ id: 'S2', order: 2 })], facts()), [])
})

test('self-dependency: an item depending on itself', () => {
  assert.deepEqual(rules(checkItems([item({ id: 'S1', depends: ['S1'] })], facts())), ['self-dependency'])
})

test('a repo:id depends entry gives no local finding', () => {
  assert.deepEqual(checkItems([item({ id: 'S1', depends: ['agent-world:S90'] })], { ...facts(), sibling: () => [{ meta: { id: 'S90' } }] }), [])
})
