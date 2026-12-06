import { test } from 'node:test'
import assert from 'node:assert/strict'
import { slugify } from '../src/slug.mjs'

test('lowercases and joins words with one dash', () => {
  assert.equal(slugify('Hello World'), 'hello-world')
  assert.equal(slugify('a  b__c'), 'a-b-c')
})
