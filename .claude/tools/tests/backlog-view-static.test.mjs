import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'backlog-view', 'static')
const read = (n) => readFileSync(join(dir, n), 'utf8')
const files = { 'index.html': read('index.html'), 'app.js': read('app.js'), 'style.css': read('style.css') }

test('no external references in any file', () => {
  for (const [name, src] of Object.entries(files)) {
    for (const bad of ['http:', 'https:', '//cdn', '@import', 'url(']) {
      assert.ok(!src.toLowerCase().includes(bad), name + ' contains ' + bad)
    }
  }
})

test('index.html references only the two assets and has no inline code', () => {
  const html = files['index.html']
  const vals = [...html.matchAll(/\b(?:src|href)=["']([^"']*)["']/gi)].map((m) => m[1]).sort()
  assert.deepEqual(vals, ['/app.js', '/style.css'])
  for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) assert.equal(m[1].trim(), '')
  assert.ok(!/\sstyle=/i.test(html))
  for (const tag of ['<img', '<iframe', '<object', '<embed']) assert.ok(!html.toLowerCase().includes(tag), tag)
})

test('app.js has a single innerHTML inside setRendered and no unsafe constructs', () => {
  const js = files['app.js']
  assert.equal(js.split('innerHTML').length - 1, 1)
  const fn = js.indexOf('function setRendered')
  assert.ok(fn >= 0)
  const end = js.indexOf('\n}', fn)
  const at = js.indexOf('innerHTML')
  assert.ok(at > fn && at < end)
  for (const bad of ['insertAdjacentHTML', 'outerHTML', 'document.write', 'eval(', 'new Function']) {
    assert.ok(!js.includes(bad), bad)
  }
  assert.ok(!/set(?:Timeout|Interval)\(\s*['"`]/.test(js))
  const calls = [...js.matchAll(/\bfetch\(\s*([^)]{0,8})/g)]
  assert.ok(calls.length > 0)
  for (const c of calls) assert.match(c[1], /^['"`]\/api\//)
})

test('app.js parses', () => {
  assert.doesNotThrow(() => new Function(files['app.js']))
})

test('app.js shows "cost unknown", refreshes the pane on a new version and drops stale responses', () => {
  const js = files['app.js']
  assert.ok(js.includes("'cost unknown'"))
  assert.match(js, /else if \(node\.kind === 'task'\) \{\s*row\.appendChild\(el\('span', 'cost', 'cost unknown'\)\)/)
  assert.match(js, /refreshPane\(\)/)
  assert.ok(js.includes('seq !== requestSeq'))
  assert.ok(js.split('++requestSeq').length - 1 === 2)
})
