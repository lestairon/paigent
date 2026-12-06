import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PASS_KEYS } from '../../core/lib/review-passes.mjs';

const text = readFileSync(new URL('../../agents/reviewer.md', import.meta.url), 'utf8');
const start = text.indexOf('**Pass lines.**');
const rest = start === -1 ? '' : text.slice(start);
const end = rest.indexOf('\n\n**', 1);
const para = start === -1 ? '' : end === -1 ? rest : rest.slice(0, end);
const fence = para.match(/~~~text\n([\s\S]*?)\n~~~/);

export const PASS_BLOCK = fence ? fence[1].split('\n') : [];

test('Pass lines sits once, after Summary check and before Note check', () => {
  assert.equal(text.split('**Pass lines.**').length - 1, 1);
  const summary = text.indexOf('**Summary check.**');
  const note = text.indexOf('**Note check.**');
  assert.ok(summary !== -1 && note !== -1);
  assert.ok(summary < start && start < note);
});

test('the block holds the four keys in order', () => {
  assert.equal(PASS_BLOCK.length, 4);
  const keys = ['range: ', 'verdict: ', 'fault: ', 'why: '];
  keys.forEach((k, n) => assert.ok(PASS_BLOCK[n].startsWith(k), PASS_BLOCK[n]));
  assert.ok(PASS_BLOCK[1].includes('approved') && PASS_BLOCK[1].includes('changes_requested'));
  for (const f of ['input', 'context', 'unit', '—']) assert.ok(PASS_BLOCK[2].includes(f), f);
});

test('the paragraph says where the lines go and who reads them', () => {
  const flat = para.replace(/\s+/g, ' ');
  for (const s of [
    'task-<N>-review.md',
    'directly before its `## Summary`',
    'full check: EXIT=<n>',
    '## Re-review <k>',
    '## Fix wave <w> re-review',
    'ledger … rebuild',
    'no |',
  ]) assert.ok(flat.includes(s), s);
});

test('the re-review sentence names the heading', () => {
  const at = text.indexOf('A re-review appends its section');
  assert.ok(at !== -1);
  const sentence = text.slice(at, text.indexOf('\n', at));
  assert.ok(sentence.includes('## Re-review <k>'));
});

test("reviewer.md's block names exactly PASS_KEYS", () => {
  assert.deepEqual(PASS_BLOCK.map((l) => l.slice(0, l.indexOf(':'))), PASS_KEYS);
});
