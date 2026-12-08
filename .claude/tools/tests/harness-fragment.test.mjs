import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fragmentMarkers, splitPrompt, sharedLines, HARNESS_SYNTAX, harnessSyntaxHits } from '../lib/harness-fragment.mjs'

const B = '<!-- harness:claude-code begin -->'
const E = '<!-- harness:claude-code end -->'
const sample = '---\nname: x\n---\n\nshared one\n\n' + B + '\n\nfrag text\n\n' + E + '\n\nshared two\n'

test('fragmentMarkers gives the exact begin and end lines', () => {
  assert.deepEqual(fragmentMarkers('claude-code'), { begin: B, end: E })
})

test('splitPrompt marks frontmatter, fragment and shared lines', () => {
  const r = splitPrompt(sample)
  assert.deepEqual(r.errors, [])
  assert.equal(r.lines.length, 13)
  assert.deepEqual(r.lines.map((l) => l.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13])
  const where = (n) => r.lines.find((l) => l.n === n).where
  for (const n of [1, 2, 3]) assert.equal(where(n), 'frontmatter', 'line ' + n)
  for (const n of [7, 8, 9, 10, 11]) assert.equal(where(n), 'fragment', 'line ' + n)
  for (const n of [4, 5, 6, 12, 13]) assert.equal(where(n), 'shared', 'line ' + n)
  assert.equal(r.lines[4].text, 'shared one')
  assert.deepEqual(r.fragments, [{ harness: 'claude-code', from: 7, to: 11, text: '\nfrag text\n' }])
})

test('no leading --- line means no frontmatter', () => {
  const r = splitPrompt('name: x\n---\nbody\n')
  assert.deepEqual(r.errors, [])
  assert.ok(r.lines.every((l) => l.where === 'shared'))
})

test('an unclosed frontmatter is an error', () => {
  const r = splitPrompt('---\nname: x\nbody\n')
  assert.deepEqual(r.errors, ['frontmatter is not closed'])
})

test('end without begin', () => {
  assert.deepEqual(splitPrompt('a\nb\n' + E + '\n').errors, ['line 3: end without begin'])
})

test('begin inside fragment', () => {
  const r = splitPrompt(B + '\nx\n<!-- harness:other begin -->\n' + E + '\n')
  assert.deepEqual(r.errors, ['line 3: begin inside fragment'])
})

test('end names a different harness than its begin', () => {
  const r = splitPrompt('x\n' + B + '\ny\n<!-- harness:other end -->\n')
  assert.deepEqual(r.errors, ['line 4: end names other, begin named claude-code'])
})

test('a begin never closed', () => {
  const r = splitPrompt('x\n\n' + B + '\ny\n')
  assert.deepEqual(r.errors, ['line 3: fragment is not closed'])
})

test('a marker counts only as a whole line; trailing spaces are trimmed', () => {
  const r = splitPrompt('see ' + B + ' here\n' + B + '   \ny\n' + E + '\n')
  assert.deepEqual(r.errors, [])
  assert.equal(r.lines[0].where, 'shared')
  assert.deepEqual(r.fragments.map((f) => [f.from, f.to]), [[2, 4]])
})

test('sharedLines returns only shared lines', () => {
  assert.deepEqual(sharedLines(sample), [
    { n: 4, text: '' }, { n: 5, text: 'shared one' }, { n: 6, text: '' }, { n: 12, text: '' }, { n: 13, text: 'shared two' },
  ])
})

test('HARNESS_SYNTAX names the patterns in order', () => {
  assert.deepEqual(HARNESS_SYNTAX.map((p) => p.name), ['tools-call', 'shell-tag', 'template-value', 'Poll', 'REPL', 'preview', 'allSettled', 'dispatched', 'nothrow', 'timeout', 'mcp-name'])
})

const one = (text) => harnessSyntaxHits([{ n: 1, text }])

test('each positive sample hits its pattern', () => {
  const pos = [
    ['tools-call', '`tools.Grep`'], ['tools-call', '`tools.<name>(input)`'], ['tools-call', "`tools['x']`"],
    ['shell-tag', 'through `$` itself'], ['template-value', 'a `${}` value'], ['Poll', 'wait with Poll'],
    ['REPL', 'the REPL tool'], ['preview', 'return preview(out)'], ['allSettled', 'Promise.allSettled'],
    ['dispatched', '(dispatched #N)'], ['nothrow', '.nothrow()'], ['timeout', '.timeout(200000)'], ['mcp-name', 'mcp__fff__grep'],
  ]
  for (const [name, text] of pos) assert.deepEqual(one(text).map((h) => h.name), [name], name + ': ' + text)
})

test('negative samples give no hits', () => {
  const neg = [
    'run `echo TREE=$(node .claude/tools/check-record.mjs key)` ', 'bash "$CLAUDE_PROJECT_DIR/.claude/hooks/x.sh"',
    'the scripts in `.claude/tools/` ', 'You have no graph tools. The planner', 'text search (Grep and Glob)',
    'index_status reports', 'a REPLY', 'polls the marker',
  ]
  for (const text of neg) assert.deepEqual(one(text), [], text)
})

test('hits: one per pattern per line, in line then pattern order, with n and text', () => {
  assert.deepEqual(one('tools.Grep and tools.Glob'), [{ n: 1, name: 'tools-call', text: 'tools.Grep and tools.Glob' }])
  const hits = harnessSyntaxHits([{ n: 3, text: 'plain' }, { n: 7, text: 'wait with Poll in the REPL' }, { n: 9, text: 'x.nothrow()' }])
  assert.deepEqual(hits, [
    { n: 7, name: 'Poll', text: 'wait with Poll in the REPL' },
    { n: 7, name: 'REPL', text: 'wait with Poll in the REPL' },
    { n: 9, name: 'nothrow', text: 'x.nothrow()' },
  ])
})
