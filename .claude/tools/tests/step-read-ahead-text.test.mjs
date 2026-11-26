// Pins the read-ahead text: spec §8.1 to §8.3, the note from implementer N, the amendment and the context pack
// (plan docs/superpowers/plans/2026-11-26-read-ahead.md, S28).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { read, skill, impl, rev, planner, section, contract, fill } from './step-unit-text.test.mjs'

const spec = read('../../../docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md')
const flat = (s) => s.replace(/\s+/g, ' ')

const s8 = flat(section(spec, '### 8.1', '### 8.4'))

test('spec §8.1 to §8.3 describe the note, its fates, the amendment and the context pack', () => {
  assert.ok(s8, '§8.1 to §8.3')
  for (const w of ['task-<N+1>-prep.md', 'implementer N', 'used', 'stale', 'discarded', 'prep', 'amend', 'context pack', '.superpowers/sdd/context-packs/<id>.md', '2026-11-25']) {
    assert.ok(s8.includes(w), w)
  }
})

test('spec §8.1 to §8.3 name the preparer only as replaced', () => {
  assert.ok(!s8.includes('.claude/agents/preparer.md'))
  for (const s of s8.split('. ')) if (s.includes('preparer')) assert.ok(s.includes('replaced'), s)
})

test('the §8.1 read-ahead row names the note and writes nothing ahead', () => {
  const row = section(spec, '### 8.1', '### 8.2').split('\n').find((l) => l.startsWith('| Read ahead'))
  assert.ok(row, 'read-ahead row')
  assert.ok(row.includes("implementer N's note"), row)
  const cells = row.split('|').map((c) => c.trim()).filter(Boolean)
  assert.equal(cells.at(-1), 'no')
})

test('spec §8.4 is untouched (sentinel)', () => {
  assert.ok(flat(section(spec, '### 8.4', '### 8.5')).includes('Two child steps of one umbrella run at once only when the owner names the pair at split approval'))
})

test('the whole spec names the preparer only as replaced', () => {
  for (const s of flat(spec).split('. ')) if (s.includes('preparer')) assert.ok(s.includes('replaced'), s)
})

test('spec §5.5 keeps a deferred gap out of the findings (S32-D16)', () => {
  assert.ok(flat(section(spec, '### 5.5', '### 5.6')).includes('unless the plan defers it by name'))
})

const notePara = flat(section(impl, '**Note for the next task.**', '**Marker.**'))

test('implementer.md tells implementer N to write the note for task N+1', () => {
  assert.ok(notePara, '**Note for the next task.** paragraph')
  for (const w of ['task-<N+1>-prep.md', 'as of', '15', '**Interfaces:**', '**Files:**', 'saboteur', 'ledger*', 'after your commit', 'before your marker', 'no advice']) {
    assert.ok(notePara.includes(w), w)
  }
})

test('implementer.md tells the next implementer how to read a note it receives', () => {
  const recv = flat(section(impl, '**You receive**', '**Graph first.**'))
  assert.ok(recv.includes('note'), 'note')
  assert.ok(recv.includes('written before review'), 'written before review')
})

test('the note paragraph sits between Summary and Marker; the contract is unchanged', () => {
  const a = impl.indexOf('**Summary.**')
  const n = impl.indexOf('**Note for the next task.**')
  const m = impl.indexOf('**Marker.**')
  assert.ok(a >= 0 && a < n && n < m, 'order')
  assert.equal(contract(impl), 'output-contract: status (DONE | DONE_WITH_CONCERNS | BLOCKED), commits, tests, concerns, pinned_values_changed, summary')
})

test('implementer.md has a fenced note example', () => {
  assert.match(impl, /~~~text\n(as of [^\n]+\n(?:- [^\n]+ — [^\n]+:[^\n]+ — [^\n]+\n?)+)~~~/)
})

const noteCheck = flat(section(rev, '**Note check.**', '**Branch review.**'))

test('reviewer.md has a Note check paragraph before Branch review', () => {
  assert.ok(noteCheck, '**Note check.** before **Branch review.**')
  for (const w of ['task-<N+1>-prep.md', 'each line', '- note <line>: <what is wrong> — check: soft', 'minor', 'important', 'stale']) {
    assert.ok(noteCheck.includes(w), w)
  }
  const ex = [...noteCheck.matchAll(/`(- note [^`]+)`/g)].map((m) => m[1])
  assert.ok(ex.length > 0, 'backticked example finding')
  for (const e of ex) assert.match(e, /^- note [^:]+: .+ — check: soft$/)
})

test('reviewer.md has an Amend paragraph after Note check and before Branch review', () => {
  const n = rev.indexOf('**Note check.**')
  const a = rev.indexOf('**Amend.**')
  const b = rev.indexOf('**Branch review.**')
  assert.ok(n >= 0 && n < a && a < b, 'order')
  const p = flat(section(rev, '**Amend.**', '**Branch review.**'))
  for (const w of ['amend', 'none', 'T<K>:', 'later task', 'reviewed summary', 'complete']) assert.ok(p.includes(w), w)
})

test('the Note check comes after the Summary check fenced block', () => {
  const s = rev.indexOf('**Summary check.**')
  const fence = rev.indexOf('~~~text', s)
  const n = rev.indexOf('**Note check.**')
  assert.ok(s >= 0 && fence > s && n > fence, 'after the fenced block')
})

test('reviewer.md You receive mentions the note path', () => {
  const recv = flat(section(rev, '**You receive**', '**Graph first.**'))
  assert.ok(recv.includes('note'), 'note')
})
