import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const CLI = join(HERE, '..', 'validate-plan.mjs')
const GOOD = join(HERE, 'fixtures', 'rules', 'spec-good.md')
const BAD = join(HERE, 'fixtures', 'rules', 'spec-bad.md')
const PIPELINE = join(HERE, '..', '..', '..', 'docs', 'superpowers', 'specs', '2026-11-24-pipeline-from-studies-design.md')

const run = (argv) => {
  const r = spawnSync(process.execPath, [CLI, ...argv], { encoding: 'utf8' })
  return { code: r.status, out: r.stdout, err: r.stderr }
}

test('--rules on spec-bad.md: exit 1, one line per check id', () => {
  const r = run(['--rules', BAD])
  assert.equal(r.code, 1)
  const lines = r.out.trimEnd().split('\n')
  assert.deepEqual(lines.map((l) => /^- ✗ (\S+) — /.exec(l)?.[1]), ['rule-format', 'rule-stage', 'rule-id', 'rule-quote'])
})

test('--rules on spec-good.md and on the real pipeline spec: exit 0, no output', () => {
  for (const p of [GOOD, PIPELINE]) {
    const r = run(['--rules', p])
    assert.equal(r.code, 0, p)
    assert.equal(r.out, '', p)
  }
})

test('--rules usage errors exit 2', () => {
  for (const argv of [['--rules'], ['--rules', 'a.md', '--split', 'b.md'], ['plan.md', '--rules', 'a.md'], ['--rules', 'a.md', 'plan.md'], ['--rules', 'a.md', '--rules', 'b.md']]) {
    const r = run(argv)
    assert.equal(r.code, 2, argv.join(' '))
    assert.match(r.err, /^usage: validate-plan\.mjs/, argv.join(' '))
  }
})

test('--rules on a missing file: exit 2, cannot read', () => {
  const r = run(['--rules', join(HERE, 'fixtures', 'rules', 'no-such-spec.md')])
  assert.equal(r.code, 2)
  assert.equal(r.out, '')
  assert.match(r.err, /^validate-plan: cannot read /)
})

// Plan mode: the trace checks on a temp root (items, spec, proposal written here).
const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
  return p
}

const SPEC = [
  '# Lanes Design',
  '',
  '**Stages:** plan, run',
  '',
  '## 1. Intent',
  '',
  'Nothing here is a rule.',
  '',
  '## 2. Lanes',
  '',
  '### 2.1 One lane',
  '',
  'At most one lane at a time touches economy.',
  '',
  '#### Rules',
  'Group: one economy lane.',
  '',
  '- **R1 One economy lane** · stage: run · [call]',
  '  - Never: two lanes touch economy (§2.1)',
  '  - Says: "At most one lane at a time touches economy."',
  '',
  '## 3. Merges',
  '',
  '### 3.1 Checked trees',
  '',
  'A lane merges only checked trees.',
  '',
  '#### Rules',
  'Group: checked trees.',
  '',
  '- **R2 Checked before merge** · stage: run · [owner]',
  '  - Must: pass the full check before merging (§3.1)',
  '  - Says: "A lane merges only checked trees."',
  '',
  '## 4. Other',
  '',
  '### 4.1 Elsewhere',
  '',
  'Plans name their spec.',
  '',
  '#### Rules',
  'Group: elsewhere.',
  '',
  '- **R3 Plans name specs** · stage: plan · [call]',
  '  - Must: name the spec (§4.1)',
  '  - Says: "Plans name their spec."',
  '',
].join('\n')

const PROPOSAL = [
  '# Lanes Split Proposal',
  '',
  '**Backlog item:** P1',
  '',
  '**Spec:** `docs/spec.md`',
  '',
  '**Version:** 1',
  '',
  '## Parts',
  '',
  '### P1: Lanes',
  '**Covers:** §2',
  '**Becomes:** C1',
  '',
  '### P2: The rest',
  '**Covers:** §1, §3, §4',
  '**Becomes:** —',
  '',
].join('\n')

const item = (id, status, extra = []) =>
  ['---', `id: ${id}`, `title: "${id}"`, 'kind: step', `status: ${status}`, 'order: 1', ...extra, '---', '## Evidence', '', '## Decisions', ''].join('\n')

const makeRoot = ({ status = 'planned', spec = SPEC, specField = 'docs/spec.md' } = {}) => {
  const root = mkdtempSync(join(tmpdir(), 'validate-plan-rules-'))
  put(root, '.claude/backlog/items/S2-second.md', item('S2', status, [`spec: ${specField}`]))
  if (spec !== null) put(root, 'docs/spec.md', spec)
  return root
}

// C1 is a child of P1; withSplit gives P1 its split: proposal.
const makeChildRoot = ({ withSplit }) => {
  const root = mkdtempSync(join(tmpdir(), 'validate-plan-rules-child-'))
  put(root, '.claude/backlog/items/P1-parent.md', item('P1', 'in-progress', withSplit ? ['split: docs/split.md', 'spec: docs/spec.md'] : ['spec: docs/spec.md']))
  put(root, '.claude/backlog/items/C1-child.md', item('C1', 'planned', ['parent: P1', 'spec: docs/spec.md']))
  put(root, 'docs/spec.md', SPEC)
  if (withSplit) put(root, 'docs/split.md', PROPOSAL)
  return root
}

const plan = (itemId, header = '') =>
  [
    '# Plan',
    '',
    '**Goal:** Do the thing.',
    '',
    '**Spec:** `docs/spec.md`',
    '',
    `**Backlog item:** ${itemId}`,
    '',
    '## Global Constraints',
    '',
    '- none',
    '',
    '## Review Focus',
    '',
    '- all',
    '',
    header,
    '### Context',
    '',
    'Excerpts.',
    '',
    '### Task 1: Thing',
    '',
    '**Files:**',
    '- Create: `tools/lib/a.mjs`',
    '',
    '- [ ] **Step 1: Write it.**',
    '- [ ] **Step 2: Commit** `feat: thing`.',
    '',
  ].join('\n')

const trace = (cells) => ['### Rule trace', '', '| Task | Rules |', '|---|---|', `| 1 | ${cells} |`, '', '### Readings', '', '- none', ''].join('\n')

const validate = (text, root) => {
  const file = put(mkdtempSync(join(tmpdir(), 'validate-plan-rules-file-')), 'plan.md', text)
  const r = spawnSync(process.execPath, [CLI, file, '--root', root], { encoding: 'utf8' })
  return { code: r.status, out: r.stdout }
}

const TRACE_IDS = /^- ✗ (trace-missing|trace-task|trace-unknown|trace-untraced|reading-id) — /m
const untraced = (out) => out.split('\n').filter((l) => l.startsWith('- ✗ trace-untraced — '))

test('an open item whose spec has rules, plan without ### Rule trace: trace-missing, exit 1', () => {
  const r = validate(plan('S2'), makeRoot())
  assert.equal(r.code, 1, r.out)
  assert.match(r.out, /^- ✗ trace-missing — the plan has no `### Rule trace` section/m)
})

test('the same plan with a full trace and - none readings: no trace line, exit 0', () => {
  const r = validate(plan('S2', trace('R1, R2, R3')), makeRoot())
  assert.equal(r.code, 0, r.out)
  assert.equal(r.out, '')
})

test('the same item closed: no trace line', () => {
  const r = validate(plan('S2'), makeRoot({ status: 'closed' }))
  assert.doesNotMatch(r.out, TRACE_IDS)
  assert.equal(r.code, 0, r.out)
})

test('a spec with no rules block, or a spec: file that is missing: no trace line', () => {
  for (const root of [makeRoot({ spec: '# Plain\n\n## 1. Intent\n\nNo rules.\n' }), makeRoot({ spec: null }), makeRoot({ specField: '../docs/spec.md' })]) {
    const r = validate(plan('S2'), root)
    assert.doesNotMatch(r.out, TRACE_IDS)
    assert.equal(r.code, 0, r.out)
  }
})

test("a child item is asked only about the rules under its part's sections", () => {
  const r = validate(plan('C1', trace('R3')), makeChildRoot({ withSplit: true }))
  assert.equal(r.code, 1, r.out)
  const lines = untraced(r.out)
  assert.equal(lines.length, 1, r.out)
  assert.match(lines[0], /^- ✗ trace-untraced — R1 /)
  assert.doesNotMatch(lines[0], /scope: all rules/)
})

test("a child whose parent has no split: is asked about every rule, with the scope note", () => {
  const r = validate(plan('C1', trace('R3')), makeChildRoot({ withSplit: false }))
  assert.equal(r.code, 1, r.out)
  const lines = untraced(r.out)
  assert.deepEqual(lines.map((l) => /^- ✗ trace-untraced — (R\d+) /.exec(l)?.[1]), ['R1', 'R2'], r.out)
  for (const l of lines) assert.match(l, /; scope: all rules \(part not found\)$/)
})
