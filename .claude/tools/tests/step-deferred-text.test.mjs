// Pins the deferred-record forms in /step section 6 and planner.md to their parsers (S25).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseDeferred } from '../../core/lib/deferred-records.mjs'
import { planDeferred } from '../../core/lib/plan-deferred.mjs'

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8')

// The slice from the first `start` to the first `end` after it, '' if either is missing.
function section(text, start, end) {
  const a = text.indexOf(start)
  if (a < 0) return ''
  const b = text.indexOf(end, a + start.length)
  return b < 0 ? '' : text.slice(a, b)
}

const fillDeferred = (s) =>
  s
    .replaceAll('<YYYY-MM-DD>', '2026-11-25')
    .replaceAll('<id>', 'S25')
    .replaceAll('<n>', '3')
    .replace(/<[^<>\n]+>/g, 'word')

const flat = (s) => s.replace(/\s+/g, ' ')

const sec6 = section(read('../../skills/step/SKILL.md'), '## 6. Close-out', '## 7.')
// The fenced example needs its newlines and indents; the prose checks do not.
const rawPara = section(sec6, '**Deferred records.**', 'On the item:')
const para = flat(rawPara)
const example = /^~~~text\n(## Deferred\n[\s\S]*?)\n~~~$/m.exec(rawPara)?.[1]

const parse = (text) => parseDeferred(fillDeferred(text), { spec: 'docs/x.md' })

test('section 6 has the Deferred records paragraph between the step Summary and the item edits', () => {
  assert.ok(rawPara, '**Deferred records.** paragraph before On the item:')
  const summary = sec6.indexOf('## Summary')
  assert.ok(summary >= 0 && summary < sec6.indexOf('**Deferred records.**'))
})

test('its fenced example parses as one open record', () => {
  assert.ok(example, 'fenced ~~~text block starting ## Deferred')
  const { records, problems } = parse(example)
  assert.deepEqual(problems, [])
  assert.ok(records.length >= 1)
  assert.equal(records[0].state.kind, 'open')
})

// The backticked line form that starts with `start`, put under the example's
// record: in place of its state line, or after it.
function parseWithForm(start, { after = false } = {}) {
  const form = para.split('`').find((span, i) => i % 2 === 1 && span.startsWith(start))
  assert.ok(form, `backticked line form starting "${start}"`)
  assert.ok(example, 'fenced example')
  const stateLine = /^  - state: .*$/m
  assert.match(example, stateLine)
  const text = example.replace(stateLine, (old) => (after ? `${old}\n  - ${form}` : `  - ${form}`))
  const { records, problems } = parse(text)
  assert.deepEqual(problems, [])
  assert.equal(records.length, 1)
  return { form, record: records[0] }
}

test('the taken form replaces the state line and parses', () => {
  const { form, record } = parseWithForm('state: <YYYY-MM-DD> — taken by')
  assert.equal(form, 'state: <YYYY-MM-DD> — taken by <id>')
  assert.equal(record.state.kind, 'taken')
  assert.equal(record.state.by, 'S25')
})

test('the left by form goes after the state line and parses', () => {
  const { form, record } = parseWithForm('left by: <', { after: true })
  assert.equal(form, 'left by: <YYYY-MM-DD> — <id> — <reason>')
  assert.equal(record.state.kind, 'open')
  assert.deepEqual(record.leftBy, [{ date: '2026-11-25', by: 'S25', reason: 'word' }])
})

test('the dismissed form replaces the state line and parses', () => {
  const { form, record } = parseWithForm('state: <YYYY-MM-DD> — dismissed')
  assert.equal(form, 'state: <YYYY-MM-DD> — dismissed (<reason>)')
  assert.equal(record.state.kind, 'dismissed')
  assert.equal(record.state.reason, 'word')
})

test('the paragraph names the sources, the plan lines and the checker', () => {
  for (const w of ['## Carried minors (deferred)', 'branch review', '## Deferred records', 'taken', 'left', 'never reused', 'backlog-check']) {
    assert.ok(para.includes(w), w)
  }
  assert.match(para, /`unknown` is for back-fill records only/)
})

test('the touches rules say how to write paths and sections and what to fall back on', () => {
  for (const s of [
    'Paths are repo-relative',
    'a bare file name parses but never meets',
    'only when the item has `spec:`',
    "needs the item's spec:",
    'A finding that names no path or section touches the `**Files:**` paths of the task it was found in',
    'a trailing ` — check: hard` or ` — check: soft` tag',
  ]) {
    assert.ok(para.includes(s), s)
  }
})

test('close-out merges only identical findings, across the review and the carried prefixes', () => {
  for (const s of [
    'Close-out writes one record where a branch-review minor and any carried bullets have identical text after their `MINOR:`, `branch:`, `branch-fix-<n>:`, `task-<n>:` or `fix-<n>:` prefix; its `from:` is the first such ledger line',
    'Carried bullets with identical text after those prefixes make one record the same way when no review minor matches them',
    'Every other minor and bullet gets its own record',
  ]) {
    assert.ok(para.includes(s), s)
  }
  assert.doesNotMatch(para, /one record per finding|by finding|same finding|becomes a record/i)
})

test('section 6 keeps one step Summary, edited in place', () => {
  const text = flat(sec6)
  assert.ok(sec6, 'section 6')
  assert.doesNotMatch(text, /A later .*?never write a second one\./)
  assert.ok(text.includes('in place'))
})

test('the close-out commit names every item whose records changed', () => {
  const commit = /Commit the item,[^]*?ledger\./.exec(flat(sec6))?.[0]
  assert.ok(commit, 'commit sentence')
  for (const w of ['`.claude/backlog.md`', 'ledger', 'every item whose records changed']) assert.ok(commit.includes(w), w)
})

const planner = read('../../agents/planner.md')
const planFormat = flat(section(planner, '**Plan format.**', '**Deferred records.**'))
const rawPlannerPara = section(planner, '**Deferred records.**', '**Split proposal format.**')
const plannerPara = flat(rawPlannerPara)
const plannerExample = /^~~~text\n(## Deferred records\n[\s\S]*?)\n~~~$/m.exec(rawPlannerPara)?.[1]

test('planner.md has the Deferred records paragraph between Plan format and Split proposal format', () => {
  assert.ok(planFormat, '**Plan format.** before **Deferred records.**')
  assert.ok(rawPlannerPara, '**Deferred records.** paragraph before **Split proposal format.**')
  assert.doesNotMatch(planFormat, /\*\*Split proposal format\.\*\*/)
})

test('the planner paragraph says where records are, when one meets, and what to write', () => {
  for (const w of ['.claude/backlog/items/', '## Deferred', '— open', '**Files:**', 'directory', '§', 'taken', 'left', '- none', 'validate-plan']) {
    assert.ok(plannerPara.includes(w), w)
  }
  assert.match(plannerPara, /never edit item files: close-out applies the lines/)
})

// recordMeets matches section ancestry in both directions; the text must too.
test('the planner paragraph states section meeting in both directions', () => {
  assert.ok(plannerPara.includes('equals, contains or is contained by'))
})

test('its fenced plan example parses with one taken and one left line', () => {
  assert.ok(plannerExample, 'fenced ~~~text block starting ## Deferred records')
  const d = planDeferred(fillDeferred(plannerExample))
  assert.equal(d.present, true)
  assert.deepEqual(d.problems, [])
  assert.ok(d.lines.some((l) => l.verdict === 'taken' && Number.isInteger(l.task)))
  assert.ok(d.lines.some((l) => l.verdict === 'left' && l.reason))
})

test('the Plan format bullet lists Deferred records between Review Focus and Context', () => {
  const focus = planFormat.indexOf('`## Review Focus`')
  const deferred = planFormat.indexOf('`## Deferred records`')
  const context = planFormat.indexOf('`### Context`')
  assert.ok(focus >= 0 && focus < deferred && deferred < context, `${focus} ${deferred} ${context}`)
})

test('planner.md keeps its one output-contract line', () => {
  assert.deepEqual(planner.match(/^output-contract:.*$/gm), [
    'output-contract: plan_path, task_count, owner_decisions, premise (holds | stale: <why> | split: <proposal path>)',
  ])
})

test('the step skill cites the deferred libs at their core paths', () => {
  const skill = read('../../skills/step/SKILL.md')
  for (const p of ['.claude/core/lib/deferred-match.mjs', '.claude/core/lib/deferred-rules.mjs']) assert.ok(skill.includes(p), p)
  for (const p of ['.claude/tools/lib/deferred-match.mjs', '.claude/tools/lib/deferred-rules.mjs']) assert.ok(!skill.includes(p), 'not ' + p)
})
