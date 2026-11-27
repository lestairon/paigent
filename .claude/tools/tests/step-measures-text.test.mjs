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
const Q = 'could you follow this step from the backlog view as it is now (its ladder, changes, safe line and history)?';
test('section 8 question', () => {
  const at = skill.indexOf('## 8. Report');
  assert.ok(at >= 0, 'section 8 found');
  const s8 = skill.slice(at);
  assert.ok(s8.includes(Q));
  assert.ok(!s8.includes('unit pane'));
  assert.ok(!s8.includes('ledger page'));
  for (const w of ['`main`', '- owner:', '## Evidence', 'backlog-check.mjs']) assert.ok(s8.includes(w), w);
});
test('spec measures text', () => {
  const spec = readFileSync(here + '../../../docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md', 'utf8');
  assert.ok(spec.includes(Q));
  assert.ok(!spec.includes('could you follow this step from its unit pane'));
  assert.ok(!spec.includes('ledger page'));
  const a = spec.indexOf('### 10.1');
  assert.ok(a >= 0);
  const s101 = spec.slice(a, spec.indexOf('### 10.2'));
  assert.ok(s101.includes('wait-only turns') && s101.includes('orchestrator'));
  const b = spec.indexOf('### 10.3');
  assert.ok(b >= 0);
  assert.ok(spec.slice(b, spec.indexOf('## 11.')).includes('orchestrator'));
  assert.ok(spec.split('\n')[2].includes('**Revised:** 2026-11-25 by S32'));
});

test('section 4 step 4 pins the duration form', () => {
  const at = skill.indexOf('step | agent | model | tokens | duration')
  assert.ok(at >= 0)
  const from = skill.lastIndexOf('\n4. ', at)
  const end = skill.indexOf('\n\n', at)
  const sentence = skill.slice(from, end)
  assert.ok(sentence.includes('One commit per task'), sentence)
  assert.ok(sentence.includes('`<n> s`'), sentence)
  assert.ok(sentence.includes('cost rows unreadable'), sentence)
})

test('section 4 step 4 says the tokens cell is final context, not usage', () => {
  const at = skill.indexOf('step | agent | model | tokens | duration')
  const from = skill.lastIndexOf('\n4. ', at)
  const sentence = skill.slice(from, skill.indexOf('\n\n', at))
  assert.ok(sentence.includes('final context'), sentence)
  assert.ok(sentence.includes('not usage'), sentence)
  assert.ok(sentence.includes("where the tokens cell is the spawn's final context size"), sentence)
})

test('render prints unreadable cost rows on the summaries line', async () => {
  const { render } = await import('../step-measures.mjs')
  const progress = '| step | agent | model | tokens | duration |\n|---|---|---|---|---|\n| T1 | a | m | 10 | 3 min |\n'
  const out = render({ byType: {}, zeroByVersion: {} }, { progress }, { from: 0, to: 1 }, 'text')
  const line = out.split('\n').find((l) => l.startsWith('- summaries:'))
  assert.ok(line && line.endsWith('; cost rows unreadable 1'), line)
})
