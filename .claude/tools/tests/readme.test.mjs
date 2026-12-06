import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// README.md is not in the shipped set (.claude/framework.json), so
// shipped-generic.test.mjs does not scan it; this applies the same deny
// pattern to it, plus the name of the project the framework was extracted from.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const README = join(ROOT, 'README.md');
const LICENSE = join(ROOT, 'LICENSE');
const DENY = /\bcargo\b|wasm32|\bRust\b|pure-crates|prompts\.md|\bSpark\b|world-core|economy|paid[- ]run|crates\//;
const HEADINGS = ['Thesis', 'Principles', 'What is specific to Claude Code', 'Known limits', 'Licence'];

const read = () => readFileSync(README, 'utf8');

// The lines under "## <name>" up to the next "## " heading, outside code fences.
function section(text, name) {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => l === '## ' + name);
  if (start < 0) return null;
  const out = [];
  let fenced = false;
  for (const l of lines.slice(start + 1)) {
    if (/^```/.test(l)) fenced = !fenced;
    if (!fenced && /^## /.test(l)) break;
    out.push(l);
  }
  return out;
}

function licenceName(text) {
  if (/\bMIT\b/.test(text)) return 'MIT';
  if (/\bApache\b/.test(text)) return 'Apache-2.0';
  return null;
}

test('README.md exists at the repo root', () => {
  assert.ok(existsSync(README), 'README.md is missing');
});

test('README has its five sections', () => {
  const lines = read().split('\n');
  for (const h of HEADINGS) assert.ok(lines.includes('## ' + h), 'missing heading: ## ' + h);
});

test('Principles holds exactly seven numbered items', () => {
  const items = section(read(), 'Principles').filter((l) => /^\d+\. /.test(l));
  assert.equal(items.length, 7);
  items.forEach((l, i) => assert.ok(l.startsWith(`${i + 1}. `), 'item out of order: ' + l));
});

test('every relative link target exists', () => {
  let fenced = false;
  const bad = [];
  let count = 0;
  for (const line of read().split('\n')) {
    if (/^```/.test(line)) fenced = !fenced;
    if (fenced) continue;
    for (const m of line.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
      const target = m[1];
      if (/^([a-z][a-z0-9+.-]*:|#)/i.test(target)) continue;
      count++;
      if (!existsSync(join(ROOT, target.split('#')[0]))) bad.push(target);
    }
  }
  assert.ok(count >= 2, 'expected at least the quickstart and toy links');
  assert.deepEqual(bad, []);
});

test('README links the quickstart and the toy example', () => {
  const text = read();
  assert.match(text, /\]\(docs\/quickstart\.md\)/);
  assert.match(text, /\]\(examples\/toy\/?\)/);
});

test('no line names a project-specific term or the source project', () => {
  const hits = [];
  read().split('\n').forEach((line, i) => {
    if (DENY.test(line) || /agent-world/.test(line)) hits.push(`line ${i + 1}: ${line}`);
  });
  assert.deepEqual(hits, []);
});

test('the licence README names equals the one LICENSE names', { skip: !existsSync(LICENSE) && 'LICENSE is not written yet' }, () => {
  const named = licenceName(section(read(), 'Licence').join('\n'));
  assert.ok(named, 'the Licence section names no known licence');
  assert.equal(licenceName(readFileSync(LICENSE, 'utf8').split('\n')[0]), named);
});
