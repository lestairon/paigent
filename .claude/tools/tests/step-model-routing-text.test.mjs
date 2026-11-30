import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const here = new URL('.', import.meta.url).pathname;
const skill = readFileSync(here + '../../skills/step/SKILL.md', 'utf8');
const sec4 = skill.slice(skill.indexOf('## 4. Tasks'), skill.indexOf('## 5.'));
const HEAD = '| Spawn | Model | Moves up when |';
const tableAt = sec4.indexOf(HEAD);
const tableEnd = sec4.indexOf('\n\n', tableAt);
const table = tableAt < 0 ? '' : sec4.slice(tableAt, tableEnd < 0 ? sec4.length : tableEnd);
const rows = table.split('\n');
const row = (start) => {
  const found = rows.filter((r) => r.startsWith(start));
  assert.equal(found.length, 1, start);
  return found[0];
};
const flat = (s) => s.replace(/\s+/g, ' ');
test('the model table has the header and seven rows', () => {
  assert.ok(table.includes(HEAD));
  const after = rows.slice(2);
  assert.equal(after.filter((r) => r.startsWith('| ')).length, 7);
});
test('the implementer row routes by the planned files', () => {
  const r = row('| `implementer` for a task |');
  for (const s of [
    'at most 3 distinct paths',
    'Create, Modify and Test together',
    'a path named twice counts once',
    "the plan revision in force when the task's first implementer spawns",
    '`crates/`',
    '`.rs`',
    "section 5 item 2's saboteur scope",
    'otherwise `opus`',
    'none ending `.mjs` outside `.claude/tools/tests/`',
    'none under `.claude/tools/backlog-view/` or ending `.css`',
  ]) assert.ok(r.includes(s), s);
});
test('reviews and fix rounds follow the implementer', () => {
  const first = row('| first review of a task |');
  const fix = row('| fix round of a task |');
  assert.ok(first.includes("the task's implementer model"));
  assert.ok(fix.includes("the task's implementer model"));
  assert.ok(first.includes('a pinned value'));
});
test('re-reviews on sonnet, branch work on opus', () => {
  assert.ok(row('| re-review of a fix diff |').includes('`sonnet`'));
  assert.ok(row('| `saboteur`, whole-branch review |').includes('`opus`'));
  const br = row('| branch re-review |');
  assert.ok(br.includes('`sonnet`'));
  assert.ok(br.includes('more than one task'));
  assert.ok(row('| `planner` |').includes('`opus`'));
});
test('the old judgment rows are gone', () => {
  for (const s of ['mechanical or single-file', 'multi-file integration', 'review of a risky diff', 'haiku'])
    assert.ok(!table.includes(s), s);
});
test('the paragraphs around the table are unchanged', () => {
  const f = flat(sec4);
  assert.ok(f.includes('**Model, on every spawn.** Pass `model` explicitly; an omitted model silently'));
  assert.ok(f.includes('A task that needs a third fix round moves up a tier for that round. Never'));
});
