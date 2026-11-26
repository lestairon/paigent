import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-view', 'static')
const js = readFileSync(join(dir, 'app.js'), 'utf8')
const css = readFileSync(join(dir, 'style.css'), 'utf8')

test('app.js draws pane.unit rows', () => {
  assert.match(js, /pane\.unit/)
  assert.match(js, /\.rows\b/)
  assert.match(js, /function renderUnit\(/)
})

test('app.js still inserts HTML only through the two setRendered calls', () => {
  const calls = js.split('setRendered(').length - 1 - 1 // minus the definition
  assert.equal(calls, 2)
  assert.equal(js.split('innerHTML').length - 1, 1)
  const unit = js.slice(js.indexOf('function unitLineEl'), js.indexOf('function renderPane'))
  assert.ok(unit.length > 0)
  assert.ok(!unit.includes('setRendered') && !unit.includes('innerHTML'))
})

test('app.js builds details and summary elements for commit lines', () => {
  assert.match(js, /el\('details'/)
  assert.match(js, /el\('summary'/)
})

test('a line with a link opens it with openFile(root, path, empty)', () => {
  assert.match(js, /openFile\(l\.link\.root, l\.link\.path, ''\)/)
})

test('style.css defines the unit classes', () => {
  for (const cls of ['.unit-row', '.unit-label', '.muted']) assert.ok(css.includes(cls), cls)
})
