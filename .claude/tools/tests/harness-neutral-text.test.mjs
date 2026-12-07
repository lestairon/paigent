import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { fragmentMarkers, splitPrompt, sharedLines, harnessSyntaxHits } from '../lib/harness-fragment.mjs'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const read = (p) => readFileSync(join(root, p), 'utf8')
const flat = (t) => t.replace(/\s+/g, ' ')
const between = (t, a, b) => {
  const i = t.indexOf(a)
  if (i === -1) return ''
  const j = t.indexOf(b, i + a.length)
  return t.slice(i, j === -1 ? undefined : j)
}
const mdIn = (dir) => readdirSync(join(root, dir)).filter((f) => f.endsWith('.md')).sort().map((f) => dir + '/' + f)
const agents = mdIn('.claude/agents')
const templates = mdIn('.claude/skills/step/templates')
const sharedText = (p) => sharedLines(read(p)).map((l) => l.text).join('\n')
const fragmentText = (p) => splitPrompt(read(p)).fragments.map((f) => f.text).join('\n')
const listHits = (p, hits) => hits.map((h) => p + ':' + h.n + ' ' + h.name + ': ' + h.text).join('\n')

test('the four roles are among the agents', () => {
  for (const r of ['planner', 'reviewer', 'implementer', 'saboteur']) assert.ok(agents.includes('.claude/agents/' + r + '.md'), r)
})

test('each agent holds exactly one claude-code fragment, its Working in scripts block', () => {
  const { begin, end } = fragmentMarkers('claude-code')
  for (const p of agents) {
    const text = read(p)
    const s = splitPrompt(text)
    assert.deepEqual(s.errors, [], p + ': errors')
    assert.equal(s.fragments.length, 1, p + ': fragment count')
    const f = s.fragments[0]
    assert.equal(f.harness, 'claude-code', p + ': harness')
    assert.ok(f.text.trim().startsWith('**Working in scripts.**'), p + ': fragment starts with Working in scripts')
    assert.ok(f.text.includes('REPL tool'), p + ': REPL tool')
    const raw = text.split('\n')
    assert.equal(raw[f.from - 1].trimEnd(), begin, p + ': begin marker line')
    assert.equal(raw[f.to - 1].trimEnd(), end, p + ': end marker line')
    assert.equal(raw[f.from - 2], '', p + ': blank line before begin')
    assert.equal(raw[f.to], '', p + ': blank line after end')
  }
})

test('the shared text of each agent names no harness tool syntax', () => {
  for (const p of agents) {
    const hits = harnessSyntaxHits(sharedLines(read(p)))
    assert.deepEqual(hits, [], listHits(p, hits))
  }
})

test('the Working in scripts block moved into the fragment, not copied', () => {
  for (const p of agents) {
    const dup = sharedLines(read(p)).filter((l) => l.text.startsWith('**Working in scripts.**'))
    assert.deepEqual(dup, [], p + ': shared Working in scripts line')
  }
})

test('the step templates name no harness tool syntax', () => {
  assert.ok(templates.length > 0, 'templates found')
  for (const p of templates) {
    const hits = harnessSyntaxHits(sharedLines(read(p)))
    assert.deepEqual(hits, [], listHits(p, hits))
  }
})

test('cross-references between shared text and fragments still resolve', () => {
  for (const r of ['implementer', 'reviewer', 'saboteur']) {
    assert.ok(fragmentText('.claude/agents/' + r + '.md').includes('**No idle past the cache.**'), r + ': No idle past the cache in fragment')
  }
  assert.ok(sharedText('.claude/agents/implementer.md').includes('in the braced form of **No idle past the cache.**'), 'implementer braced form')
  assert.ok(sharedText('.claude/agents/reviewer.md').includes('under "Working in scripts"'), 'reviewer under Working in scripts')
})

test('Graph first and The check use harness-neutral wording', () => {
  const planner = flat(between(read('.claude/agents/planner.md'), '**Graph first.**', '\n\n'))
  assert.ok(planner.includes("the fff server's `grep`, `multi_grep` and `find_files` when it is configured, else Grep and Glob"), 'planner text search')
  const reviewer = read('.claude/agents/reviewer.md')
  assert.ok(flat(between(reviewer, '**Graph first.**', '\n\n')).includes('text search (Grep and Glob)'), 'reviewer text search')
  const check = flat(between(reviewer, '\n**The check.**', '\n\n'))
  assert.ok(check.includes('pass the line as one quoted argument'), 'reviewer check new wording')
  assert.ok(!check.includes('value of `$`'), 'reviewer check old wording')
})
