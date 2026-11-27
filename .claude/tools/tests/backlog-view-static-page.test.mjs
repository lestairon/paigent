import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

// S44 Task 5 (S20-D4, S20-D3): one shared rhythm for the pane, and the brief at a reading width.
const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-view', 'static')
const js = readFileSync(join(dir, 'app.js'), 'utf8')
const css = readFileSync(join(dir, 'style.css'), 'utf8')

// The body of the first rule whose selector list is exactly sel ('' when there is none).
const rule = (sel) => {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const m = new RegExp('(?:^|\\n)' + esc + '\\s*\\{([^}]*)\\}').exec(css)
  return m ? m[1] : ''
}

test('style.css opens with one :root block defining the spacing scale and the shared values', () => {
  assert.ok(css.trimStart().startsWith(':root'), 'style.css opens with :root')
  assert.equal(css.split(':root').length - 1, 1, 'one :root block')
  const root = rule(':root')
  for (const p of ['--s1', '--s2', '--s3', '--s4', '--label', '--rule', '--box']) {
    assert.match(root, new RegExp(p + '\\s*:'), p)
  }
})

test('the unit rows, labels and tables use the spacing scale', () => {
  for (const sel of ['.unit-row', '.unit-label', 'table']) {
    assert.match(rule(sel), /var\(--s\d\)/, sel)
  }
  assert.match(rule('.unit-label'), /var\(--label\)/)
  assert.match(rule('.unit-row'), /1px solid var\(--rule\)/)
})

test('.body has a reading measure in ch', () => {
  assert.match(rule('.body'), /max-width:\s*\d+ch/)
})

test('the links under the pane are a list of li items, not bare buttons in a row', () => {
  const pane = js.slice(js.indexOf('function renderPane('), js.indexOf('function wireLinks('))
  const at = pane.indexOf('const links =')
  assert.ok(at >= 0, 'a links block')
  const links = pane.slice(at)
  assert.match(links, /el\('ul', 'links'\)/)
  assert.ok(links.includes("el('li'"), 'li items')
  assert.ok(!/links\.append(?:Child)?\(btn/.test(links), 'no bare button appended to the block')
  assert.ok(links.includes("'not servable'"), 'disabled links stay marked')
})

test('HTML still goes in only through the two setRendered calls', () => {
  assert.equal(js.split('setRendered(').length - 1 - 1, 2)
  assert.equal(js.split('innerHTML').length - 1, 1)
})

// S44 Task 6 (S20-D5, S20-D6): Changed shows its totals with the list collapsed; History is a
// plain dated list with long lines cut. The pane data (paneRows, paneText) keeps every line.
const unitJs = () => js.slice(js.indexOf('function unitLineEl('), js.indexOf('function renderPane('))
const renderUnitJs = () => {
  const at = js.indexOf('function renderUnit(')
  return at < 0 ? '' : js.slice(at, js.indexOf('\n}\n', at))
}

test('renderUnit special-cases the changed and history rows', () => {
  const ru = renderUnitJs()
  assert.ok(ru.length > 0, 'renderUnit')
  assert.match(ru, /row\.row === 'changed'/)
  assert.match(ru, /row\.row === 'history'/)
})

test('the Changed list after its totals line goes in one details counted in files or commits', () => {
  const u = unitJs()
  const at = u.indexOf('function changedEls(')
  assert.ok(at >= 0, 'changedEls')
  const ch = u.slice(at, u.indexOf('\n}\n', at))
  assert.match(ch, /el\('details'/)
  assert.match(ch, /el\('summary'/)
  assert.ok(ch.includes("' commits'") && ch.includes("' files'"), 'counted in commits or files')
  assert.match(ch, /slice\(1\)/, 'the lines after the totals')
})

test('History lines are li items with a muted date, long text cut at 140 with the full text in title', () => {
  const u = unitJs()
  assert.match(u, /HISTORY_CUT = 140\b/)
  const at = u.indexOf('function historyListEl(')
  assert.ok(at >= 0, 'historyListEl')
  const hi = u.slice(at, u.indexOf('\n}\n', at))
  assert.match(hi, /el\('ul'/)
  assert.match(hi, /el\('li'/)
  assert.match(hi, /\.title = /)
  assert.match(hi, /muted/)
  assert.ok(u.includes("'…'"), 'a cut text ends in an ellipsis')
  assert.ok(u.includes("lastIndexOf(' ', HISTORY_CUT)"), 'cut at the last space before 140')
  assert.match(hi, /openFile\(l\.link\.root, l\.link\.path, ''\)/, 'the open button')
  assert.ok(!hi.includes("el('button', cls, l.text)"), 'not a boxed button per line')
})

test('a link line still opens with openFile(root, path, empty)', () => {
  assert.match(js, /openFile\(l\.link\.root, l\.link\.path, ''\)/)
})

test('the history list and its open button have rules', () => {
  assert.ok(rule('.unit-history').length > 0, '.unit-history')
  assert.ok(rule('button.unit-open').length > 0, 'button.unit-open')
})

// S44 Task 7 (S20-D7): a back control and the visited views, with browser back through the URL hash.
const fnJs = (sig) => {
  const at = js.indexOf(sig)
  return at < 0 ? '' : js.slice(at, js.indexOf('\n}\n', at))
}
const navJs = () => {
  const at = js.indexOf('// Visited views (S20-D7)')
  return at < 0 ? '' : js.slice(at, js.indexOf('async function select(', at))
}

test('a view goes to the URL hash with pushState, and a popstate listener shows it', () => {
  const nav = navJs()
  assert.ok(nav.length > 0, 'the visited-views block')
  assert.match(nav, /history\.pushState\(/)
  assert.match(nav, /addEventListener\('popstate'/)
  assert.ok(nav.includes("'#node='") && nav.includes("'#file='"), 'the two hash forms')
  assert.match(fnJs('function onPopState('), /push: false/, 'popstate shows without pushing')
})

test('the bar at the top of the pane has a back button and the visited views as buttons', () => {
  const bar = fnJs('function navBarEl(')
  assert.ok(bar.length > 0, 'navBarEl')
  assert.match(bar, /el\('button', 'nav-back'/)
  assert.ok(bar.includes('back'), 'the back label')
  assert.match(bar, /\.disabled = /)
  assert.ok(bar.includes('history.back()'), 'back goes through the browser history')
  assert.match(bar, /for \(const v of visited\)/)
  assert.match(fnJs('function renderPane('), /paneEl\.replaceChildren\(navBarEl\(\)\)/)
  assert.match(fnJs('async function openFile('), /paneEl\.replaceChildren\(navBarEl\(\), view\)/)
  assert.match(fnJs('async function select('), /paneEl\.replaceChildren\(navBarEl\(\), /)
  assert.ok(rule('.nav').length > 0, '.nav rule')
})

test('select and openFile take one optional push flag; refreshPane passes push: false', () => {
  assert.match(js, /async function select\(id, opts = \{\}\)/)
  assert.match(js, /async function openFile\(root, path, from, opts = \{\}\)/)
  assert.match(fnJs('async function select('), /opts\.push !== false/)
  assert.match(fnJs('async function openFile('), /opts\.push !== false/)
  assert.match(fnJs('function refreshPane('), /push: false/)
})

test('the visited list is capped at 8', () => {
  const nav = navJs()
  assert.match(nav, /VISITED_MAX = 8\b/)
  assert.match(nav, /slice\(-VISITED_MAX\)/)
})

test('a hash in the URL opens its view on load, and the nav code inserts no HTML', () => {
  const nav = navJs()
  assert.ok(nav.includes('location.hash'), 'reads the hash')
  assert.match(js, /openFromLocation\(\)\s*\npoll\(\)/, 'before the first poll')
  assert.ok(!nav.includes('innerHTML') && !nav.includes('setRendered'), 'labels through el()')
  assert.equal(js.split('setRendered(').length - 1 - 1, 2)
  assert.equal(js.split('innerHTML').length - 1, 1)
})

// The visited-views block run on a stand-in history, location and el(), to check the bar after
// a hand-edited hash: the browser adds (or replaces) an entry with no state and fires popstate.
const BACK_LABEL = String.fromCharCode(0x2190) + ' back'
const runNav = () => {
  const location = { hash: '' }
  const history = {
    state: null,
    pushes: 0,
    pushState(state, title, hash) { this.pushes += 1; this.state = state; location.hash = hash },
    replaceState(state, title, hash) { this.state = state; location.hash = hash },
    back() {},
  }
  const on = {}
  const window = { addEventListener: (name, fn) => { on[name] = fn } }
  const el = (tag, cls, text) => ({
    cls, textContent: text, children: [],
    appendChild(c) { this.children.push(c) },
    addEventListener(name, fn) { if (name === 'click') this.onclick = fn },
  })
  let nav = null
  const select = (id, opts = {}) => { if (opts.push !== false) nav.pushView({ type: 'node', id }) }
  const openFile = (root, path, from, opts = {}) => {
    if (opts.push !== false) nav.pushView({ type: 'file', root, path, from })
  }
  nav = new Function('history', 'location', 'window', 'el', 'select', 'openFile',
    navJs() + 'return { pushView, navBarEl, settleFile, openFromLocation }')(
    history, location, window, el, select, openFile)
  return {
    open: (id) => select(id),
    file: (root, path, from = '') => openFile(root, path, from),
    settle: (root, asked, resolved) => nav.settleFile(root, asked, resolved),
    click: (label) => {
      const btn = nav.navBarEl().children.slice(1).find((b) => b.textContent === label)
      assert.ok(btn, 'a bar button labelled ' + label)
      btn.onclick()
    },
    pushes: () => history.pushes,
    load: (state, hash) => { history.state = state; location.hash = hash; nav.openFromLocation() },
    edit: (hash) => { location.hash = hash; history.state = null; on.popstate({ state: null }) },
    pop: (state) => {
      history.state = state
      location.hash = '#node=' + state.view.id
      on.popstate({ state })
    },
    state: () => history.state,
    bar: () => {
      const [back, ...views] = nav.navBarEl().children
      return {
        label: back.textContent,
        disabled: back.disabled,
        views: views.map((b) => b.textContent),
        current: views.filter((b) => b.cls.endsWith(' current')).map((b) => b.textContent),
      }
    },
  }
}

test('a hand-edited hash takes the next position: back stays usable and the view is visited', () => {
  const nav = runNav()
  nav.open('S1')
  nav.edit('#node=S9')
  assert.deepEqual(nav.bar(), { label: BACK_LABEL, disabled: false, views: ['S1', 'S9'], current: ['S9'] })
  assert.equal(nav.state().at, 1)
  const s9 = nav.state()
  nav.open('S2')
  assert.equal(nav.state().at, 2, 'a push after the edit counts on')
  nav.pop(s9)
  nav.edit('#node=S3')
  assert.equal(nav.state().at, 2, 'an edit after going back counts from the entry gone back to')
  assert.equal(nav.bar().disabled, false)
})

test('back stays disabled with no previous view after a hand-edited hash', () => {
  const nav = runNav()
  nav.edit('#node=S1')
  assert.deepEqual(nav.bar(), { label: BACK_LABEL, disabled: true, views: ['S1'], current: ['S1'] })
  nav.edit('#node=S1')
  assert.equal(nav.bar().disabled, true, 'the shown hash entered again replaces its entry')
  assert.deepEqual(nav.bar().views, ['S1'])
  assert.equal(nav.state().at, 0)
})

test('a hand-edited hash that names no view leaves back as it was', () => {
  const nav = runNav()
  nav.open('S1')
  nav.open('S2')
  nav.edit('#nothing')
  assert.equal(nav.bar().disabled, false)
  assert.deepEqual(nav.bar().views, ['S1', 'S2'])
})

test('a view revisited from the bar appears once and moves to the end', () => {
  const nav = runNav()
  nav.open('S44/T4')
  nav.file('repo', '.superpowers/sdd/x/task-4-report.md')
  nav.click('S44/T4')
  nav.click('task-4-report.md')
  nav.click('S44/T4')
  assert.deepEqual(nav.bar().views, ['task-4-report.md', 'S44/T4'])
  assert.deepEqual(nav.bar().current, ['S44/T4'])
})

test('history entries still grow on every click', () => {
  const nav = runNav()
  nav.open('S44/T4')
  assert.equal(nav.pushes(), 0)
  nav.file('repo', '.superpowers/sdd/x/task-4-report.md')
  assert.equal(nav.pushes(), 1)
  nav.click('S44/T4')
  assert.equal(nav.pushes(), 2)
  nav.click('task-4-report.md')
  assert.equal(nav.pushes(), 3)
  nav.click('S44/T4')
  assert.equal(nav.pushes(), 4)
  assert.equal(nav.state().at, 4)
  assert.equal(nav.bar().disabled, false)
})

test('the cap of 8 holds with no duplicate', () => {
  const nav = runNav()
  for (let i = 1; i <= 9; i++) nav.open('S' + i)
  nav.open('S3')
  const views = nav.bar().views
  assert.deepEqual(views, ['S2', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S3'])
  assert.equal(views.length, 8)
  assert.equal(new Set(views).size, views.length)
})

test('a file whose resolved path is already listed is listed once', () => {
  const nav = runNav()
  nav.file('repo', 'x/a.md')
  nav.open('S1')
  nav.file('repo', 'a.md', 'x/b.md')
  nav.settle('repo', 'a.md', 'x/a.md')
  const bar = nav.bar()
  assert.deepEqual(bar.views, ['S1', 'a.md'])
  assert.equal(bar.views.filter((l) => l === 'a.md').length, 1)
  assert.deepEqual(bar.current, ['a.md'])
  assert.equal(nav.state().view.path, 'x/a.md')
})

test('back and forward do not reorder the list', () => {
  const nav = runNav()
  nav.open('S1')
  nav.open('S2')
  nav.pop({ view: { type: 'node', id: 'S1' }, at: 0 })
  assert.deepEqual(nav.bar().views, ['S1', 'S2'])
  assert.deepEqual(nav.bar().current, ['S1'])
})

test('a hand-edited hash naming a listed view moves it to the end', () => {
  const nav = runNav()
  nav.open('S1')
  nav.open('S2')
  nav.edit('#node=S1')
  assert.deepEqual(nav.bar().views, ['S2', 'S1'])
})

test("on load the entry's position is kept, so the next view counts on from it", () => {
  const nav = runNav()
  nav.load({ view: { type: 'node', id: 'S5' }, at: 3 }, '#node=S5')
  nav.open('S6')
  assert.equal(nav.state().at, 4)
  assert.equal(nav.bar().disabled, false)
  assert.deepEqual(nav.bar().views, ['S5', 'S6'])
})

// S47 Task 2 (S44 walk): small text is readable. --label 12px, one muted grey at 8.13:1.
const hexOf = (s) => {
  const m = /#([0-9a-fA-F]{6})\b/.exec(s)
  assert.ok(m, 'a six-digit hex in: ' + s)
  return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16))
}
const luminance = ([r, g, b]) => {
  const lin = (c8) => {
    const c = c8 / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

test('small text is 12px and muted is #a9aeb7', () => {
  const root = rule(':root')
  assert.match(root, /--label:\s*12px;/)
  assert.match(root, /--muted:\s*#a9aeb7;/)
})

test('muted text has at least 7:1 contrast on the page background', () => {
  const muted = /--muted:\s*(#[0-9a-fA-F]{6})/.exec(rule(':root'))
  const bg = /background:\s*(#[0-9a-fA-F]{6})/.exec(rule('html, body'))
  assert.ok(muted, '--muted in :root')
  assert.ok(bg, 'background in html, body')
  const ratio = contrast(hexOf(muted[1]), hexOf(bg[1]))
  assert.ok(ratio >= 7, 'contrast ' + ratio)
  assert.equal(ratio.toFixed(2), '8.13')
})

test('one muted grey', () => {
  assert.ok(!css.includes('#8a8f98'), 'the old muted literal is gone')
  assert.ok(!css.includes('#aab0b9'), 'the second grey literal is gone')
  assert.match(rule('blockquote'), /color:\s*var\(--muted\)/)
  assert.match(rule('.unit-files'), /color:\s*var\(--muted\)/)
})

test('no font size below 12px', () => {
  const sizes = [...css.matchAll(/(?:font-size|--label):\s*(\d+)px/g)].map((m) => Number(m[1]))
  assert.ok(sizes.length > 0, 'font sizes found')
  assert.ok(sizes.some((n) => n === 12), '--label is among them')
  for (const n of sizes) assert.ok(n >= 12, n + 'px is below 12px')
})

// S47 Task 3 (S44-D8, S44-D10, S44-D5): the records the two fixes reach.
test('h5 and h6 in the body are sized like body text and styled like h3/h4', () => {
  const all = rule('.body h1, .body h2, .body h3, .body h4, .body h5, .body h6')
  assert.ok(all, 'the shared heading rule lists h5 and h6')
  assert.match(all, /border-bottom:\s*1px solid var\(--rule\)/)
  const small = rule('.body h5, .body h6')
  assert.match(small, /font-size:\s*1em/)
  assert.match(small, /border-bottom:\s*0/)
})

test('the History open button has no box and the link colour', () => {
  const r = rule('button.unit-open')
  assert.match(r, /border:\s*0/)
  assert.match(r, /background:\s*none/)
  assert.match(r, /color:\s*#6cb0ff/)
  assert.match(r, /var\(--label\)/)
})

test('renderPane appends the links list only when there is a link', () => {
  const fn = fnJs('function renderPane(')
  assert.ok(
    fn.includes('if ((pane.links || []).length > 0) paneEl.appendChild(links)'),
    'the guarded append'
  )
  assert.equal(fn.split('paneEl.appendChild(links)').length - 1, 1, 'the list is appended once')
})
