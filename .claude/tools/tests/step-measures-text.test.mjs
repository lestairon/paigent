import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const here = new URL('.', import.meta.url).pathname;
const skill = readFileSync(here + '../../skills/step/SKILL.md', 'utf8');
const cli = here + '../step-measures.mjs';
const start = skill.indexOf('**Measures.**');
const para = skill.slice(start, skill.indexOf('**History.**'));
test('allowed-tools entry', () => {
  assert.ok(skill.split('\n')[4].includes('Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/step-measures.mjs *)'));
});
test('paragraph placed before History only', () => {
  assert.ok(start >= 0 && start < skill.indexOf('**History.**'));
  assert.ok(!skill.slice(skill.indexOf('**History.**'), skill.indexOf('## 1. Premise')).includes('**Measures.**'));
});
test('paragraph names required terms', () => {
  for (const t of ['## Measures','progress.md','## Evidence','--from','--to','--match','--ledger','--evidence','git log -1 --format=%h main -- .claude/agents .claude/skills/step','S19']) assert.ok(para.includes(t), t);
});
test('flags exist in CLI usage', () => {
  const r = spawnSync('node', [cli], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  const out = r.stdout + r.stderr;
  for (const f of new Set(para.replace(/git log[^`]*/g, '').match(/--[a-z]+/g))) assert.ok(out.includes(f), f);
});
test('section 8 question', () => {
  assert.ok(skill.slice(skill.indexOf('## 8.')).includes('could you follow this step from its unit pane?'));
});
