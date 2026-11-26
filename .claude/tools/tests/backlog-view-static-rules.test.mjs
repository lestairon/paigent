import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-view', 'static')
const js = readFileSync(join(dir, 'app.js'), 'utf8')
const css = readFileSync(join(dir, 'style.css'), 'utf8')

const rulesCode = () => {
  const start = js.indexOf('function renderRules(')
  const end = js.indexOf('// end of the rules pane code')
  return start >= 0 && end > start ? js.slice(start, end) : ''
}

test('app.js defines renderRules and renderPane calls it on pane.rules', () => {
  assert.match(js, /function renderRules\(/)
  const pane = js.slice(js.indexOf('function renderPane('), js.indexOf('function wireLinks('))
  assert.match(pane, /if \(pane\.rules\)/)
  assert.match(pane, /renderRules\(pane\.rules\)/)
  assert.ok(pane.indexOf('renderRules(pane.rules)') < pane.indexOf("el('table')"), 'before the header table')
})

test('the tab names and the Flow band labels appear', () => {
  for (const s of ["'Rules'", "'Flow'", "'Trace'", "'always holds'", "'not on the Stages line'",
    "'no plan yet: rules only'", "'the plan has no Rule trace'"]) assert.ok(js.includes(s), s)
})

test('the rules code inserts no HTML', () => {
  const code = rulesCode()
  assert.ok(code.length > 0)
  assert.ok(!code.includes('setRendered'))
  assert.ok(!code.includes('innerHTML'))
})

test('the rules code uses details and blockquote elements', () => {
  const code = rulesCode()
  assert.ok(code.includes("el('details'"))
  assert.ok(code.includes("el('blockquote'"))
})

test('a linked clause source opens the spec with openFile(currentRoot, path, empty)', () => {
  assert.ok(rulesCode().includes("openFile(currentRoot, s.link.path, '')"))
})

test('retired rule rows in the tree get the retired class', () => {
  assert.ok(js.includes("if (node.status === 'retired') row.classList.add('retired')"))
})

test('style.css defines each new rules class', () => {
  for (const cls of ['.rules-tabs', '.rules-tab', '.rules-tab.active', '.flow-box', '.flow-band', '.flow-pin',
    '.rule-says', '.rule-source', '.untraced', '.row.retired .title']) {
    assert.match(css, new RegExp(cls.replace(/[.]/g, '\\.') + '\\s*\\{'), cls)
  }
})
