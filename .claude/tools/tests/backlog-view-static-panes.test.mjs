import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ladderOf, paneRows, safeOf } from '../lib/unit-pane.mjs'

// S49 Task 7 (R3, R5): the task pane reads for a person; every other kind but step renders as before.
const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-view', 'static')
const js = readFileSync(join(dir, 'app.js'), 'utf8')

const between = (start, end) => {
  const at = js.indexOf(start)
  if (at < 0) return ''
  const stop = js.indexOf(end, at)
  return stop < 0 ? '' : js.slice(at, stop + end.length)
}
const fnJs = (sig) => {
  const at = js.indexOf(sig)
  return at < 0 ? '' : js.slice(at, js.indexOf('\n}\n', at))
}
const upTo = (start, end) => {
  const at = js.indexOf(start)
  if (at < 0) return ''
  const stop = js.indexOf(end, at)
  return stop < 0 ? '' : js.slice(at, stop)
}

const document = {
  createElement: (tag) => ({
    tag, className: '', textContent: '', title: '', children: [], dataset: {}, style: {},
    appendChild(c) { this.children.push(c); return c },
    append(...cs) { this.children.push(...cs) },
    addEventListener(n, f) { if (n === 'click') this.onclick = f },
  }),
}

const load = () => {
  const rendered = []
  const paneEl = {
    replaced: [], appended: [],
    replaceChildren(...cs) { this.replaced.push(cs); this.appended = [] },
    appendChild(c) { this.appended.push(c); return c },
  }
  const stubs = {
    document,
    treeData: null,
    select: () => {},
    openFile: () => {},
    paneEl,
    navBarEl: () => document.createElement('nav'),
    setRendered: (e, html) => { e.html = html; rendered.push(e) },
    wireLinks: () => {},
    badgeEl: (b) => document.createElement('span'),
    currentFile: null,
    currentRoot: null,
  }
  const src = fnJs('function el(') + '\n}\n' +
    between('// Plain titles (S49', '// end of the plain titles') + '\n' +
    upTo('function unitLineEl(', 'function renderPane(') + '\n' +
    fnJs('function renderPane(') + '\n}\n'
  const names = Object.keys(stubs)
  const api = new Function(...names, src + 'return { renderUnit, renderPane }')(...names.map((n) => stubs[n]))
  return { ...api, paneEl, rendered }
}

const walk = (node, out = []) => {
  out.push(node)
  for (const c of node.children || []) walk(c, out)
  return out
}
const texts = (node) => walk(node).map((n) => n.textContent).filter((t) => t)
const find = (node, cls) => walk(node).filter((n) => String(n.className).split(' ').includes(cls))
const has = (node, s) => texts(node).join('\n').includes(s)

const record = (over = {}) => ({
  id: 'S44/T3', kind: 'task', root: 'main',
  title: 'Unit pane wiring (S31-D20)',
  why: 'the task pane reads its records.',
  ladder: ladderOf({ kind: 'task', rung: 'committed' }),
  safe: { hard: 'pass', findings: { critical: 0, important: 1, minor: 2, unrated: 0 }, worldFiles: 0, pinned: 'none' },
  history: [
    { date: '2026-11-27', time: '10:00', text: 'T3 fix round: a', source: { kind: 'history', path: 'x/progress.md' } },
    { date: '2026-11-27', time: '11:00', text: 'T4 fix round: mentions T3', source: { kind: 'history', path: 'x/progress.md' } },
    { date: '2026-11-27', time: '12:00', text: 'branch fix wave 1: b', source: { kind: 'history', path: 'x/progress.md' } },
  ],
  links: ['x/task-3-review.md'],
  ...over,
})
const rowsOf = (over) => paneRows(record(over), { show: true })
const taskBox = (over) => load().renderUnit({ rows: rowsOf(over) }, 'task', 'S44/T3')

test('the harness rows: safeOf and the record shape', () => {
  assert.equal(typeof safeOf, 'function')
  const rows = rowsOf()
  assert.deepEqual(rows.map((r) => r.row), ['name', 'summary', 'ladder', 'changed', 'safe', 'history', 'deferred', 'links'])
})

test('task pane: the lead, the id tag, the why', () => {
  const box = taskBox()
  assert.ok(has(box, 'Unit pane wiring'))
  assert.ok(find(box, 'unit-id').some((n) => n.textContent === 'S31-D20'))
  const lead = find(box, 'unit-lead')
  assert.equal(lead.length, 1)
  assert.equal(lead[0].tag, 'div')
  assert.ok(String(lead[0].className).split(' ').includes('unit-line'))
  assert.ok(!lead[0].textContent.includes('(S31-D20)'), lead[0].textContent)
  assert.equal(lead[0].textContent, 'Unit pane wiring')
  const prose = find(box, 'unit-prose')
  assert.equal(prose.length, 1)
  assert.equal(prose[0].textContent, 'why: the task pane reads its records.')
})

test('task pane: a missing why is left out', () => {
  const box = taskBox({ why: null })
  assert.ok(!texts(box).some((t) => t.startsWith('why:')))
  assert.equal(find(box, 'unit-prose').length, 0)
})

test('task pane: ladder in plain words, the reached rung marked', () => {
  const rungs = find(taskBox(), 'unit-rung')
  assert.deepEqual(rungs.map((n) => n.textContent), ['brief written', '▶ built', 'checks pass', 'reviewed, clean', 'merged'])
  assert.deepEqual(rungs.map((n) => String(n.className).split(' ').includes('reached')), [false, true, false, false, false])
})

test('task pane: one sentence per safe fact', () => {
  const facts = find(taskBox(), 'unit-fact')
  assert.deepEqual(facts.map((n) => n.textContent), ['checks passed', '1 important and 2 minor findings', 'no world code touched', 'no pinned value changed'])
})

test("task pane: History, Deferred and Links are closed folds with counts; History shows only this task's lines", () => {
  const box = taskBox()
  const folds = find(box, 'unit-fold')
  assert.ok(folds.every((f) => f.tag === 'details'))
  assert.deepEqual(folds.map((f) => f.children[0].tag), ['summary', 'summary'])
  assert.deepEqual(folds.map((f) => f.children[0].textContent), ['History (2)', 'Links (1)'])
  const kept = find(folds[0], 'unit-text').map((n) => n.textContent)
  assert.deepEqual(kept, ['T3 fix round: a', 'branch fix wave 1: b'])
  assert.ok(!has(box, 'T4 fix round'))
  assert.equal(find(box, 'unit-deferred').length, 0)
  for (const d of walk(box).filter((n) => n.tag === 'details')) assert.ok(!d.open)
  assert.equal(find(box, 'unit-label').length, 4, 'folded rows draw no h4')
})

test('task pane: a task id that names no task filters nothing', () => {
  const box = load().renderUnit({ rows: rowsOf() }, 'task', 'S44')
  assert.deepEqual(find(box, 'unit-fold')[0].children[0].textContent, 'History (3)')
})

test("task pane: the plan text is folded under its summary, closed", () => {
  const { renderPane, paneEl, rendered } = load()
  renderPane({ kind: 'task', id: 'S44/T3', unit: { rows: rowsOf() }, header: [['step', 'S44']], bodyHtml: '<p>x</p>', links: [] })
  const plan = paneEl.appended.filter((c) => String(c.className).split(' ').includes('unit-plan'))
  assert.equal(plan.length, 1)
  assert.equal(plan[0].tag, 'details')
  assert.equal(plan[0].className, 'unit-row unit-fold unit-plan')
  assert.equal(plan[0].children[0].tag, 'summary')
  assert.equal(plan[0].children[0].textContent, "The plan's text for this task")
  assert.equal(rendered.length, 1)
  assert.equal(plan[0].children[1], rendered[0])
  assert.equal(rendered[0].html, '<p>x</p>')
  assert.ok(!plan[0].open)
  assert.ok(!paneEl.appended.includes(rendered[0]), 'the body is not appended on its own')
  const unit = paneEl.appended.find((c) => c.className === 'unit')
  assert.ok(find(unit, 'unit-lead').length === 1, 'renderPane passes the id: the task layout is drawn')
  assert.equal(find(unit, 'unit-fold')[0].children[0].textContent, 'History (2)')
})

test('task pane: reading order (R3)', () => {
  const box = taskBox()
  assert.deepEqual(box.children.map((c) => c.className), [
    'unit-row unit-name', 'unit-row unit-ladder', 'unit-row unit-safe', 'unit-row unit-changed',
    'unit-row unit-fold unit-history', 'unit-row unit-fold unit-links',
  ])
})

test('other kinds render as before', () => {
  const rows = paneRows({
    id: 'S44', kind: 'criterion', root: 'main', title: 'A criterion (S31-D20)', why: 'because.',
    ladder: ladderOf({ kind: 'criterion', rung: 'planned', children: [] }),
    history: record().history, links: ['x/a.md'],
  }, { show: true })
  const { renderUnit, renderPane, paneEl, rendered } = load()
  const box = renderUnit({ rows }, 'criterion', 'S44')
  const live = rows.filter((r) => (r.lines || []).length > 0)
  assert.deepEqual(box.children.map((c) => c.tag), live.map(() => 'section'))
  assert.deepEqual(box.children.map((c) => c.className), live.map((r) => 'unit-row unit-' + r.row))
  assert.deepEqual(box.children.map((c) => c.children[0].textContent), live.map((r) => r.label))
  assert.equal(find(box, 'unit-fold').length, 0)
  assert.equal(find(box, 'unit-lead').length, 0)
  assert.equal(find(box, 'unit-rung').length, 0)
  assert.equal(find(box, 'unit-fact').length, 0)
  assert.ok(has(box, 'T4 fix round'))
  renderPane({ kind: 'criterion', id: 'S44', unit: { rows }, header: [], bodyHtml: '<p>y</p>', links: [] })
  assert.ok(paneEl.appended.includes(rendered[0]), 'a non-task body is appended as before')
  assert.equal(paneEl.appended.filter((c) => String(c.className).includes('unit-plan')).length, 0)
})

test('app.js pins: renderUnit keeps the S44-D4 order and its row checks', () => {
  const start = js.indexOf('function renderUnit(')
  const body = js.slice(start, js.indexOf('\n}\n', start))
  assert.ok(start >= 0 && body.length > 0)
  const check = body.search(/\.length\s*===\s*0\)\s*continue/)
  assert.ok(check >= 0, body)
  assert.ok(check < body.indexOf("el('section'"), body)
  assert.ok(check < body.indexOf('box.appendChild(sec)'), body)
  assert.ok(body.includes("row.row === 'changed'"))
  assert.ok(body.includes("row.row === 'history'"))
  assert.ok(js.includes('renderUnit(pane.unit, pane.kind, pane.id)'))
})
