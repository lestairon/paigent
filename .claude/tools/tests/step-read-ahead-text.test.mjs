// Pins the read-ahead text: spec §8.1 to §8.3, the note from implementer N, the amendment and the context pack
// (plan docs/superpowers/plans/2026-11-26-read-ahead.md, S28).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { read, skill, impl, rev, planner, section, contract, fill } from './step-unit-text.test.mjs'
import { readAttempts, readHistory } from '../../core/lib/ledger-blocks.mjs'
import { ledgerMeasures } from '../lib/ledger-measures.mjs'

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
  for (const w of ['task-<N+1>-prep.md', 'as of', '15', '**Interfaces:**', '**Files:**', 'guarded-scope path', '.claude/rules/guarded-scope.md', 'after your commit', 'before your marker', 'no advice']) {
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

const sec4 = flat(section(skill, '## 4. Tasks', '## 5.'))
const item1 = section(sec4, '1. `task-brief', '2. Spawn')
const item2 = section(sec4, '2. Spawn', '3. `changes_requested`')
const attempts4 = section(sec4, '**Attempts.**', '**At the cap.**')

test('section 4 item 1 passes the note with its fate and names the note path', () => {
  assert.ok(item1, 'item 1')
  for (const w of ['task-<N+1>-prep.md', 'never pass a note whose review has not returned', 'discarded', 'stale', 'commit range']) {
    assert.ok(item1.includes(w), w)
  }
})

test('section 4 item 2 gives the reviewer the note path to check', () => {
  assert.ok(item2, 'item 2')
  for (const w of ['note', '**Note check.**']) assert.ok(item2.includes(w), w)
})

test('section 4 Attempts example rows carry each prep fate and the readers count them', () => {
  assert.ok(attempts4, '**Attempts.** paragraph')
  const header = '| task | try | kind | fault | prep | why |'
  const rows = ['used', 'stale', 'discarded'].map((p) => '| T<n> | 1 | first | — | ' + p + ' | <why> (task-<n>-review.md) |')
  for (const [i, row] of rows.entries()) {
    assert.ok(attempts4.includes('`' + row + '`'), row)
    const r = readAttempts(header + '\n' + fill(row))
    assert.equal(r.unreadable, 0)
    assert.equal(r.rows.length, 1)
    assert.equal(r.rows[0].kind, 'first')
    assert.equal(r.rows[0].try, 1)
    assert.equal(r.rows[0].prep, ['used', 'stale', 'discarded'][i])
  }
  const progress = '## Attempts\n\n' + header + '\n|---|---|---|---|---|---|\n' + rows.map((row, i) => fill(row).replace('T3', 'T' + (i + 2))).join('\n') + '\n'
  const m = ledgerMeasures({ progress, reviews: [], reports: [] })
  assert.equal(m.attempts.unreadable, 0)
  assert.deepEqual(m.attempts.prep, { used: 1, stale: 1, discarded: 1 })
  assert.ok(attempts4.includes('T<N+1> prep discarded'), 'History line form')
})

test('section 4 says the allowed tools leave out SendMessage', () => {
  assert.ok(!sec4.includes('has no `SendMessage`'))
  assert.ok(sec4.includes("`/step`'s allowed tools leave out `SendMessage`"))
})

test('the History paragraph still names prep discarded', () => {
  const para = skill.split('\n\n').find((p) => p.includes('The events: plan revision'))
  assert.ok(para, 'History paragraph')
  assert.ok(flat(para).includes('prep discarded'))
})

const amendPara = flat(section(skill, '**Amendment.**', '**Fix waves.**'))

test('section 4 has an Amendment paragraph between At the cap and Fix waves', () => {
  const c = skill.indexOf('**At the cap.**')
  const a = skill.indexOf('**Amendment.**')
  const f = skill.indexOf('**Fix waves.**')
  assert.ok(c >= 0 && c < a && a < f, 'order')
  for (const w of ['amend', 'approved', 'before task N+1', 'planner', 'opus', 'validate-plan.mjs <plan> --root <worktree>', 'on its own', 'plan rev', 'discarded', '## Decisions', 'complete']) {
    assert.ok(amendPara.includes(w), w)
  }
})

test('the Amendment ruling form fills to a Decisions line', () => {
  const d = /`(- <YYYY-MM-DD> — ruling — T<K> amended after T<n>'s summary; why: <reason>; cost if wrong: <cost>)`/.exec(amendPara)
  assert.ok(d, 'backticked ruling form')
  assert.match(fill(d[1]), /^- 2026-11-25 — ruling — T\d+ amended after T\d+'s summary; why: .+; cost if wrong: .+$/)
})

test('the Amendment History line form parses with readHistory', () => {
  const m = /`(- <YYYY-MM-DD> <HH:MM> plan rev <r> plan revision: amended T<K> after T<n>'s summary \(task-<n>-review\.md\))`/.exec(amendPara)
  assert.ok(m, 'backticked History form')
  const h = readHistory('## History\n' + fill(m[1]) + '\n')
  assert.equal(h.lines.length, 1)
  assert.equal(h.unreadable, 0)
  assert.ok(h.lines[0].text.includes('amended T5 after T3'), h.lines[0].text)
})

test('Amendment checks for a complete task before it spawns the planner, and names <r>', () => {
  assert.ok(amendPara.indexOf('never amended') >= 0, 'never amended')
  assert.ok(amendPara.indexOf('never amended') < amendPara.indexOf('spawn `planner`'), 'the complete-task check comes first')
  assert.ok(amendPara.includes('with no planner spawn'), 'stops with no planner spawn')
  assert.ok(amendPara.includes("(`<r>` the plan's revision number)"), '<r> defined')
})

test('the History paragraph names the plan revision unit as plan rev <r>', () => {
  const para = skill.split('\n\n').find((p) => p.includes('The events: plan revision'))
  assert.ok(para, 'History paragraph')
  assert.ok(para.includes('`plan rev <r>`'), 'plan rev <r>')
  assert.ok(!para.includes('`plan rev <n>`'), 'no plan rev <n>')
})

test('planner.md receives an amendment and Plan revision names Amend', () => {
  const recv = flat(section(planner, '**You receive**', '**Graph first.**'))
  for (const w of ['an amendment', 'the plan', 'task numbers', 'review path']) assert.ok(recv.includes(w), w)
  const p = flat(section(planner, '**Plan revision.**', '**Run safety.**'))
  for (const w of ['Amend', 'only the named tasks', 'in place', 'same number and heading', 'commit step', '**Files:**', '**Interfaces:**', 'only where the contradiction requires', 'never a complete task', '## Deferred records', 'validate-plan', 'S25-D15', '`holds`', '`task_count` unchanged']) {
    assert.ok(p.includes(w), w)
  }
  assert.equal(contract(planner), 'output-contract: plan_path, task_count, owner_decisions, premise (holds | stale: <why> | split: <proposal path>)')
})

const sec2 = section(skill, '## 2. Plan', '## 3.')
const item3 = flat(section(sec2, '3. Spawn `planner`', '4. If `premise`'))
const item6 = flat(section(sec2, '6. Set the item', '7. **Split proposal.**'))
const item4 = flat(section(sec2, '4. If `premise`', '5. Run'))
const item7 = flat(section(sec2, '7. **Split proposal.**', '8. **Revision.**'))

test('the /step allowed-tools line lets it run context-pack.mjs', () => {
  const line = skill.split('\n').find((l) => l.startsWith('allowed-tools:'))
  assert.ok(line.includes('Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/context-pack.mjs *)'))
  assert.ok(line.indexOf('step-resume.mjs *)') < line.indexOf('context-pack.mjs *)'), 'after step-resume.mjs')
})

test('section 2 item 3 builds the context pack for a child step', () => {
  assert.ok(item3, 'item 3')
  for (const w of ['context-pack.mjs --item <id> --root <worktree>', '.superpowers/sdd/context-packs/<id>.md', 'exit 1', 'without a pack', 'exit 2']) {
    assert.ok(item3.includes(w), w)
  }
})

test('section 2 item 6 commits the pack with the plan', () => {
  assert.ok(item6, 'item 6')
  assert.ok(item6.includes('.superpowers/sdd/context-packs/<id>.md'))
})

test('planner.md reads the context pack first', () => {
  const recv = flat(section(planner, '**You receive**', '**Graph first.**'))
  for (const w of ['context pack', 'read it first', 'before the proposal', 'open the spec or a sibling plan only for what the pack does not carry']) {
    assert.ok(recv.includes(w), w)
  }
})

test('section 2 item 4 names the context pack among the uncommitted files a stale premise leaves', () => {
  assert.ok(item4, 'item 4')
  assert.ok(item4.includes('.superpowers/sdd/context-packs/<id>.md'))
  assert.ok(item4.includes('uncommitted'))
})

test('section 2 item 7 commits the context pack with the split proposal', () => {
  assert.ok(item7, 'item 7')
  assert.ok(item7.includes('.superpowers/sdd/context-packs/<id>.md'))
  assert.ok(item7.includes('if 2.3 wrote it'))
})
