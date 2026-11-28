import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

// S49 Task 6 (R3, R4): Now as the default right pane, and the plain-title helpers it uses.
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

const document = {
  createElement: (tag) => ({
    tag, className: '', textContent: '', title: '', children: [], dataset: {}, style: {},
    appendChild(c) { this.children.push(c); return c },
    append(...cs) { this.children.push(...cs) },
    addEventListener(n, f) { if (n === 'click') this.onclick = f },
  }),
}
const selected = []
const select = (id) => { selected.push(id) }
const load = () => {
  const src = fnJs('function el(') + '\n}\n' +
    between('// Plain titles (S49', '// end of the plain titles') + '\n' +
    between('// Now (S49', '// end of the Now code') + '\n'
  return new Function('document', 'select', src + 'return { splitIds, leadOf, fmtTokens, fmtSeconds, nowEl }')(document, select)
}
const texts = (node, out = []) => {
  if (node.textContent) out.push(node.textContent)
  for (const c of node.children || []) texts(c, out)
  return out
}
const find = (node, cls, out = []) => {
  if (String(node.className).split(' ').includes(cls)) out.push(node)
  for (const c of node.children || []) find(c, cls, out)
  return out
}
const has = (node, s) => texts(node).join('\n').includes(s)
const fieldOf = (node, label) => find(node, 'now-field').find((f) => f.children[0]?.textContent === label)

test('splitIds: the id-stripping rule', () => {
  const { splitIds } = load()
  assert.deepEqual(splitIds('Cargo gate (S31-D20)'), { lead: 'Cargo gate', ids: ['S31-D20'] })
  assert.deepEqual(splitIds('Fix the pairs (S44-D6, S44-D7)'), { lead: 'Fix the pairs', ids: ['S44-D6', 'S44-D7'] })
  assert.deepEqual(splitIds('Page fixes (S44 walk)'), { lead: 'Page fixes (S44 walk)', ids: [] })
  assert.deepEqual(splitIds('No ids here'), { lead: 'No ids here', ids: [] })
  assert.deepEqual(splitIds('(S1)'), { lead: '(S1)', ids: [] })
  assert.deepEqual(splitIds('Two groups (S44/T3) (R2)'), { lead: 'Two groups', ids: ['S44/T3', 'R2'] })
})

test('leadOf: cut at the first clause, ids to the tag, the whole kept', () => {
  const { leadOf } = load()
  const s47 = 'Fix the two faults the owner found walking the S44 page: the visited list at the top of the pane shows each view once, and a revisited view moves to the end; the small muted text is readable, with --label at 12px and --muted at #a9aeb7 (8.13:1 on the page background).'
  const a = leadOf(s47)
  assert.equal(a.lead, 'Fix the two faults the owner found walking the S44 page')
  assert.equal(a.cut, true)
  assert.deepEqual(a.ids, [])
  assert.equal(leadOf('Short goal.').cut, false)
  assert.equal(leadOf('Short goal.').lead, 'Short goal.')
  const b = leadOf('Do X (S44-D6) now.')
  assert.equal(b.lead, 'Do X now.')
  assert.deepEqual(b.ids, ['S44-D6'])
  assert.equal(b.cut, false)
  const long = ('word ').repeat(60).trim()
  assert.equal(long.length, 299)
  const c = leadOf(long + 'x')
  assert.equal(c.cut, true)
  assert.ok(c.lead.endsWith('…'), c.lead)
  const body = c.lead.slice(0, -1)
  assert.ok(body.length <= 160, 'cut at or before 160: ' + body.length)
  assert.equal((long + 'x')[body.length], ' ', 'cut at a space')
})

test('fmtSeconds and fmtTokens', () => {
  const { fmtSeconds, fmtTokens } = load()
  assert.equal(fmtSeconds(42), '42 s')
  assert.equal(fmtSeconds(75), '1 min')
  assert.equal(fmtSeconds(3900), '1 h 05 min')
  assert.equal(fmtTokens(1234567), '1,234,567 tokens')
})

const SAMPLE = {
  steps: [{
    id: 'S9',
    title: 'v0-E world substance',
    task: { k: 3, of: 5, n: 4, title: 'Homes (S9-D2)' },
    state: { rung: 'committed', plain: 'built, not yet review clean' },
    progress: [{ n: 1, state: 'done' }, { n: 2, state: 'done' }, { n: 4, state: 'current' }, { n: 5, state: 'todo' }, { n: 6, state: 'todo' }],
    waiting: null,
    spent: { tokens: 1500, seconds: 75, unreadable: 1 },
    last: { date: '2026-11-27', time: '14:05' },
  }],
}

test('Now renders a step in flight from sample data', () => {
  const { nowEl } = load()
  const box = nowEl(SAMPLE)
  assert.equal(box.className, 'unit now')
  for (const s of ['S9', 'v0-E world substance', 'in flight', 'Task 3 of 5: Homes', 'built, not yet review clean',
    'none recorded', '1,500 tokens · 1 min', '1 cost row unreadable', '2026-11-27 14:05']) {
    assert.ok(has(box, s), s)
  }
  const ids = find(box, 'unit-id').map((n) => n.textContent)
  assert.ok(ids.includes('T4') && ids.includes('S9-D2'), ids.join(','))
  const segs = find(box, 'now-seg')
  assert.deepEqual(segs.map((s) => s.className), ['now-seg done', 'now-seg done', 'now-seg current', 'now-seg todo', 'now-seg todo'])
  assert.equal(segs[2].title, 'T4 current')
  selected.length = 0
  find(box, 'now-task')[0].onclick()
  find(box, 'now-name')[0].onclick()
  assert.deepEqual(selected, ['S9/T4', 'S9'])
})

test('Now: every missing field reads not recorded (R4)', () => {
  const { nowEl } = load()
  const bare = nowEl({ steps: [{ id: 'S1', title: 't', task: null, state: null, progress: null, waiting: null, spent: null, last: null }] })
  for (const label of ['Task', 'State', 'Spent so far', 'Last change']) {
    const f = fieldOf(bare, label)
    assert.ok(f, label)
    assert.equal(texts(f.children[1]).join(''), 'not recorded', label)
    assert.ok(f.children[1].className.includes('muted') || find(f.children[1], 'muted').length > 0, label + ' muted')
  }
  assert.equal(texts(fieldOf(bare, 'Waiting on you').children[1]).join(''), 'none recorded')
  assert.equal(fieldOf(bare, 'Progress'), undefined)
  assert.equal(find(bare, 'now-progress').length, 0)

  const unread = nowEl({ steps: [{ ...SAMPLE.steps[0], spent: { tokens: null, seconds: null, unreadable: 2 } }] })
  const spent = texts(fieldOf(unread, 'Spent so far').children[1]).join('')
  assert.ok(spent.includes('not recorded') && spent.includes('2 cost rows unreadable'), spent)
  assert.ok(!spent.includes('0 tokens'), spent)

  const done = nowEl({ steps: [{ ...SAMPLE.steps[0], task: { allDone: true, of: 7 } }] })
  assert.ok(has(done, 'All 7 tasks complete'))

  const stop = nowEl({ steps: [{ ...SAMPLE.steps[0], waiting: { kind: 'owner stop', text: 'T3 owner stop: x' } }] })
  assert.ok(has(stop, 'T3 owner stop: x'))
  assert.ok(!has(stop, 'none recorded'))
})

test('Now: no step in flight', () => {
  const { nowEl } = load()
  const box = nowEl({ steps: [] })
  assert.ok(has(box, 'no step in flight'))
  assert.equal(find(box, 'now-step').length, 0)
})

test('showNow fetches /api/now and claims a request number', () => {
  const fn = fnJs('async function showNow(')
  assert.ok(fn.length > 0, 'showNow')
  assert.ok(fn.includes("fetch('/api/now')"))
  assert.ok(fn.includes('const seq = (requestSeq += 1)'))
  assert.ok(fn.includes('seq !== requestSeq'))
  assert.ok(!fn.includes('++requestSeq'))
  assert.ok(fn.includes('paneEl.replaceChildren(navBarEl(), '))
  assert.equal(js.split('++requestSeq').length - 1, 2)
  assert.ok(!js.includes('visited'))
})
