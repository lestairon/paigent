import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const skill = readFileSync(join(root, '.claude/skills/step/SKILL.md'), 'utf8');
const planner = readFileSync(join(root, '.claude/agents/planner.md'), 'utf8');
const allowed = skill.split('\n').find((l) => l.startsWith('allowed-tools:'));
const start4 = skill.indexOf('## 4. Tasks');
const end4 = skill.indexOf('\n## ', start4 + 5);
const section4 = skill.slice(start4, end4 === -1 ? undefined : end4);

test('no plugin or superpowers references', () => {
  for (const [name, t] of [['SKILL.md', skill], ['planner.md', planner]]) {
    assert.ok(!t.includes('plugins/cache'), name + ' plugins/cache');
    assert.ok(!t.includes('superpowers:'), name + ' superpowers:');
    assert.ok(!t.includes('REQUIRED SUB-SKILL'), name + ' REQUIRED SUB-SKILL');
  }
});

test('allowed-tools names the three sdd scripts', () => {
  for (const n of ['workspace', 'task-brief', 'review-package']) {
    assert.ok(allowed.includes('Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/sdd/' + n + '.ts *)'), n);
  }
});

test('section 4 names scripts and templates', () => {
  assert.ok(section4.includes('.claude/tools/sdd/'));
  assert.ok(section4.includes('.claude/skills/step/templates/'));
  assert.ok(section4.includes('-C <worktree>'));
});

test('named script and template paths exist', () => {
  const paths = new Set(skill.match(/\.claude\/(?:tools\/sdd|skills\/step\/templates)\/[\w-]+\.(?:ts|md)/g) ?? []);
  assert.ok(paths.size >= 4);
  for (const p of paths) assert.ok(existsSync(join(root, p)), p);
});

test('README and quickstart do not need the plugin', () => {
  for (const f of ['README.md', 'docs/quickstart.md']) {
    const t = readFileSync(join(root, f), 'utf8');
    assert.ok(!t.includes('superpowers plugin'), f + ' superpowers plugin');
    assert.ok(!t.includes('plugins/cache'), f + ' plugins/cache');
  }
});
