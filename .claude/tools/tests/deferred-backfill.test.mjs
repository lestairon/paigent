// Unit tests of the one-off back-fill (S25, Task 7). The ledger fixtures are
// lines quoted from real ledgers (plan, Context, "Sample lines").
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseDeferred } from '../../core/lib/deferred-records.mjs'
import { deferredFindings } from '../../core/lib/deferred-rules.mjs'
import { parseItem } from '../../core/lib/backlog-parse.mjs'
import { candidateLines, insertRecords, planBackfill, touchesOf } from '../lib/deferred-backfill.mjs'

const RULE_REASON = 'not a deferred-finding line by the rule'
const S10_25 = 'Task 2: minor (deferred): render tests were written after the code; one mutation check only.'
const S18_45 = "Task 3: complete (commits 4dbe677..73e906e, review clean; 2 minors deferred: --split spec path guard does not resolve symlinks; header usage comment lacks --split)"
const S18_53 = 'Deferred minors (carried): split: not checked to be a file; stale "changed" badge on dropped parts'
const S19_37 = 'Deferred minors: orphan wrap line in SKILL.md; reviewer.md "big output" bullet relies on its scope sentence'
const NO_COLON = 'Task 1: complete (commits 85e7296..072f04d, review clean after 1 fix round, 1 minor deferred)'
const RULING = 'Ruling: 6a Important 2 fixed now, not deferred: default subscriptions exclude `event`; tests subscribe to `event` rows with seq > a baseline — cost: none.'
const S23_TEXT = "the evidence line pools actions/turn across agent types, while S19's section 5 measure is per agent type"

const lineNumbers = (list) => list.map((x) => x.line)

test('rule (a): bullets under a carried or deferred ## heading, up to the next one', () => {
  const text = [
    '# Ledger',
    '- before any heading',
    '## Carried minors (deferred)',
    '- branch: SKILL.md Hard checks names "(Task 5)", a plan task number leaked into skill text',
    '- task-8: none',
    '- branch-fix-2 : NONE',
    '- none',
    '- ',
    '  - an indented line',
    '### still the same section',
    '- task-2: red run not observed',
    '## Cost table',
    '- not a finding',
    '## Deferred',
    '- fix-1: one',
    '# Another document',
    '- not a finding either',
  ].join('\n')
  const { selected, unselected } = candidateLines(text)
  assert.deepEqual(lineNumbers(selected), [4, 11, 15])
  assert.equal(selected[1].text, '- task-2: red run not observed')
  assert.deepEqual(unselected, [
    { line: 3, text: '## Carried minors (deferred)', reason: RULE_REASON },
    { line: 14, text: '## Deferred', reason: RULE_REASON },
  ])
})

test('rule (b): a minor line with deferred or carried and a colon at or after "minor"', () => {
  const text = [S10_25, S18_45, S18_53, S19_37, `- ${S10_25.replace('Task 2', 'Task 3').replace('render', 'other')}`].join('\n')
  const { selected, unselected } = candidateLines(text)
  assert.deepEqual(lineNumbers(selected), [1, 2, 3, 4, 5])
  assert.deepEqual(unselected, [])
})

test('rule (b): no colon after "minor", a Ruling line and a heading stay unselected', () => {
  const text = [
    NO_COLON,
    RULING,
    '- Ruling: the minor is deferred: later',
    '## Minors deferred: all',
    'Final: whole-branch review deferred to run jointly',
    'Task 4: minor: fixed at once',
    'Task 4: complete, nothing to report',
  ].join('\n')
  const { selected, unselected } = candidateLines(text)
  assert.deepEqual(selected, [])
  assert.deepEqual(lineNumbers(unselected), [1, 2, 3, 4, 5])
  assert.ok(unselected.every((u) => u.reason === RULE_REASON))
})

test('a line identical after "- " and the source prefix is a duplicate of the first', () => {
  const text = [
    '## Carried minors (deferred)',
    `- branch-fix-1: ${S23_TEXT}`,
    '- task-8: none',
    `- branch:   ${S23_TEXT.replace(' across', '  across')}`,
    '- branch: another finding',
  ].join('\n')
  const { selected, unselected } = candidateLines(text)
  assert.deepEqual(lineNumbers(selected), [2, 5])
  assert.deepEqual(
    unselected.filter((u) => u.line === 4).map((u) => u.reason),
    ['duplicate of line 2'],
  )
})

test('rule (a): numbered items count like "- " bullets, and the marker is no part of what', () => {
  const text = [
    '## Deferred minors (from task-2-review.md)',
    '',
    '1. `draw_stock` silently returns nothing',
    '2. task-1: none',
    '3. none',
    '- task-2: red run not observed',
    '10. branch:   red run not observed',
    '  11. an indented item',
    '12.no space',
    '## Cost table',
    '1. not a finding',
  ].join('\n')
  const { selected, unselected } = candidateLines(text)
  assert.deepEqual(lineNumbers(selected), [3, 6])
  assert.deepEqual(unselected.filter((u) => u.line === 7).map((u) => u.reason), ['duplicate of line 6'])
  const input = { ...oneBacklog(), ledgers: [{ dir: '2026-01-01-one', text }], files: FILES, date: DATE }
  const [write] = planBackfill(input).writes
  assert.deepEqual(
    write.lines.filter((l) => l.startsWith('- ')),
    ['- S1-D3 — `draw_stock` silently returns nothing', '- S1-D4 — task-2: red run not observed'],
  )
})

test('candidateLines takes CRLF and never throws', () => {
  assert.deepEqual(candidateLines('## Deferred\r\n- one\r\n').selected, [{ line: 2, text: '- one' }])
  for (const text of [undefined, null, '', '## Deferred']) assert.deepEqual(candidateLines(text).selected, [])
})

const FILES = [
  '.claude/skills/step/SKILL.md',
  '.claude/skills/world-run/SKILL.md',
  '.claude/tools/backlog-check.mjs',
  '.claude/tools/lib/backlog-rules.mjs',
  'crates/harness/src/persist.rs',
  'crates/harness/src/lib.rs',
  'crates/world/src/lib.rs',
  'CLAUDE.md',
  'package.json',
]

test('touchesOf resolves code spans and bare tokens to tracked files', () => {
  const t = (text) => touchesOf(text, { files: FILES }).paths
  assert.deepEqual(t('in `.claude/tools/backlog-check.mjs`'), ['.claude/tools/backlog-check.mjs'])
  assert.deepEqual(t('`./.claude/tools/backlog-check.mjs:12-14` and `CLAUDE.md#rules`'), ['.claude/tools/backlog-check.mjs', 'CLAUDE.md'])
  assert.deepEqual(t('the quoted value (persist.rs:42-53) is kept'), ['crates/harness/src/persist.rs'])
  assert.deepEqual(t('`persist.rs:7`'), ['crates/harness/src/persist.rs'])
  assert.deepEqual(t('`lib/backlog-rules.mjs` and harness/src/lib.rs.'), ['.claude/tools/lib/backlog-rules.mjs', 'crates/harness/src/lib.rs'])
  assert.deepEqual(t('under `crates/harness/`, see package.json'), ['crates/harness/', 'package.json'])
})

test('touchesOf drops what does not resolve to exactly one tracked file', () => {
  const t = (text) => touchesOf(text, { files: FILES }).paths
  assert.deepEqual(t('SKILL.md and `lib.rs` and `src/lib.rs`'), [])
  assert.deepEqual(t('`docs/nope.md`, nope.rs, `src/`'), [])
  assert.deepEqual(t('`node .claude/tools/backlog-check.mjs --check`'), [])
  assert.deepEqual(t('persist.rsx and `persist`'), [])
})

test('touchesOf keeps unique paths in the order the text names them', () => {
  const got = touchesOf('persist.rs, then `CLAUDE.md`, then `crates/harness/src/persist.rs`', { files: FILES })
  assert.deepEqual(got.paths, ['crates/harness/src/persist.rs', 'CLAUDE.md'])
})

test('touchesOf keeps sections only with a spec', () => {
  const text = 'spec §5.12 and `§5`, again §5.12.'
  assert.deepEqual(touchesOf(text, { files: FILES, spec: 'docs/spec.md' }).sections, ['§5.12', '§5'])
  assert.deepEqual(touchesOf(text, { files: FILES }).sections, [])
  assert.deepEqual(touchesOf(undefined, {}), { paths: [], sections: [] })
})

const itemText = (id, status, extra = '', tail = '') =>
  `---\nid: ${id}\ntitle: "step ${id}"\nkind: step\nstatus: ${status}\norder: 1\n${extra}---\n## Evidence\n\n## Decisions\n${tail}`
const parsed = (id, text) => parseItem(text, `.claude/backlog/items/${id}.md`)
const entry = (it, text) => ({ file: it.file, id: it.meta.id, spec: it.meta.spec, status: it.meta.status, ...parseDeferred(text, { spec: it.meta.spec }) })
const ledgerPath = (dir) => `.superpowers/sdd/${dir}/progress.md`
const DATE = '2026-11-25'

// texts: { id: item file text } → { items, loaded }
function backlog(texts) {
  const items = []
  const loaded = []
  for (const [id, text] of Object.entries(texts)) {
    const it = parsed(id, text)
    items.push(it)
    loaded.push(entry(it, text))
  }
  return { items, loaded }
}

const EXISTING = [
  '## Deferred',
  '- S1-D1 — first',
  `  - from: back-fill — \`${ledgerPath('2026-01-01-one')}\`:2`,
  '  - touches: unknown',
  '  - state: 2026-11-20 — dismissed (fixed)',
  '- S1-D2 — second',
  '  - from: back-fill — `.superpowers/sdd/elsewhere/progress.md`:3',
  '  - touches: unknown',
  '  - state: 2026-11-20 — open',
  '',
].join('\n')

const ONE = [
  '## Carried minors (deferred)',
  '- branch: already recorded',
  '- task-1:  `persist.rs`   breaks §5.12',
  '- task-2: nothing named here',
  `- task-3: ${NO_COLON}`,
].join('\n')

const oneBacklog = () => backlog({ S1: itemText('S1', 'closed', 'plan: docs/plans/2026-01-01-one.md\nspec: docs/spec.md\n', EXISTING) })
const oneInput = () => ({ ...oneBacklog(), ledgers: [{ dir: '2026-01-01-one', text: ONE }], files: FILES, date: DATE })

test('planBackfill numbers after the existing ids and writes records in the grammar form', () => {
  const got = planBackfill(oneInput())
  const from = (line) => `  - from: back-fill — \`${ledgerPath('2026-01-01-one')}\`:${line}`
  assert.deepEqual(got.writes, [
    {
      file: '.claude/backlog/items/S1.md',
      id: 'S1',
      lines: [
        '- S1-D3 — task-1: `persist.rs` breaks §5.12',
        from(3),
        '  - touches: `crates/harness/src/persist.rs`, §5.12',
        '  - state: 2026-11-25 — open',
        '- S1-D4 — task-2: nothing named here',
        from(4),
        '  - touches: unknown',
        '  - state: 2026-11-25 — open',
        `- S1-D5 — task-3: ${NO_COLON}`,
        from(5),
        '  - touches: unknown',
        '  - state: 2026-11-25 — open',
      ],
    },
  ])
  assert.deepEqual(got.placed, [3, 4, 5].map((line) => ({ id: `S1-D${line}`, ledger: ledgerPath('2026-01-01-one'), line })))
  assert.deepEqual(got.unplaced, [])
  assert.deepEqual(got.unselected, [{ ledger: ledgerPath('2026-01-01-one'), line: 1, text: '## Carried minors (deferred)', reason: RULE_REASON }])
})

test('every written record parses and passes deferredFindings, and a second run writes nothing', () => {
  const input = oneInput()
  const [write] = planBackfill(input).writes
  const text = insertRecords(itemText('S1', 'closed', 'plan: docs/plans/2026-01-01-one.md\nspec: docs/spec.md\n', EXISTING), write.lines)
  const { items, loaded } = backlog({ S1: text })
  assert.deepEqual(loaded[0].problems, [])
  assert.equal(loaded[0].records.length, 5)
  const exists = new Set([ledgerPath('2026-01-01-one'), '.superpowers/sdd/elsewhere/progress.md'])
  assert.deepEqual(deferredFindings(loaded, items, { exists: (p) => exists.has(p) }), [])
  const again = planBackfill({ ...input, items, loaded })
  assert.deepEqual(again.writes, [])
  assert.deepEqual(again.placed, [])
  assert.deepEqual(again.unplaced, [])
})

test('planBackfill reports every selected line it cannot place, with the reason', () => {
  const claim = (stem) => `plan: docs/plans/${stem}.md\n`
  const closeOut = '## Deferred\n- S4-D1 — from close-out\n  - from: `.superpowers/sdd/d/progress.md`\n  - touches: `CLAUDE.md`\n  - state: 2026-11-20 — open\n'
  const { items, loaded } = backlog({
    S9: itemText('S9', 'closed', claim('nine')),
    S2: itemText('S2', 'built', claim('built')),
    S3: itemText('S3', 'in-progress', claim('running')),
    S4: itemText('S4', 'closed', claim('closed-out'), closeOut),
    S5: itemText('S5', 'closed', claim('broken'), '## Evidence\n- no date\n'),
  })
  const dirs = ['stray', 'nine', 'built', 'running', 'closed-out', 'broken']
  const ledgers = dirs.map((dir) => ({ dir, text: '## Deferred\n- task-1: a finding\nsome carried note' }))
  const got = planBackfill({ items, loaded, ledgers, files: FILES, date: DATE })
  assert.deepEqual(got.writes, [])
  assert.deepEqual(got.placed, [])
  assert.deepEqual(
    got.unplaced.map((u) => [u.ledger, u.line, u.text, u.reason]),
    [
      ['stray', 'no item claims this ledger'],
      ['nine', "S9's item is never written"],
      ['built', 'S2 is not closed; its close-out writes its records'],
      ['running', 'S3 is not closed; its close-out writes its records'],
      ['closed-out', 'S4 already has close-out records'],
      ['broken', 'no item claims this ledger'],
    ].map(([dir, reason]) => [ledgerPath(dir), 2, '- task-1: a finding', reason]),
  )
  assert.equal(got.unselected.length, 2 * dirs.length, 'the heading and the note of every ledger')
})

test('planBackfill takes missing input and never throws', () => {
  const empty = { writes: [], placed: [], unplaced: [], unselected: [] }
  assert.deepEqual(planBackfill(), empty)
  assert.deepEqual(planBackfill({ ledgers: [{ dir: 'x' }] }), empty)
})

test('insertRecords appends a section to an item without one', () => {
  const lines = ['- S1-D1 — a', '  - state: x']
  assert.equal(insertRecords('## Scope\ntext\n\n\n', lines), '## Scope\ntext\n\n## Deferred\n- S1-D1 — a\n  - state: x\n')
  assert.equal(insertRecords('## Deferred records\ntext', lines), '## Deferred records\ntext\n\n## Deferred\n- S1-D1 — a\n  - state: x\n')
})

test('insertRecords appends at the end of an existing section, before its blank lines', () => {
  const lines = ['- S1-D2 — b']
  assert.equal(
    insertRecords('## Deferred\n- S1-D1 — a\n\n\n## Scope\ntext\n', lines),
    '## Deferred\n- S1-D1 — a\n- S1-D2 — b\n\n\n## Scope\ntext\n',
  )
  assert.equal(insertRecords('## Deferred\n- S1-D1 — a\n\n\n', lines), '## Deferred\n- S1-D1 — a\n- S1-D2 — b\n')
  assert.equal(insertRecords('## Deferred\n\n## Scope\n', lines), '## Deferred\n- S1-D2 — b\n\n## Scope\n')
})
