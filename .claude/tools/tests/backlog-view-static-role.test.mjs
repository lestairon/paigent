import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

// S52 Task 2: a tree row tags an umbrella step with the count of its child steps.
const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-view', 'static')
const app = readFileSync(join(root, 'app.js'), 'utf8')
const css = readFileSync(join(root, 'style.css'), 'utf8')

const start = app.indexOf('function roleTag(')
assert.ok(start >= 0, 'app.js declares roleTag')
const src = app.slice(start, app.indexOf('\n}\n', start) + 3)
const roleTag = new Function(src + '\nreturn roleTag')()
const DOT = String.fromCharCode(0xb7)

test('a step with child steps is tagged umbrella with the count of child steps only', () => {
  const node = { kind: 'step', children: [{ kind: 'rules' }, { kind: 'step' }, { kind: 'task' }, { kind: 'step' }, { kind: 'part' }] }
  assert.equal(roleTag(node), 'umbrella ' + DOT + ' 2')
})

test('a step with no child steps gets no tag', () => {
  assert.equal(roleTag({ kind: 'step', children: [{ kind: 'task' }, { kind: 'part' }, { kind: 'rules' }] }), null)
})

test('a step with no children key gets no tag', () => {
  assert.equal(roleTag({ kind: 'step' }), null)
})

test('a criterion with step children and a task get no tag', () => {
  assert.equal(roleTag({ kind: 'criterion', children: [{ kind: 'step' }] }), null)
  assert.equal(roleTag({ kind: 'task', children: [{ kind: 'step' }] }), null)
})

test('roleTag writes the dot as an escape and needs nothing outside itself', () => {
  assert.ok(!src.includes(DOT), 'no literal middle dot in roleTag')
})

test('renderRow appends the role span after the title and before the badges', () => {
  const from = app.indexOf('function renderRow(')
  assert.ok(from >= 0)
  const next = app.indexOf('\nfunction ', from + 1)
  const body = app.slice(from, next)
  const call = body.indexOf('roleTag(node)')
  const span = body.indexOf("el('span', 'role'")
  const title = body.indexOf("'title'")
  const badge = body.indexOf('badgeEl')
  assert.ok(call >= 0 && span >= 0, 'renderRow calls roleTag(node) and builds the role span')
  assert.ok(title >= 0 && title < call, 'the call comes after the title span')
  assert.ok(call < badge, 'the call comes before the badges')
})

test('style.css has a .role rule in the muted colour', () => {
  const m = /(?:^|\n)\.role\s*\{([^}]*)\}/.exec(css)
  assert.ok(m, '.role rule exists')
  assert.ok(m[1].includes('var(--muted)'))
})
