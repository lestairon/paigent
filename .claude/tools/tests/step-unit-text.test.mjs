// Pins the unit's line forms in the agent and /step text to the S22 readers (S24).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readSummary } from '../lib/ledger-blocks.mjs'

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
