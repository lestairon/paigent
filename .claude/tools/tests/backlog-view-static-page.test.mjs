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
    pushState(state, title, hash) { this.state = state; location.hash = hash },
    replaceState(state, title, hash) { this.state = state; location.hash = hash },
    back() {},
  }
  const on = {}
  const window = { addEventListener: (name, fn) => { on[name] = fn } }
  const el = (tag, cls, text) => ({
    cls, textContent: text, children: [],
    appendChild(c) { this.children.push(c) },
    addEventListener() {},
  })
  let nav = null
  const select = (id, opts = {}) => { if (opts.push !== false) nav.pushView({ type: 'node', id }) }
  nav = new Function('history', 'location', 'window', 'el', 'select', 'openFile',
    navJs() + 'return { pushView, navBarEl }')(history, location, window, el, select, () => {})
  return {
    open: (id) => select(id),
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
