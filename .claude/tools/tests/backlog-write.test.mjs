import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseItem } from '../../core/lib/backlog-parse.mjs'
import { deferredFindings } from '../../core/lib/deferred-rules.mjs'
import { parseDeferred } from '../../core/lib/deferred-records.mjs'
import {
  addDecision,
  addEvidence,
  appendEvidence,
  closeTree,
  evidenceLine,
  ownerLine,
  rulingLine,
  setFields,
} from '../../core/lib/backlog-write-item.mjs'
import { introducedErrors } from '../../core/lib/backlog-write-check.mjs'

const D = '2026-11-27'
const SHA = '0123456789abcdef0123456789abcdef01234567'
const step = (id, order, status, { extra = '', evidence = '', decisions = '' } = {}) =>
  `---\nid: ${id}\ntitle: "step ${id}"\nkind: step\nstatus: ${status}\norder: ${order}\n${extra}---\n## Evidence\n${evidence}\n## Decisions\n${decisions}`
const clean = (text) => {
  const it = parseItem(text, 'x.md')
  assert.deepEqual(it.errors, [], text)
  return it
}
const ok = (r) => {
  assert.equal(r.error, undefined, r.error)
  return r.text
}
const facts = { exists: () => true, isFile: () => true, onMain: () => true, requireGit: true }
const file = (id) => `.claude/backlog/items/${id}.md`

test('setFields replaces a key in place and adds a new one before the closing ---', () => {
  const text = step('S1', 1, 'planned')
  const out = ok(setFields(text, { status: 'in-progress', branch: 'step/S1-x' }, []))
  assert.equal(out, text.replace('status: planned\n', 'status: in-progress\n').replace('order: 1\n---', 'order: 1\nbranch: step/S1-x\n---'))
  assert.equal(clean(out).meta.status, 'in-progress')
})

test('setFields removes an unset key and refuses id and a malformed key', () => {
  const text = step('S1', 1, 'planned', { extra: 'split: docs/p.md\n' })
  assert.equal(ok(setFields(text, {}, ['split'])), step('S1', 1, 'planned'))
  assert.match(setFields(text, { id: 'S2' }, []).error, /id/)
  assert.match(setFields(text, {}, ['id']).error, /id/)
  assert.match(setFields(text, { 'Bad-Key': 'x' }, []).error, /key/)
  assert.match(setFields(text, { status: 'a\nb' }, []).error, /line/)
  assert.match(setFields('no frontmatter\n', { status: 'x' }, []).error, /frontmatter/)
})

test('the line builders give the skill forms exactly', () => {
  assert.equal(rulingLine(D, 'w', 'y', 'c'), '- 2026-11-27 — ruling — w; why: y; cost if wrong: c')
  assert.equal(ownerLine(D, 't'), '- 2026-11-27 — owner — t')
  assert.equal(evidenceLine(D, 't', '.superpowers/sdd/x/progress.md'), '- 2026-11-27 — t; [progress.md](.superpowers/sdd/x/progress.md)')
  assert.equal(evidenceLine(D, 't'), '- 2026-11-27 — t')
})

test('addEvidence puts the line under the heading of an empty ## Evidence', () => {
  const text = step('S1', 1, 'planned')
  const out = ok(addEvidence(text, '- 2026-11-27 — built'))
  assert.equal(out, text.replace('## Evidence\n', '## Evidence\n- 2026-11-27 — built\n'))
  assert.equal(clean(out).evidence.length, 1)
})

test('addEvidence puts the line directly under the last - line, before a blank line and a later ## Decisions', () => {
  const text = step('S1', 1, 'planned', { evidence: '- 2026-11-01 — a\n- 2026-11-02 — b\n', decisions: '- 2026-11-01 — owner — x\n' })
  const out = ok(addEvidence(text, '- 2026-11-27 — c'))
  assert.equal(out, text.replace('- 2026-11-02 — b\n', '- 2026-11-02 — b\n- 2026-11-27 — c\n'))
  assert.deepEqual(clean(out).evidence.map((e) => e.text), ['a', 'b', 'c'])
})

test('addEvidence adds a missing ## Evidence before ## Decisions, and fails on a line with a newline', () => {
  const out = ok(addEvidence('---\nid: S1\n---\n## Decisions\n- 2026-11-01 — owner — x\n', '- 2026-11-27 — c'))
  assert.equal(out, '---\nid: S1\n---\n## Evidence\n- 2026-11-27 — c\n\n## Decisions\n- 2026-11-01 — owner — x\n')
  const bare = ok(addEvidence('---\nid: S1\n---\n', '- 2026-11-27 — c'))
  assert.equal(bare, '---\nid: S1\n---\n## Evidence\n- 2026-11-27 — c\n')
  assert.match(addEvidence(step('S1', 1, 'planned'), '- a\nb').error, /line/)
})

test('appendEvidence appends to the close-out line linking progress.md, not the merge line after it', () => {
  const closeout = '- 2026-11-26 — T1..T3 (a..b); [progress.md](.superpowers/sdd/x/progress.md)'
  const merge = '- 2026-11-27 — merged to main as 0123456 (no push); status closed'
  const text = step('S1', 1, 'planned', { evidence: `- 2026-11-01 — a\n${closeout}\n${merge}\n` })
  const out = ok(appendEvidence(text, 'owner: yes'))
  assert.equal(out, text.replace(closeout, `${closeout}; owner: yes`))
  clean(out)
})

test('appendEvidence fails on an item with no line linking progress.md', () => {
  const text = step('S1', 1, 'planned', { evidence: '- 2026-11-01 — a; [study.md](docs/study.md)\n' })
  assert.match(appendEvidence(text, 'owner: yes').error, /progress\.md/)
})

test('addDecision into an empty and a non-empty ## Decisions', () => {
  const empty = step('S1', 1, 'planned')
  const line = rulingLine(D, 'w', 'y', 'c')
  const one = ok(addDecision(empty, line))
  assert.equal(one, `${empty}${line}\n`)
  const two = ok(addDecision(one, ownerLine(D, 't')))
  assert.equal(two, `${empty}${line}\n- 2026-11-27 — owner — t\n`)
  assert.deepEqual(clean(two).decisions.map((d) => d.who), ['ruling', 'owner'])
  const between = step('S1', 1, 'planned', { decisions: '- 2026-11-01 — owner — x\n\n## Scope\ntext\n' })
  assert.equal(ok(addDecision(between, line)), between.replace('owner — x\n', `owner — x\n${line}\n`))
})

test('addDecision adds a missing ## Decisions after ## Evidence and before ## Scope, ## Open questions and ## Deferred', () => {
  const line = rulingLine(D, 'w', 'y', 'c')
  const head = '---\nid: S1\ntitle: "t"\nkind: step\nstatus: planned\norder: 1\n---\n## Evidence\n- 2026-11-01 — a\n'
  assert.equal(ok(addDecision(head, line)), head + '\n## Decisions\n' + line + '\n')
  assert.equal(ok(addDecision(head + '\n## Scope\nx\n', line)), head + '\n## Decisions\n' + line + '\n\n## Scope\nx\n')
  assert.equal(ok(addDecision(head + '\n## Open questions\nq\n\n## Deferred\nd\n', line)), head + '\n## Decisions\n' + line + '\n\n## Open questions\nq\n\n## Deferred\nd\n')
  assert.equal(ok(addDecision(head + '\n## Deferred\nd\n', line)), head + '\n## Decisions\n' + line + '\n\n## Deferred\nd\n')
  const text = ok(addDecision(head, line))
  clean(text)
  assert.equal(clean(text).decisions.length, 1)
})

test('closeTree closes the child, then the parent, then the grandparent, and leaves an open sibling\'s parent open', () => {
  const texts = new Map([
    [file('G'), step('G', 1, 'in-progress')],
    [file('P'), step('P', 1, 'in-progress', { extra: 'parent: G\n' })],
    [file('C1'), step('C1', 1, 'closed', { extra: 'parent: P\ncommit: abcdef1\n' })],
    [file('C2'), step('C2', 2, 'planned', { extra: 'parent: P\n' })],
    [file('Q'), step('Q', 2, 'in-progress')],
    [file('Q1'), step('Q1', 1, 'planned', { extra: 'parent: Q\n' })],
    [file('Q2'), step('Q2', 2, 'planned', { extra: 'parent: Q\n' })],
  ])
  const r = closeTree(texts, 'C2', SHA, D)
  assert.equal(r.error, undefined, r.error)
  const out = r.texts
  assert.equal(out.get(file('C2')), step('C2', 2, 'closed', { extra: `parent: P\ncommit: ${SHA}\n`, evidence: '- 2026-11-27 — merged to main as 0123456 (no push); status closed\n' }))
  assert.equal(out.get(file('P')), step('P', 1, 'closed', { extra: `parent: G\ncommit: ${SHA}\n`, evidence: '- 2026-11-27 — closed with its last child; children C1, C2\n' }))
  assert.equal(out.get(file('G')), step('G', 1, 'closed', { extra: `commit: ${SHA}\n`, evidence: '- 2026-11-27 — closed with its last child; children P\n' }))
  assert.equal(out.get(file('C1')), texts.get(file('C1')))
  for (const t of out.values()) clean(t)

  const q = closeTree(texts, 'Q2', SHA, D)
  assert.equal(q.error, undefined, q.error)
  assert.equal(q.texts.get(file('Q')), texts.get(file('Q')))
  assert.match(q.texts.get(file('Q2')), /status: closed/)
  assert.equal(texts.get(file('C2')), step('C2', 2, 'planned', { extra: 'parent: P\n' }), 'the input map is not changed')
})

test('closeTree fails for an unknown or already closed id', () => {
  const texts = new Map([[file('C1'), step('C1', 1, 'closed', { extra: 'commit: abcdef1\n' })]])
  assert.match(closeTree(texts, 'X', SHA, D).error, /X/)
  assert.match(closeTree(texts, 'C1', SHA, D).error, /closed/)
})

const index = null
const state = (entries) => ({ items: new Map(entries), index })
const errorsOf = (s) => introducedErrors(state([]), s, facts)

test('introducedErrors ignores a pre-existing bad-status beside an edit', () => {
  const bad = [file('S1'), step('S1', 1, 'bogus')]
  const before = state([bad, [file('S2'), step('S2', 2, 'planned')]])
  const after = state([bad, [file('S2'), ok(addEvidence(step('S2', 2, 'planned'), '- 2026-11-27 — x'))]])
  assert.ok(errorsOf(before).some((f) => f.rule === 'bad-status'), 'the bad-status exists before')
  assert.deepEqual(introducedErrors(before, after, facts), [])
})

test('introducedErrors returns the bad-status an edit causes', () => {
  const before = state([[file('S1'), step('S1', 1, 'planned')]])
  const after = state([[file('S1'), ok(setFields(step('S1', 1, 'planned'), { status: 'bogus' }, []))]])
  const found = introducedErrors(before, after, facts)
  assert.deepEqual(found.map((f) => [f.id, f.rule]), [['S1', 'bad-status']])
})

test('introducedErrors counts a second copy of an existing error as new', () => {
  const before = state([[file('S1'), step('S1', 1, 'bogus')], [file('S2'), step('S2', 2, 'planned')]])
  const after = state([[file('S1'), step('S1', 1, 'bogus')], [file('S2'), step('S2', 2, 'bogus')]])
  assert.deepEqual(introducedErrors(before, after, facts).filter((f) => f.rule === 'bad-status').map((f) => f.id), ['S2'])
})

test('introducedErrors ignores a :line shift in a message', () => {
  const broken = '- X-D1 — thing\n  - from: `a/b.mjs`\n  - nonsense\n'
  const before = state([[file('X'), `${step('X', 1, 'planned')}\n## Deferred\n${broken}`]])
  const after = state([[file('X'), `${step('X', 1, 'planned', { evidence: '- 2026-11-27 — moved\n' })}\n## Deferred\n${broken}`]])
  assert.ok(errorsOf(before).some((f) => f.rule === 'deferred-format'), 'the format error exists before')
  assert.deepEqual(introducedErrors(before, after, facts), [])
})

test('introducedErrors ignores warnings', () => {
  const closed = (id, order) => [file(id), step(id, order, 'closed', { extra: 'commit: abcdef1\n' })]
  const record = (lefts) =>
    `${step('X', 4, 'planned')}\n## Deferred\n- X-D1 — thing\n  - from: \`a/b.mjs\`\n  - touches: \`a/b.mjs\`\n  - state: 2026-11-20 — open\n${lefts.map((s) => `  - left by: 2026-11-21 — ${s} — not here\n`).join('')}`
  const base = [closed('S1', 1), closed('S2', 2), closed('S3', 3)]
  const before = state([...base, [file('X'), record(['S1', 'S2'])]])
  const after = state([...base, [file('X'), record(['S1', 'S2', 'S3'])]])
  const items = [...after.items].map(([f, t]) => parseItem(t, f))
  const loaded = [...after.items].map(([f, t]) => ({ file: f, id: parseItem(t, f).meta.id, ...parseDeferred(t) }))
  assert.ok(deferredFindings(loaded, items, facts).some((f) => f.rule === 'deferred-stale' && f.level === 'warning'), 'the edit causes a warning')
  assert.deepEqual(introducedErrors(before, after, facts), [])
})

test('introducedErrors reports a stale index the edit causes and none when the index matches', () => {
  const before = { items: new Map([[file('S1'), step('S1', 1, 'planned')]]), index: null }
  const after = { items: new Map([[file('S1'), step('S1', 1, 'built')]]), index: null }
  assert.deepEqual(introducedErrors(before, after, facts), [])
  const fresh = '# Backlog\n\n<!-- backlog:index:begin -->\n| id | kind | parent | role | status | title | plan |\n|---|---|---|---|---|---|---|\n| S1 | step |  | step | built | step S1 |  |\n<!-- backlog:index:end -->\n'
  assert.deepEqual(introducedErrors({ items: before.items, index: fresh.replace('built', 'planned') }, { items: after.items, index: fresh }, facts), [])
  assert.deepEqual(
    introducedErrors({ items: before.items, index: fresh.replace('built', 'planned') }, { items: after.items, index: fresh.replace('built', 'planned') }, facts).map((f) => f.rule),
    ['index-stale'],
  )
})
