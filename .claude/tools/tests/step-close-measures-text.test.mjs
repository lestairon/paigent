import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const here = new URL('.', import.meta.url).pathname;
const skill = readFileSync(here + '../../skills/step/SKILL.md', 'utf8');
const item = readFileSync(here + '../../backlog/items/S35-measure-pipeline-changes.md', 'utf8');
const cli = here + '../close-measures.mjs';
const CM = 'Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/close-measures.mjs *)';
const SM = 'Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/step-measures.mjs *)';
const s6 = skill.slice(skill.indexOf('## 6. Close-out'), skill.indexOf('## 7.'));
const para = (text, head) => {
  const at = text.indexOf(head);
  assert.ok(at >= 0, head);
  const end = text.indexOf('\n\n', at);
  return text.slice(at, end < 0 ? text.length : end);
};
test('frontmatter line 5 holds close-measures once and step-measures', () => {
  const line = skill.split('\n')[4];
  assert.equal(line.split(CM).length - 1, 1);
  assert.ok(line.includes(SM));
  assert.ok(line.indexOf(SM) < line.indexOf(CM));
});
test('Spawn labels paragraph before Measures, naming the forms', () => {
  const at = skill.indexOf('**Spawn labels.**');
  assert.ok(at >= 0 && at < skill.indexOf('**Measures.**'));
  assert.equal(skill.split('**Spawn labels.**').length - 1, 1);
  const p = para(skill, '**Spawn labels.**');
  for (const t of ['S<id> T<n> <kind>', 'implement', 'review', 'fix <k>', 're-review <k>', 'saboteur', 'S<id> plan', 'S<id> branch review', 'S<id> branch fix <w>', 'S<id> branch re-review <w>', 'S<id> lanes measure', 'S<id> catch-up <k>', 'close-measures.mjs']) assert.ok(p.includes(t), t);
});
test('section 6 holds Measures file then Change under test, after the Summary paragraph and before Deferred records', () => {
  const sum = s6.indexOf('fix edits that block in place.');
  const mf = s6.indexOf('**Measures file.**');
  const ch = s6.indexOf('**Change under test.**');
  const dr = s6.indexOf('**Deferred records.**');
  assert.ok(sum >= 0 && s6.indexOf('## Summary') < sum);
  assert.ok(sum < mf && mf < ch && ch < dr, [sum, mf, ch, dr].join(','));
});
test('Measures file paragraph names its terms and only usage flags', () => {
  const p = para(s6, '**Measures file.**');
  for (const t of ['measures.csv', 'close-out commit', 'exit 1', 'exit 3', 'never as zeros', 'close-measures.mjs']) assert.ok(p.includes(t), t);
  const r = spawnSync('node', [cli], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  const out = r.stdout + r.stderr;
  const flags = new Set(p.match(/--[a-z]+/g));
  assert.ok(flags.size >= 5);
  for (const f of flags) assert.ok(out.includes(f), f);
});
test('Change under test paragraph', () => {
  const p = para(s6, '**Change under test.**');
  for (const t of ['parent: S34', 'Change under test: <what>', 'Change under test: none', '## Scope']) assert.ok(p.includes(t), t);
});
test('S35 Scope has exactly one Change under test line', () => {
  const at = item.indexOf('## Scope');
  assert.ok(at >= 0);
  const rest = item.slice(at + 1);
  const next = rest.search(/\n## /);
  const scope = next < 0 ? rest : rest.slice(0, next);
  assert.equal(scope.split('\n').filter((l) => l.startsWith('Change under test: ')).length, 1);
});
