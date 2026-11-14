import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const CLI = join(dirname(fileURLToPath(import.meta.url)), '..', 'validate-plan.mjs')

const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
  return p
}

// A temp root holding one backlog item, S1-first-step.md, with id S1.
const makeRoot = () => {
  const root = mkdtempSync(join(tmpdir(), 'validate-plan-'))
  put(root, '.claude/backlog/items/S1-first-step.md', '---\nid: S1\ntitle: "first"\nkind: step\nstatus: planned\norder: 1\n---\n## Evidence\n\n## Decisions\n')
  put(root, '.claude/backlog/items/frontmatter-only.md', '---\nid: S9\ntitle: "nine"\nkind: step\nstatus: planned\norder: 9\n---\n## Evidence\n\n## Decisions\n')
  return root
}

const TASK = (n) => `### Task ${n}: Thing ${n}

**Files:**
- Create: \`a${n}.mjs\`

- [ ] **Step 1: Write it.**
- [ ] **Step 2: Commit** \`feat: thing ${n}\`.
`

const plan = ({ drop = [], tasks = [TASK(1)], extra = '' } = {}) => {
  const parts = {
    goal: '**Goal:** Do the thing.\n',
    spec: '**Spec:** `docs/spec.md`\n',
    backlog: '**Backlog item:** S1\n',
    constraints: '## Global Constraints\n\n- none\n',
    focus: '## Review Focus\n\n- all\n',
    context: '### Context\n\nExcerpts.\n',
    tasks: tasks.join('\n'),
  }
  const order = ['goal', 'spec', 'backlog', 'constraints', 'focus', 'context', 'tasks']
  return `# Plan\n\n${order.filter((k) => !drop.includes(k)).map((k) => parts[k]).join('\n')}${extra}`
}

const validate = (text, root = makeRoot(), ...more) => {
  const file = put(mkdtempSync(join(tmpdir(), 'validate-plan-file-')), 'plan.md', text)
  const r = spawnSync(process.execPath, [CLI, file, '--root', root, ...more], { encoding: 'utf8' })
  return { code: r.status, out: r.stdout, err: r.stderr }
}

test('a minimal valid plan passes with exit 0', () => {
  const r = validate(plan())
  assert.equal(r.code, 0, r.out)
  assert.equal(r.out.trim(), '')
})

test('findings print as "- ✗ <rule> — <message>" and exit 1', () => {
  const r = validate(plan({ drop: ['goal'] }))
  assert.equal(r.code, 1)
  assert.match(r.out, /^- ✗ [a-z-]+ — .+$/m)
})

for (const [drop, needle] of [
  ['goal', '**Goal:**'],
  ['spec', '**Spec:**'],
  ['backlog', '**Backlog item:**'],
  ['constraints', '## Global Constraints'],
  ['focus', '## Review Focus'],
  ['context', '### Context'],
]) {
  test(`a plan without ${needle} exits 1 and names it`, () => {
    const r = validate(plan({ drop: [drop] }))
    assert.equal(r.code, 1)
    assert.ok(r.out.includes(needle), r.out)
    assert.equal(r.out.trim().split('\n').length, 1, r.out)
  })
}

test('a plan with no task heading exits 1', () => {
  const r = validate(plan({ tasks: [] }))
  assert.equal(r.code, 1)
  assert.match(r.out, /### Task N:/)
})

test('tasks numbered 1, 3 report the gap', () => {
  const r = validate(plan({ tasks: [TASK(1), TASK(3)] }))
  assert.equal(r.code, 1)
  assert.match(r.out, /expected Task 2, found Task 3/)
})

test('tasks that do not start at 1 are reported', () => {
  const r = validate(plan({ tasks: [TASK(2)] }))
  assert.equal(r.code, 1)
  assert.match(r.out, /expected Task 1, found Task 2/)
})

test('a task without a **Files:** block names the task', () => {
  const noFiles = TASK(2).replace(/\*\*Files:\*\*\n- Create: `a2.mjs`\n\n/, '')
  const r = validate(plan({ tasks: [TASK(1), noFiles] }))
  assert.equal(r.code, 1)
  assert.match(r.out, /Task 2.*\*\*Files:\*\*/)
  assert.doesNotMatch(r.out, /Task 1/)
})

test('a task with no Commit step names the task', () => {
  const noCommit = TASK(1).replace('Commit', 'Save')
  const r = validate(plan({ tasks: [noCommit] }))
  assert.equal(r.code, 1)
  assert.match(r.out, /Task 1.*Commit/)
})

test('a Commit mention that is not a "- [ ]" step does not count', () => {
  const t = '### Task 1: T\n\n**Files:**\n- Create: `a`\n\nCommit when done.\n\n- [ ] **Step 1: Write it.**\n'
  const r = validate(plan({ tasks: [t] }))
  assert.equal(r.code, 1)
  assert.match(r.out, /Task 1.*Commit/)
})

test('an unknown backlog id is reported with the id', () => {
  const r = validate(plan().replace('**Backlog item:** S1', '**Backlog item:** S99'))
  assert.equal(r.code, 1)
  assert.match(r.out, /S99/)
  assert.match(r.out, /\.claude\/backlog\/items/)
})

test('a backlog id matches by filename prefix or by frontmatter id', () => {
  assert.equal(validate(plan().replace('S1', 'S9')).code, 0)
  assert.equal(validate(plan().replace('S1', '`S1`')).code, 0)
})

test('an id that is only a prefix of another id does not match', () => {
  assert.equal(validate(plan().replace('**Backlog item:** S1', '**Backlog item:** S')).code, 1)
})

test('a **Backlog item:** line with no id is reported', () => {
  const r = validate(plan().replace('**Backlog item:** S1', '**Backlog item:**'))
  assert.equal(r.code, 1)
  assert.match(r.out, /\*\*Backlog item:\*\*/)
})

test('a missing .claude/backlog/items directory reports the id as unknown', () => {
  const r = validate(plan(), mkdtempSync(join(tmpdir(), 'validate-plan-empty-')))
  assert.equal(r.code, 1)
  assert.match(r.out, /S1/)
})

test('headings inside a fenced code block are not headings', () => {
  const fenced = plan({ drop: ['focus', 'context'], extra: '\n```md\n## Review Focus\n### Context\n### Task 2: fake\n```\n' })
  const r = validate(fenced)
  assert.equal(r.code, 1)
  assert.ok(r.out.includes('## Review Focus'))
  assert.ok(r.out.includes('### Context'))
  assert.doesNotMatch(r.out, /Task 2/)
})

test('a Commit step inside a fenced block does not count', () => {
  const t = '### Task 1: T\n\n**Files:**\n- Create: `a`\n\n```\n- [ ] **Step 1: Commit**\n```\n'
  const r = validate(plan({ tasks: [t] }))
  assert.equal(r.code, 1)
  assert.match(r.out, /Task 1.*Commit/)
})

test('a ~~~ fence is honoured and a shorter inner fence does not close a longer one', () => {
  const extra = '\n````md\n```\n## Review Focus\n```\n````\n'
  const r = validate(plan({ drop: ['focus'], extra }))
  assert.equal(r.code, 1)
  assert.ok(r.out.includes('## Review Focus'))
})

test('a valid Owner decisions section passes; absent is fine', () => {
  const ok = plan({ extra: '\n## Owner decisions\n\n- 2026-11-14 — ruled.\n  continued line\n- OPEN — undecided.\n' })
  assert.equal(validate(ok).code, 0)
})

test('an Owner decisions entry without a date or OPEN is reported with its text', () => {
  const bad = plan({ extra: '\n## Owner decisions\n\n- 2026-11-14 — fine.\n- we decided something\n' })
  const r = validate(bad)
  assert.equal(r.code, 1)
  assert.match(r.out, /Owner decisions/)
  assert.match(r.out, /we decided something/)
  assert.doesNotMatch(r.out, /fine/)
})

test('usage errors exit 2 with usage on stderr and nothing on stdout', () => {
  for (const args of [[], ['--root'], ['a.md', 'b.md'], ['--bogus']]) {
    const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' })
    assert.equal(r.status, 2, args.join(' '))
    assert.match(r.stderr, /^usage: validate-plan\.mjs/)
    assert.equal(r.stdout, '')
  }
})

test('an unreadable plan file exits 2', () => {
  const r = spawnSync(process.execPath, [CLI, '/nonexistent/plan.md'], { encoding: 'utf8' })
  assert.equal(r.status, 2)
  assert.equal(r.stdout, '')
})
