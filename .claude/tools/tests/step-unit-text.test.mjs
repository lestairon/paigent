// Pins the unit's line forms in the agent and /step text to the S22 readers (S24).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readSummary, readAttempts, readSuperseded, readHistory } from '../../core/lib/ledger-blocks.mjs'
import { readLedger } from '../../core/lib/view-ledger.mjs'
import { ledgerMeasures } from '../lib/ledger-measures.mjs'
export const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8')
export const skill = read('../../skills/step/SKILL.md')
export const impl = read('../../agents/implementer.md')
export const rev = read('../../agents/reviewer.md')
export const planner = read('../../agents/planner.md')

export function section(text, start, end) {
  const a = text.indexOf(start)
  if (a < 0) return ''
  const b = text.indexOf(end, a + start.length)
  return b < 0 ? '' : text.slice(a, b)
}
export const contract = (text) => text.split('\n').find((l) => l.startsWith('output-contract:')) ?? ''
export const fill = (s) =>
  s
    .replaceAll('<YYYY-MM-DD>', '2026-11-25')
    .replaceAll('<HH:MM>', '09:30')
    .replaceAll('<N>', '3')
    .replaceAll('<n>', '3')
    .replaceAll('<M>', '4')
    .replaceAll('<K>', '5')
    .replaceAll('<try>', '2')
    .replaceAll('<w>', '2')
    .replace(/<[^<>\n]+>/g, 'word')

const summaryPara = section(impl, '**Summary.**', '**Run safety.**').replace(/\s+/g, ' ')

test('the implementer contract ends with summary and keeps the five fields', () => {
  const c = contract(impl)
  assert.ok(c.endsWith(', summary'))
  for (const f of ['status', 'commits', 'tests', 'concerns', 'pinned_values_changed']) assert.ok(c.includes(f), f)
})

test('implementer.md has a fenced Summary example the reader parses', () => {
  const m = /~~~text\n(## Summary\n[\s\S]*?)\n~~~/.exec(impl)
  assert.ok(m, 'fenced ~~~text block starting ## Summary')
  const s = readSummary(fill(m[1]))
  assert.ok(s)
  for (const k of ['did', 'found', 'differs', 'open', 'safe']) assert.notEqual(s[k], null, k)
})

test('the Summary paragraph states the required, last-block and writer rules', () => {
  assert.ok(summaryPara, '**Summary.** paragraph')
  for (const w of ['BLOCKED', 'DONE_WITH_CONCERNS', 'ends', 'last', 'the plan asked for', 'never', 'text-only', 'makes an agent do']) {
    assert.ok(summaryPara.includes(w), w)
  }
})

const checksPara = section(rev, '**Checks.**', '**Run safety.**').replace(/\s+/g, ' ')

test('the reviewer contract carries full_check, fault and summary', () => {
  const c = contract(rev)
  for (const f of ['full_check (EXIT=<n> | not run)', 'fault (input | context | unit | —)', 'summary', 'verdict', 'critical', 'important', 'minor', 'pinned_values_unplanned']) {
    assert.ok(c.includes(f), f)
  }
})

test('the Checks paragraph names the hard checks and the rules', () => {
  assert.ok(checksPara, '**Checks.** paragraph')
  for (const w of ['check: hard', 'check: soft', 'EXIT=0', 'changes_requested', 'pinned_values_unplanned', 'checkout_untouched', 'backlog-check', 'validate-plan']) {
    assert.ok(checksPara.includes(w), w)
  }
})

test('the example finding line counts as one check tag', () => {
  const m = /`(- [^`]*— check: (?:hard|soft))`/.exec(checksPara)
  assert.ok(m, 'backticked example finding')
  assert.equal(ledgerMeasures({ reviews: [fill(m[1]) + ' rule: none'] }).findings.checkHard + ledgerMeasures({ reviews: [fill(m[1]) + ' rule: none'] }).findings.checkSoft, 1)
})

test('each fault value in the Checks paragraph is read by readAttempts', () => {
  for (const v of ['input', 'context', 'unit']) {
    assert.ok(checksPara.includes('`' + v + '`'), v)
    const r = readAttempts('| task | try | kind | fault | prep | why |\n|---|---|---|---|---|---|\n| T1 | 1 | fix | ' + v + ' |  | why |\n')
    assert.equal(r.rows.length, 1, v)
    assert.equal(r.unreadable, 0, v)
  }
})

const sumCheck = section(rev, '**Summary check.**', '**Run safety.**').replace(/\s+/g, ' ')

test('the Summary check paragraph states the rules', () => {
  assert.ok(sumCheck, '**Summary check.** paragraph')
  for (const w of ['before any sibling reads', 'important', 'safe:', 'open:', 'never edit', 'appends']) assert.ok(sumCheck.includes(w), w)
})

test('the summary finding example counts once as soft', () => {
  const m = /`(- summary [^`]*— check: soft)`/.exec(sumCheck)
  assert.ok(m, 'backticked summary finding')
  const f = ledgerMeasures({ reviews: [fill(m[1]) + ' rule: none'] }).findings
  assert.equal(f.checkSoft, 1)
  assert.equal(f.checkHard, 0)
})

test('the reviewer fenced Summary block reads with five keys', () => {
  const m = /~~~text\n(## Summary\n[\s\S]*?)\n~~~/.exec(section(rev, '**Summary check.**', '**Run safety.**'))
  assert.ok(m, 'fenced block')
  const s = readSummary(fill(m[1]))
  for (const k of ['did', 'found', 'differs', 'open', 'safe']) assert.notEqual(s[k], null, k)
})

test('readSummary of a re-reviewed file returns the last block', () => {
  const blk = (d) => '## Summary\ndid: ' + d + '\nfound: a\ndiffers: none\nopen: none\nsafe: none\n'
  const s = readSummary('# Review\n\n' + blk('first') + '\n## Re-review\n\n' + blk('later'))
  assert.equal(s.did, 'later')
})

const sec4 = section(skill, '## 4. Tasks', '## 5.').replace(/\s+/g, ' ')
const blocksPara = section(sec4, '**Ledger blocks.**', 'For each task, in order:')
const hardPara = section(sec4, '**Hard checks.**', '**Model, on every spawn.**')

test('section 4 orders the ledger blocks and puts rows under their own block', () => {
  assert.ok(blocksPara, '**Ledger blocks.** paragraph')
  const at = ['## Attempts', '## Summary', '## History', '## Measures'].map((w) => blocksPara.indexOf(w))
  for (const a of at) assert.ok(a >= 0)
  assert.deepEqual([...at].sort((x, y) => x - y), at)
  assert.ok(blocksPara.includes('directly under'))
})

test('section 4 Hard checks paragraph gates every verdict', () => {
  assert.ok(hardPara, '**Hard checks.** paragraph')
  for (const w of ['full_check', 'EXIT=0', 'not run', 'changes_requested', 'pinned_values_unplanned', 'checkout_untouched', 'always blocks', 'scoped re-review', 'branch review', 'check-record.mjs verify', "the plan's full check itself", 'approved over EXIT=<n>']) {
    assert.ok(hardPara.includes(w), w)
  }
  assert.ok(sec4.includes('as the reviewer wrote it or as **Hard checks.** makes it'))
})

const attemptsPara = section(sec4, '**Attempts.**', '**Model, on every spawn.**')
const itemOne = section(sec4, '1. `task-brief', '2. Spawn')
const itemThree = section(sec4, '3. `changes_requested`', '4. One commit')

test('section 4 Attempts paragraph carries a header and a row the reader parses', () => {
  assert.ok(attemptsPara, '**Attempts.** paragraph')
  const header = '| task | try | kind | fault | prep | why |'
  const row = '| T<n> | <try> | fix | context |  | <why> (task-<n>-review.md) |'
  assert.ok(attemptsPara.includes('`' + header + '`'))
  assert.ok(attemptsPara.includes('`' + row.replace(/\s+/g, ' ') + '`'))
  const r = readAttempts(header + '\n' + fill(row))
  assert.equal(r.unreadable, 0)
  assert.equal(r.rows.length, 1)
  assert.equal(r.rows[0].task, 3)
  assert.equal(r.rows[0].try, 2)
  assert.equal(r.rows[0].kind, 'fix')
  assert.equal(r.rows[0].fault, 'context')
  assert.equal(r.rows[0].prep, null)
  for (const k of ['first', 'fix', 'escalate', 're-specify', 'split']) assert.ok(attemptsPara.includes('`' + k + '`'), k)
  for (const w of ['prep', 'try-1', 'used', 'stale', 'discarded', 'empty']) assert.ok(attemptsPara.includes(w), w)
})

test('section 4 items 1 and 3 pass reviewed summaries and attempts rows', () => {
  for (const w of ['Task K: complete', '## Summary', 'reviewed sibling summaries', 'first']) assert.ok(itemOne.includes(w), w)
  for (const w of ['## Attempts', 'first', 'task-<N>-review.md', 'append']) assert.ok(itemThree.includes(w), w)
})

const capPara = section(sec4, '**At the cap.**', '**Model, on every spawn.**')

test('section 4 At the cap paragraph states the fallback', () => {
  assert.ok(capPara, '**At the cap.** paragraph')
  for (const w of ['re-specify', 'split', 'once', 'plan revision', 'not a split proposal', 'validate-plan.mjs', 'on its own', '## Decisions', '## Attempts', '## History', 'second failure', 'stops the step', 'owner']) {
    assert.ok(capPara.includes(w), w)
  }
})

test('the superseded line and Decisions example read back', () => {
  const m = /`(Task <N>: superseded by [^`]*)`/.exec(capPara)
  assert.ok(m, 'backticked superseded line')
  assert.deepEqual(readSuperseded(fill(m[1])).get(3), [4, 5])
  const d = /`(- <YYYY-MM-DD> — ruling — [^`]*)`/.exec(capPara)
  assert.ok(d, 'backticked Decisions line')
  assert.ok(d[1].includes('cost if wrong:'))
})

test('item 3 points to At the cap', () => {
  assert.ok(itemThree.includes('past that, **At the cap.** applies'))
  assert.ok(!itemThree.includes('stop and report'))
})

test('planner.md carries the Plan revision paragraph and an unchanged contract', () => {
  const pr = section(planner, '**Plan revision.**', '**Run safety.**').replace(/\s+/g, ' ')
  assert.ok(pr, '**Plan revision.** paragraph')
  for (const w of ['**Superseded by:** Task <M>, Task <K> (plan rev <n>)', 'next unused', 'in place']) assert.ok(pr.includes(w), w)
  assert.ok(planner.includes('the choice (re-specify or split)'))
  assert.equal(contract(planner), 'output-contract: plan_path, task_count, owner_decisions, premise (holds | stale: <why> | split: <proposal path>)')
})

const fixPara = section(sec4, '**Fix waves.**', '**Model, on every spawn.**').replace(/\s+/g, ' ')

test('section 4 Fix waves paragraph folds fixes into the tasks they correct', () => {
  assert.ok(fixPara, '**Fix waves.** paragraph')
  for (const w of ['corrected after branch review', 'not a unit', 'each task it corrects', 'task-<N>-report.md', 'task-<N>-review.md', '`fix` row', 'file names']) {
    assert.ok(fixPara.includes(w), w)
  }
  const m = /`(- <YYYY-MM-DD> <HH:MM> branch fix wave [^`]*)`/.exec(fixPara)
  assert.ok(m, 'backticked History line')
  const h = readHistory('## History\n' + fill(m[1]))
  assert.equal(h.lines.length, 1)
  assert.equal(h.unreadable, 0)
  assert.ok(h.lines[0].text.includes('corrected after branch review'))
})

test('implementer Summary paragraph covers fix waves', () => {
  assert.ok(summaryPara.includes('fix wave') && summaryPara.includes('each task it corrects'))
})

const sec6 = section(skill, '## 6. Close-out', '## 7.').replace(/\s+/g, ' ').replace('After the last fix', 'after the last fix')

test('section 6 has close-out write the step Summary', () => {
  assert.ok(sec6, 'section 6')
  for (const w of ['## Summary', 'progress.md', 'after the last fix', 'reviewed', 'task summaries', 'branch review', '.claude/agents/implementer.md']) {
    assert.ok(sec6.includes(w), w)
  }
  assert.ok(sec6.indexOf('## Summary') < sec6.indexOf('On the item:'))
})

test('the documented ledger forms read end to end', () => {
  const sum = /~~~text\n(## Summary\n[\s\S]*?)\n~~~/.exec(impl)[1]
  const sup = fill(/`(Task <N>: superseded by [^`]*)`/.exec(capPara)[1])
  const row = fill(/`(\| T<n> \| <try> \| fix[^`]*)`/.exec(attemptsPara)[1])
  const hist1 = fill(/`(- <YYYY-MM-DD> <HH:MM> branch fix wave [^`]*)`/.exec(fixPara)[1])
  const hist2 = fill(/`(- <YYYY-MM-DD> <HH:MM> <unit> <event>[^`]*)`/.exec(section(skill, '**History.**', '## 1.').replace(/\s+/g, ' '))[1])
  const text = [
    '## Cost', '| step | agent | model | tokens | duration |', '|---|---|---|---|---|', '| T1 | implementer | sonnet | 1,000 | 10 s |',
    '- Task 1: complete', sup, '',
    '## Attempts', '| task | try | kind | fault | prep | why |', '|---|---|---|---|---|---|', row, '',
    fill(sum), '',
    '## History', hist1, hist2, '',
    '## Measures', '- window: a .. b; transcripts: 1',
  ].join('\n')
  const r = readLedger(text)
  assert.deepEqual([...r.done], [1])
  assert.deepEqual([...r.cost.keys()], [1])
  assert.deepEqual(r.cost.get(1), { tokens: 1000, seconds: 10 })
  assert.equal(r.attempts.length, 1)
  for (const k of ['did', 'found', 'differs', 'open', 'safe']) assert.notEqual(r.summary[k], null, k)
  assert.equal(r.history.length, 2)
  assert.deepEqual(r.superseded.get(3), [4, 5])
  assert.deepEqual(r.unreadable, { attempts: 0, history: 0, cost: 0 })
})
