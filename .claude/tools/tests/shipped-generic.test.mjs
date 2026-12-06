import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// The shipped set (.claude/framework.json include minus exclude) names no
// project-specific term. "ledger" is the step ledger and is never on this list.
const CLAUDE = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DENY = /\bcargo\b|wasm32|\bRust\b|pure-crates|prompts\.md|\bSpark\b|world-core|economy|paid[- ]run|crates\//;

function shippedFiles() {
  const { include, exclude = [] } = JSON.parse(readFileSync(join(CLAUDE, 'framework.json'), 'utf8'));
  const out = [];
  const skip = (rel) => exclude.some((p) => rel === p || rel.startsWith(p));
  const walk = (rel) => {
    if (skip(rel)) return;
    const abs = join(CLAUDE, rel);
    if (statSync(abs).isDirectory()) {
      for (const name of readdirSync(abs).sort()) walk(rel.replace(/\/?$/, '/') + name);
    } else out.push(rel);
  };
  for (const entry of include) if (existsSync(join(CLAUDE, entry))) walk(entry.replace(/\/$/, ''));
  return out;
}

test('the shipped set is not empty', () => {
  assert.ok(shippedFiles().length > 10);
});

test('no shipped file names a project-specific term', () => {
  const hits = [];
  for (const rel of shippedFiles()) {
    readFileSync(join(CLAUDE, rel), 'utf8').split('\n').forEach((line, i) => {
      const m = line.match(DENY);
      if (m) hits.push(`.claude/${rel}:${i + 1}: ${m[0]}`);
    });
  }
  assert.deepEqual(hits, []);
});
