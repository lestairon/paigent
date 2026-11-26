// Pins planner.md's list of validate-plan rules to the rule ids in the three rule modules (S28).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { planner, section } from './step-unit-text.test.mjs'

const src = (name) => readFileSync(new URL('../lib/' + name, import.meta.url), 'utf8')

const PLAN_IDS = [
  'header-goal', 'header-spec', 'header-backlog-item', 'backlog-item-unknown',
  'section-global-constraints', 'section-review-focus', 'section-context',
  'tasks', 'task-numbering', 'task-files', 'task-commit', 'owner-decisions',
  'deferred-section', 'deferred-unrecorded', 'deferred-unknown', 'deferred-task',
]
const SPLIT_IDS = [
  'split-title', 'header-backlog-item', 'backlog-item-unknown', 'header-spec',
  'header-version', 'header-status', 'section-why-split', 'section-parts',
  'section-coverage', 'section-context', 'parts-count', 'part-numbering',
  'part-field', 'part-estimate', 'part-outline', 'part-depends',
  'part-depends-cycle', 'part-becomes', 'coverage-line', 'coverage-unknown-section',
  'coverage-unknown-part', 'coverage-gap', 'coverage-overlap', 'coverage-mismatch',
  'spec-unreadable', 'spec-no-sections',
]

function collectIds() {
  const ids = new Set()
  for (const name of ['plan-rules.mjs', 'plan-deferred.mjs', 'split-rules.mjs']) {
    const text = src(name)
    for (const m of text.matchAll(/(?:rule:\s*|add\(\s*)'([a-z][a-z0-9-]*)'/g)) ids.add(m[1])
    if (name === 'plan-rules.mjs' && text.includes('header-${label.toLowerCase()}')) {
      ids.add('header-goal')
      ids.add('header-spec')
    }
    if (name === 'split-rules.mjs') {
      for (const m of text.matchAll(/\['([a-z][a-z0-9-]*)',\s*'## /g)) ids.add(m[1])
    }
  }
  return ids
}

const para = section(planner, '**What validate-plan checks.**', '**Deferred records.**')

test('the rule ids in the three modules are the ids this test lists', () => {
  const expected = new Set([...PLAN_IDS, ...SPLIT_IDS])
  assert.deepEqual([...collectIds()].sort(), [...expected].sort())
})

test('planner.md names every rule id, backticked, in the validate-plan paragraph', () => {
  assert.ok(para.length > 0, 'the paragraph exists between Plan format and Deferred records')
  for (const id of new Set([...PLAN_IDS, ...SPLIT_IDS])) {
    assert.ok(para.includes('`' + id + '`'), 'missing `' + id + '`')
  }
})

test('the paragraph says the Spec path is repo-relative and how the deferred check reads sections', () => {
  assert.match(para, /`\*\*Spec:\*\*` path is repo-relative/)
  assert.match(para, /deferred rules apply only while the item is open[^\n]*`\*\*Spec:\*\*` line[^\n]*item's `spec:`/)
})
