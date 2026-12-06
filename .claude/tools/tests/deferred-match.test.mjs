import test from 'node:test'
import assert from 'node:assert/strict'
import { dirOf, pathsMeet, sectionsMeet, recordMeets, groupKeys, groupRecords } from '../../core/lib/deferred-match.mjs'

const rec = (id, o = {}) => ({ id, rule: o.rule ?? null, touches: { paths: o.paths ?? [], sections: o.sections ?? [], unknown: o.unknown ?? false } })
const sec = (section, spec = 's.md') => ({ spec, section })

test('dirOf', () => {
  assert.equal(dirOf('a/b/c.mjs'), 'a/b/')
  assert.equal(dirOf('a/b/'), 'a/b/')
  assert.equal(dirOf('CLAUDE.md'), 'CLAUDE.md')
})

test('pathsMeet', () => {
  assert.ok(pathsMeet('a/b/x.mjs', 'a/b/x.mjs'))
  assert.ok(pathsMeet('a/b/x.mjs', 'a/b/y.mjs'))
  assert.ok(pathsMeet('a/', 'a/b/c.mjs'))
  assert.ok(pathsMeet('a/b/c.mjs', 'a/'))
  assert.ok(!pathsMeet('a/b/x.mjs', 'a/c/x.mjs'))
  assert.ok(!pathsMeet('a/bc/x', 'a/b/'))
  assert.ok(!pathsMeet('A.md', 'B.md'))
})

test('sectionsMeet', () => {
  assert.ok(sectionsMeet(sec('§5'), sec('§5')))
  assert.ok(sectionsMeet(sec('§5'), sec('§5.12')))
  assert.ok(sectionsMeet(sec('§5.12'), sec('§5')))
  assert.ok(!sectionsMeet(sec('§5.1'), sec('§5.12')))
  assert.ok(!sectionsMeet(sec('§5'), sec('§5', 't.md')))
})

test('recordMeets', () => {
  assert.ok(recordMeets(rec('x-D1', { paths: ['a/b/x'] }), { paths: ['a/b/y'] }))
  assert.ok(recordMeets(rec('x-D1', { sections: [sec('§5')] }), { sections: [sec('§5.2')] }))
  assert.ok(!recordMeets(rec('x-D1', { paths: ['a/b/x'] }), { paths: ['c/y'] }))
  assert.ok(!recordMeets(rec('x-D1', { paths: ['a/b/x'] }), {}))
  assert.ok(!recordMeets(rec('x-D1', { unknown: true }), { paths: ['a/b/x'] }))
})

test('groupKeys and groupRecords', () => {
  assert.deepEqual(groupKeys(rec('x-D1', { paths: ['a/b/x', 'a/b/y'], sections: [sec('§5')], rule: 'r1' })), ['path:a/b/', 'section:s.md#§5', 'rule:r1'])
  const rs = [
    rec('x-D1', { paths: ['a/b/x'] }),
    rec('x-D2', { paths: ['a/b/y'], sections: [sec('§2')] }),
    rec('x-D3', { sections: [sec('§2')] }),
    rec('x-D4', { rule: 'r1' }),
  ]
  assert.deepEqual(groupRecords(rs), {
    groups: [
      { key: 'path:a/b/', kind: 'path', ids: ['x-D1', 'x-D2'] },
      { key: 'section:s.md#§2', kind: 'section', ids: ['x-D2', 'x-D3'] },
      { key: 'rule:r1', kind: 'rule', ids: ['x-D4'] },
    ],
    multi: ['x-D2'],
  })
  assert.deepEqual(groupRecords([]), { groups: [], multi: [] })
})
