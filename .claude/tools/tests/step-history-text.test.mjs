import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readHistory } from '../lib/ledger-blocks.mjs'

const skill = readFileSync(new URL('../../skills/step/SKILL.md', import.meta.url), 'utf8')
const start = skill.indexOf('**History.**')
const end = skill.indexOf('## 1. Premise')
const para = start >= 0 && end > start ? skill.slice(start, end).replace(/\s+/g, ' ') : ''

test('the History paragraph names the events, the block and the plan-revision commit rule', () => {
  assert.ok(para, 'paragraph **History.** before ## 1. Premise')
  for (const e of ['plan revision', 'fix round', 'escalation', 're-specify or split', 'prep discarded', 'catch-up', 'owner stop']) {
    assert.ok(para.includes(e), e)
  }
  assert.ok(para.includes('## History'))
  assert.ok(para.includes('on its own'))
})

test('its example line is a readable History line', () => {
  const m = /`(- <YYYY-MM-DD>[^`]*)`/.exec(para)
  assert.ok(m, 'example line in backticks')
  const line = m[1]
    .replace('<YYYY-MM-DD>', '2026-11-25')
    .replace(' [<HH:MM>]', '')
    .replace(/<[^>]*>/g, 'word')
  const r = readHistory('## History\n' + line + '\n')
  assert.equal(r.lines.length, 1)
  assert.equal(r.unreadable ?? 0, 0)
})
