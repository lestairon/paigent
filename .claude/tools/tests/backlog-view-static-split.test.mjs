import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-view', 'static')
const js = readFileSync(join(dir, 'app.js'), 'utf8')
const css = readFileSync(join(dir, 'style.css'), 'utf8')

test('app marks proposed and dropped rows', () => {
  assert.ok(js.includes("row.classList.add('proposed')"))
  assert.ok(js.includes("row.classList.add('dropped')"))
  assert.equal(js.split('innerHTML').length - 1, 1)
})

test('style has split rules', () => {
  assert.match(css, /\.row\.proposed\s*\{[^}]*dashed/)
  assert.match(css, /\.row\.dropped \.title\s*\{[^}]*line-through/)
  for (const t of ['split', 'depends', 'estimate', 'changed', 'dropped'])
    assert.ok(css.includes('.badge.' + t), t)
})
