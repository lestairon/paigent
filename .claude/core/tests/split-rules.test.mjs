import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  specSections,
  parseProposal,
  checkSplit,
  changedParts,
  previousCopyPath,
} from '../lib/split-rules.mjs'
import { outsideFences } from '../lib/plan-rules.mjs'

const TICKS = '```'

const SPEC = [
  '# v0-E: World substance — design',
  '## 1. Why',
  '## 2. Goals, non-goals, anti-goals',
  '## 3. Places',
  '### 3.1 Labels map to internal ids [owner]',
  '### 3.2 Public places [call]',
  '### 3.3 The cost of talk outside versus at home [owner]',
  '## 4. Homes',
  '### 4.1 What a home is [owner]',
  '### 4.2 Getting one [owner]',
  '### 4.3 Reading stored data costs no Spark [owner]',
  '### 4.4 Invitations and guests [owner]',
  '### 4.5 Who sees what [owner]',
  '## 5. The world briefing',
  '## 6. Meetings [owner: "agents proposing meetings to other agents"]',
  '## 7. Goals are implicit and self-managed [owner]',
  '## 8. Proposals and votes [owner: open-ended, right away]',
  '## 9. Relationship cards',
  '## 10. Conversation hygiene',
  '## 11. Telemetry and exit check for v0-E',
  '## 12. Constraints (unchanged from the project)',
  '## 13. Left to the builder',
  '## 14. Open for later',
].join('\n')

function part(n, title, { covers, depends = 'none', estimate, outline, becomes = '—' }) {
  return [
    '### P' + n + ': ' + title,
    '',
    '**Covers:** ' + covers,
    '**Depends on:** ' + depends,
    '**Tasks (estimate):** ' + estimate,
    '**Responsibility:** part ' + n,
    '**Rule check:** fine',
    '**Becomes:** ' + becomes,
    '**Task outline:**',
    ...outline.map((o) => '- ' + o),
    '',
  ]
}

const PARTS = {
  1: { title: 'Places and homes', covers: '§3, §4.1, §4.2', estimate: 2, outline: ['Labels', 'Homes'] },
  2: { title: 'Stored data and guests', covers: '§4.3, §4.4, §4.5, §5', depends: 'P1', estimate: 3, outline: ['Reads', 'Guests', 'Briefing'] },
  3: { title: 'Meetings and goals', covers: '§6, §7, §8', estimate: 2, outline: ['Meetings', 'Votes'] },
  4: { title: 'Relationships', covers: '§9, §10, §11', depends: 'P2, P3', estimate: 1, outline: ['Cards'] },
}

const COVERAGE = [
  '- §1 — not work — why, no code',
  '- §2 — not work — goals',
  '- §3 — P1',
  '- §4.1 — P1',
  '- §4.2 — P1',
  '- §4.3 — P2',
  '- §4.4 — P2',
  '- §4.5 — P2',
  '- §5 — P2',
  '- §6 — P3',
  '- §7 — P3',
  '- §8 — P3',
  '- §9 — P4',
  '- §10 — P4',
  '- §11 — P4',
  '- §12 — out of scope — constraints',
  '- §13 — not work — builder',
  '- §14 — not work — later',
]

function proposal({ parts = PARTS, coverage = COVERAGE, header, why } = {}) {
  return [
    '# World Substance Split Proposal',
    '',
    ...(header ?? ['**Backlog item:** S9', '**Spec:** `docs/spec.md`', '**Version:** 1']),
    '',
    '## Why split',
    '',
    ...(why ?? ['Two concerns.']),
    '',
    '## Parts',
    '',
    ...Object.entries(parts).flatMap(([n, p]) => part(n, p.title, p)),
    '## Coverage',
    '',
    ...coverage,
    '',
    '### Context',
    '',
    'Excerpts.',
    '',
  ].join('\n')
}

const VALID = proposal()
const check = (text, opts = {}) => checkSplit(text, { specText: SPEC, ...opts })
const rules = (findings) => findings.map((f) => f.rule)

test('the valid proposal has no findings and parses exactly', () => {
  assert.deepEqual(check(VALID), [])
  const p = parseProposal(VALID)
  assert.equal(p.title, 'World Substance Split Proposal')
  assert.equal(p.backlogItem, 'S9')
  assert.equal(p.spec, 'docs/spec.md')
  assert.equal(p.version, 1)
  assert.equal(p.versionRaw, '1')
  assert.equal(p.status, null)
  assert.deepEqual(p.headings, ['## Why split', '## Parts', '## Coverage'])
  assert.equal(p.hasContext, true)
  assert.equal(p.parts.length, 4)
  assert.deepEqual(
    p.parts.map((x) => x.covers),
    [['3', '4.1', '4.2'], ['4.3', '4.4', '4.5', '5'], ['6', '7', '8'], ['9', '10', '11']],
  )
  assert.deepEqual(p.parts.map((x) => x.dependsOn), [[], [1], [], [2, 3]])
  assert.deepEqual(p.parts.map((x) => x.estimate), [2, 3, 2, 1])
  for (const x of p.parts) assert.deepEqual(x.becomes, { kind: 'pending' })
  assert.deepEqual(p.parts.map((x) => x.outline), [
    ['Labels', 'Homes'],
    ['Reads', 'Guests', 'Briefing'],
    ['Meetings', 'Votes'],
    ['Cards'],
  ])
  assert.deepEqual(p.parts.map((x) => x.title), ['Places and homes', 'Stored data and guests', 'Meetings and goals', 'Relationships'])
  assert.equal(p.parts[0].fields['Responsibility'], 'part 1')
  assert.equal(p.coverage.length, 18)
  assert.ok(p.coverage.every((c) => c.ok))
  assert.deepEqual(p.coverage[0], { line: p.coverage[0].line, section: '1', part: null, reason: 'why, no code', ok: true })
  assert.equal(p.coverage[2].part, 1)
  const lines = VALID.split('\n')
  assert.equal(lines[p.parts[0].line - 1], '### P1: Places and homes')
  assert.equal(lines[p.parts[0].end - 1], '### P2: Stored data and guests')
  assert.equal(lines[p.parts[3].end - 1], '## Coverage')
  assert.equal(lines[p.coverage[0].line - 1], '- §1 — not work — why, no code')
})

test('specSections lists numbered sections and sub-sections, ignoring fences', () => {
  const s = specSections(SPEC)
  assert.equal(s.filter((x) => x.parent === null).length, 14)
  assert.equal(s.filter((x) => x.parent !== null).length, 8)
  assert.deepEqual(s.find((x) => x.id === '3.1'), { id: '3.1', parent: '3' })
  assert.deepEqual(s[0], { id: '1', parent: null })
  const fenced = SPEC + '\n' + TICKS + '\n## 15. Not a section\n### 15.1 nor this\n' + TICKS + '\n#### 4.5.1 deeper\n## Unnumbered\n'
  assert.equal(specSections(fenced).length, 22)
})

test('missing coverage is a gap naming the section', () => {
  const parts = { ...PARTS, 2: { ...PARTS[2], covers: '§4.3, §4.5, §5' } }
  const f = check(proposal({ parts, coverage: COVERAGE.filter((l) => !l.startsWith('- §4.4 ')) }))
  assert.deepEqual(rules(f), ['coverage-gap'])
  assert.match(f[0].message, /§4\.4 is claimed by no part and not listed as not work/)
})

test('a top-level claim overlapping a sub-section claim is an overlap', () => {
  const parts = { ...PARTS, 1: { ...PARTS[1], covers: '§3, §4, §4.1, §4.2' } }
  const f = check(proposal({ parts, coverage: [...COVERAGE, '- §4 — P1'] }))
  assert.ok(rules(f).includes('coverage-overlap'))
  assert.ok(f.some((x) => x.rule === 'coverage-overlap' && /§4\.3 is claimed more than once \(§4\.3 — P2, §4 — P1\)/.test(x.message)))
  assert.ok(rules(f).every((r) => r === 'coverage-overlap'))
})

test("a part's Covers differing from Coverage is a mismatch", () => {
  const parts = { ...PARTS, 2: { ...PARTS[2], covers: '§4.3, §4.4, §4.5' } }
  const f = check(proposal({ parts }))
  assert.deepEqual(rules(f), ['coverage-mismatch'])
  assert.equal(
    f[0].message,
    "P2's **Covers:** (§4.3, §4.4, §4.5) differs from what ## Coverage maps to P2 (§4.3, §4.4, §4.5, §5)",
  )
})

test('coverage lines that are malformed or name unknown sections or parts', () => {
  const f = check(proposal({ coverage: [...COVERAGE, '- §15 — not work — x', '- §3.1 — P9', '- 4 — P1', '- §5 — maybe'] }))
  assert.ok(rules(f).includes('coverage-unknown-section'))
  assert.ok(rules(f).includes('coverage-unknown-part'))
  const bad = f.filter((x) => x.rule === 'coverage-line')
  assert.equal(bad.length, 2)
  assert.match(bad[0].message, /- 4 — P1/)
})

test('parts numbered with a gap', () => {
  const f = check(proposal({ parts: { 1: PARTS[1], 3: { ...PARTS[2], depends: 'P1' } }, coverage: [] }), { specText: null })
  assert.ok(rules(f).includes('part-numbering'))
  assert.match(f.find((x) => x.rule === 'part-numbering').message, /expected P2, found P3/)
})

test('dangling, self and cyclic dependencies', () => {
  const dangling = check(proposal({ parts: { ...PARTS, 2: { ...PARTS[2], depends: 'P7' } } }))
  assert.deepEqual(rules(dangling), ['part-depends'])
  const self = check(proposal({ parts: { ...PARTS, 2: { ...PARTS[2], depends: 'P2' } } }))
  assert.deepEqual(rules(self), ['part-depends'])
  const malformed = check(proposal({ parts: { ...PARTS, 2: { ...PARTS[2], depends: 'the first one' } } }))
  assert.deepEqual(rules(malformed), ['part-depends'])
  const cycle = check(proposal({ parts: { ...PARTS, 2: { ...PARTS[2], depends: 'P3' }, 3: { ...PARTS[3], depends: 'P2' } } }))
  assert.deepEqual(rules(cycle), ['part-depends-cycle'])
  assert.match(cycle[0].message, /P2 → P3 → P2/)
})

test('outline count, estimate and Becomes', () => {
  const outline = check(proposal({ parts: { ...PARTS, 1: { ...PARTS[1], estimate: 3 } } }))
  assert.deepEqual(rules(outline), ['part-outline'])
  assert.match(outline[0].message, /3/)
  assert.match(outline[0].message, /2/)
  const est = check(proposal({ parts: { ...PARTS, 1: { ...PARTS[1], estimate: 'two' } } }))
  assert.deepEqual(rules(est), ['part-estimate'])
  const bad = check(proposal({ parts: { ...PARTS, 1: { ...PARTS[1], becomes: 'maybe later' } } }))
  assert.deepEqual(rules(bad), ['part-becomes'])
  const text = proposal({ parts: { ...PARTS, 1: { ...PARTS[1], becomes: 'S19' }, 2: { ...PARTS[2], becomes: 'dropped — not now' } } })
  assert.deepEqual(check(text), [])
  const p = parseProposal(text)
  assert.deepEqual(p.parts[0].becomes, { kind: 'item', id: 'S19' })
  assert.deepEqual(p.parts[1].becomes, { kind: 'dropped', reason: 'not now' })
})

test('a missing part field is named', () => {
  const text = VALID.replace('**Responsibility:** part 3\n', '')
  const f = check(text)
  assert.deepEqual(rules(f), ['part-field'])
  assert.equal(f[0].message, 'P3 has no **Responsibility:** line')
})

test('missing title, header lines and sections', () => {
  const bare = 'no title here\n\n## Parts\n\n' + part(1, 'a', PARTS[1]).join('\n')
  const f = check(bare, { specText: null })
  for (const r of [
    'split-title',
    'header-backlog-item',
    'header-spec',
    'header-version',
    'section-why-split',
    'section-coverage',
    'section-context',
    'parts-count',
  ]) {
    assert.ok(rules(f).includes(r), r)
  }
  assert.ok(!rules(f).includes('section-parts'))
  const wrongTitle = check(VALID.replace('# World Substance Split Proposal', '# World Substance Plan'))
  assert.deepEqual(rules(wrongTitle), ['split-title'])
  const noId = check(proposal({ header: ['**Backlog item:** ``', '**Spec:** docs/spec.md', '**Version:** 1'] }))
  assert.deepEqual(rules(noId), ['header-backlog-item'])
  const unknown = check(VALID, { backlogItemExists: (id) => id !== 'S9' })
  assert.deepEqual(rules(unknown), ['backlog-item-unknown'])
  const v0 = check(proposal({ header: ['**Backlog item:** S9', '**Spec:** docs/spec.md', '**Version:** 0'] }))
  assert.deepEqual(rules(v0), ['header-version'])
  assert.equal(parseProposal(proposal({ header: ['**Version:** v2'] })).versionRaw, 'v2')
})

test('one part only is parts-count', () => {
  const f = check(proposal({ parts: { 1: PARTS[1] }, coverage: [] }), { specText: null })
  assert.deepEqual(rules(f), ['parts-count', 'spec-unreadable'])
})

test('Status declined passes; any other status is a finding', () => {
  const header = (s) => ['**Backlog item:** S9', '**Spec:** docs/spec.md', '**Version:** 1', '**Status:** ' + s]
  assert.deepEqual(check(proposal({ header: header('declined') })), [])
  assert.deepEqual(rules(check(proposal({ header: header('maybe') }))), ['header-status'])
})

test('an unreadable spec skips the coverage rules', () => {
  const parts = { ...PARTS, 2: { ...PARTS[2], covers: '§4.3' } }
  const f = check(proposal({ parts, coverage: ['- nonsense'] }), { specText: null })
  assert.deepEqual(rules(f), ['spec-unreadable'])
  assert.match(f[0].message, /cannot read the spec docs\/spec\.md/)
  assert.deepEqual(rules(check(VALID, { specText: '# no numbered sections\n## Intro\n' })), ['spec-no-sections'])
})

test('a part heading inside a fence is not a part', () => {
  const text = proposal({ why: [TICKS, '### P9: x', TICKS] })
  const p = parseProposal(text)
  assert.deepEqual(p.parts.map((x) => x.n), [1, 2, 3, 4])
  assert.deepEqual(check(text), [])
})

test('parseProposal and checkSplit never throw', () => {
  const planText = [
    '# A plan',
    '**Backlog item:** S9',
    '## Global Constraints',
    '### Task 1: x',
    '**Files:** a',
    '- [ ] Commit',
  ].join('\n')
  for (const t of ['', '#', planText, undefined, null, 42]) {
    assert.doesNotThrow(() => parseProposal(t))
    assert.doesNotThrow(() => checkSplit(t, { specText: SPEC }))
    assert.doesNotThrow(() => checkSplit(t, { specText: null }))
    assert.doesNotThrow(() => checkSplit(t))
  }
  const p = parseProposal('')
  assert.equal(p.title, null)
  assert.equal(p.backlogItem, null)
  assert.equal(p.spec, null)
  assert.equal(p.version, null)
  assert.equal(p.versionRaw, null)
  assert.deepEqual(p.parts, [])
  assert.ok(checkSplit(planText, { specText: SPEC }).length > 0)
})

test('changedParts compares parts by number', () => {
  assert.equal(changedParts(VALID, VALID).size, 0)
  assert.equal(changedParts(VALID, null).size, 0)
  assert.equal(changedParts(VALID, undefined).size, 0)
  const edited = proposal({ parts: { ...PARTS, 2: { ...PARTS[2], estimate: 4 } } })
  assert.deepEqual([...changedParts(edited, VALID)], [2])
  const more = proposal({ parts: { ...PARTS, 5: { title: 'New', covers: '§12', estimate: 1, outline: ['x'] } } })
  assert.ok(changedParts(more, VALID).has(5))
})

test('previousCopyPath names the saved copy of the previous version', () => {
  assert.equal(
    previousCopyPath('docs/superpowers/plans/2026-11-25-world-substance-split.md', 3),
    '.superpowers/sdd/2026-11-25-world-substance/split-v2.md',
  )
  assert.equal(previousCopyPath('x/p-split.md', 3, 'led'), 'led/p/split-v2.md')
  assert.equal(previousCopyPath('docs/superpowers/plans/2026-11-25-world-substance-split.md', 1), null)
  assert.equal(previousCopyPath('docs/superpowers/plans/2026-11-25-world-substance.md', 2), null)
  assert.equal(previousCopyPath('docs/superpowers/plans/2026-11-25-world-substance-split.md', null), null)
})

test('outsideFences is exported and skips fenced lines', () => {
  const text = ['a', TICKS, 'b', TICKS, 'c'].join('\n')
  assert.deepEqual(outsideFences(text), [
    { text: 'a', line: 1 },
    { text: 'c', line: 5 },
  ])
})
