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
