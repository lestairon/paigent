// Pins the authoring guidance for a spec's rules (.claude/rules/spec-rules.md, S29 §6.7).
// Tasks 8 and 9 extend this file with the planner and reviewer text.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { checkSpecRules, parseSpecRules } from '../../core/lib/spec-rules.mjs'
import { readReview } from '../lib/unit-record.mjs'
import { ledgerMeasures } from '../lib/ledger-measures.mjs'

const GUIDE = readFileSync(new URL('../../rules/spec-rules.md', import.meta.url), 'utf8')
const PLANNER = readFileSync(new URL('../../agents/planner.md', import.meta.url), 'utf8')
const SKILL = readFileSync(new URL('../../skills/step/SKILL.md', import.meta.url), 'utf8')
const REVIEWER = readFileSync(new URL('../../agents/reviewer.md', import.meta.url), 'utf8')

function between(text, start, end) {
  const a = text.indexOf(start)
  if (a < 0) return ''
  const b = text.indexOf(end, a + start.length)
  return b < 0 ? '' : text.slice(a, b)
}
const flat = (s) => s.replace(/\s+/g, ' ')

test('spec-rules.md is scoped to the specs directory', () => {
  const fm = /^---\n([\s\S]*?)\n---\n/.exec(GUIDE)
  assert.ok(fm, 'frontmatter present')
  assert.match(fm[1], /^paths:\s*\n\s+- "docs\/superpowers\/specs\/\*\*"\s*$/m)
})

test('spec-rules.md names every form and the command', () => {
  const NAMES = [
    '#### Rules', '**Stages:**', 'Group:', 'When', 'Must', 'Never', 'Unless', 'Says',
    '[owner]', '[call]', '[builder]', 'always', 'retired', 'validate-plan.mjs --rules',
  ]
  for (const n of NAMES) assert.ok(GUIDE.includes(n), `missing: ${n}`)
})

test('spec-rules.md has one example, and it is a spec that checks clean', () => {
  const fences = GUIDE.split('\n').filter((l) => l.startsWith('~~~markdown'))
  assert.equal(fences.length, 1)
  const m = /^~~~markdown\n([\s\S]*?)\n~~~$/m.exec(GUIDE)
  assert.ok(m, 'the example fence closes')
  const body = m[1]
  assert.deepEqual(checkSpecRules(body), [])
  const { rules } = parseSpecRules(body)
  assert.ok(rules.filter((r) => r.retired === null).length >= 2, 'at least two live rules')
  assert.ok(rules.filter((r) => r.retired !== null).length >= 1, 'at least one retired rule')
  assert.ok(rules.some((r) => r.provenance === 'owner'), 'one rule is [owner]')
})

test('planner.md has a Rules paragraph between Deferred records and Split proposal format', () => {
  const para = between(PLANNER, '**Rules.**', '**Split proposal format.**')
  assert.ok(para, '**Rules.** before **Split proposal format.**')
  assert.ok(PLANNER.indexOf('**Deferred records.**') < PLANNER.indexOf('**Rules.**'), '**Rules.** after **Deferred records.**')
  const NAMES = [
    'when the spec has rules', '### Rule trace', '| Task | Rules |', '### Readings', 'reading:', 'ruling:',
    'no task:', '- none', '[owner]', 'OPEN', 'no ranges',
  ]
  for (const n of NAMES) assert.ok(para.includes(n), `missing: ${n}`)
})

test('the Plan format bullet puts Rule trace and Readings before Context', () => {
  const fmt = between(PLANNER, '**Plan format.**', '**What validate-plan checks.**')
  const context = fmt.indexOf('`### Context`')
  const trace = fmt.indexOf('`### Rule trace`')
  const readings = fmt.indexOf('`### Readings`')
  assert.ok(trace >= 0 && readings >= 0 && trace < context && readings < context, `${trace} ${readings} ${context}`)
})

test('the validate-plan paragraph names --rules and when the trace checks run', () => {
  const para = between(PLANNER, '**What validate-plan checks.**', '**Deferred records.**')
  assert.ok(para.includes('validate-plan.mjs --rules'), '--rules')
  assert.match(para, /when the item's spec has at least one `#### Rules` block and the item is not closed/)
})

test('SKILL.md section 3 stops on a ruling against an [owner] rule', () => {
  const s3 = flat(between(SKILL, '## 3. Owner decisions', '## 4. Tasks'))
  assert.ok(s3, 'section 3')
  assert.ok(s3.includes('`[owner]` rule'), '[owner] rule')
  assert.ok(s3.includes('`### Readings`'), '### Readings')
})

// Placeholders replaced as `fill` in step-unit-text.test.mjs does.
const fill = (s) =>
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

const rulesPara = flat(between(REVIEWER, '**Rules.**', '**Marker.**'))

// The finding line reads as one soft finding (readReview) and as one rule-id tag (ledgerMeasures).
function readsAsRuleFinding(line) {
  const r = readReview('## Findings\n' + line)
  assert.equal(r.findings.length, 1, line)
  assert.equal(r.findings[0].check, 'soft', line)
  assert.equal(ledgerMeasures({ reviews: [line] }).findings.withRuleId, 1, line)
}

test('reviewer.md has a Rules paragraph immediately before Marker', () => {
  assert.ok(rulesPara, '**Rules.** before **Marker.**')
  assert.match(REVIEWER, /\*\*Rules\.\*\*[^\n]*\n\n\*\*Marker\.\*\*/, 'nothing between Rules and Marker')
  const NAMES = [
    "when the plan's spec has rules", '— rule: <R<n>|none> — check: <hard|soft>', '### Rule trace', 'trace', 'important',
  ]
  for (const n of NAMES) assert.ok(rulesPara.toLowerCase().includes(n.toLowerCase()), `missing: ${n}`)
})

test('the Rules example finding reads with check soft and a rule id', () => {
  const m = [...rulesPara.matchAll(/`(- [^`]*— check: soft)`/g)].map((x) => x[1]).find((s) => s.includes('rule: R'))
  assert.ok(m, 'backticked example ending — check: soft with rule: R')
  readsAsRuleFinding(fill(m))
})

test('the trace-truth example reads the same way', () => {
  const m = /`(- trace R<n>: [^`]* — rule: R<n> — check: soft)`/.exec(rulesPara)
  assert.ok(m, 'backticked trace example')
  readsAsRuleFinding(fill(m[1]))
})

test('the Branch review contract list names amend between fault and summary', () => {
  const p = flat(between(REVIEWER, '**Branch review.**', '**Marker.**'))
  assert.ok(p.includes('`fault`, `amend`, `summary`'), 'fault, amend, summary')
})

test('the Checks paragraph is unchanged', () => {
  const CHECKS = "**Checks.** A hard check is mechanical and has an exit code: the plan's full check, `pinned_values_unplanned` empty, the saboteur's `checkout_untouched`, `backlog-check`, `validate-plan`. A soft check is a judgment: your findings, a surviving mutant's weight, a summary's accuracy. Write `changes_requested` whenever the full check you ran or reused did not end `EXIT=0`; an approval never overrides a failing hard check. Record the full check's last line in your review file as `full check: EXIT=<n>`, or `full check: EXIT=0 (record <file name>)` when you reused a record, and in `full_check` as `EXIT=<n>` with nothing after it (`not run` if you did not see it finish). End each finding's own line with `— check: hard` or `— check: soft` (example: `- <finding> — check: soft`); the weights stay as they were: a soft `critical` or `important` still opens a fix round. When the verdict is `changes_requested`, propose `fault`: `input` (the plan or brief was wrong), `context` (an excerpt or the environment was missing or stale), `unit` (the work was wrong); `—` when approved."
  const line = REVIEWER.split('\n').find((l) => l.startsWith('**Checks.**'))
  assert.equal(line, CHECKS)
})
