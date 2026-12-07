import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const TOY = join(REPO, 'examples', 'toy');
const DOC = join(REPO, 'docs', 'quickstart.md');
const GIT_ENV = {
  GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t',
  GIT_CONFIG_COUNT: '2', GIT_CONFIG_KEY_0: 'maintenance.auto', GIT_CONFIG_VALUE_0: 'false',
  GIT_CONFIG_KEY_1: 'gc.auto', GIT_CONFIG_VALUE_1: '0',
};

// The commands of the quickstart's one sh block, comments and blank lines dropped.
export function quickstartCommands(markdown) {
  const fences = markdown.match(/^```sh[ \t]*$/gm) ?? [];
  assert.equal(fences.length, 1, `docs/quickstart.md needs exactly one sh block, found ${fences.length}`);
  const m = markdown.match(/^```sh[ \t]*\n([\s\S]*?)^```[ \t]*$/m);
  assert.ok(m, 'the sh block is not closed');
  return m[1].split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
}

// A nested `node --test` that inherits NODE_TEST_CONTEXT runs its target as a plain
// script and exits 0, so the child env is built without it.
function childEnv(home) {
  const { NODE_TEST_CONTEXT, ...rest } = process.env;
  return { ...rest, ...GIT_ENV, HOME: home };
}

const q = (s) => `'${s.replaceAll("'", "'\\''")}'`;

test('the quickstart sh block runs: the toy installs, passes the backlog check, preflight and its own tests', () => {
  const work = mkdtempSync(join(tmpdir(), 'toy-'));
  const t = join(work, 'toy');
  const doc = readFileSync(DOC, 'utf8');
  const cmds = quickstartCommands(doc);
  assert.ok(cmds.some((c) => /^PIPELINE=/.test(c)), 'the block must set PIPELINE');
  const overrides = { PIPELINE: REPO, TOY: t };
  // Each line runs in its own bash -c; variable assignments and cd lines are carried
  // into the later lines as a preamble, since a fresh shell forgets them.
  const state = [];
  let sawToyDir = false;
  for (const raw of cmds) {
    const a = raw.match(/^([A-Z_]+)=/);
    const line = a && a[1] in overrides ? `${a[1]}=${q(overrides[a[1]])}` : raw;
    const script = [...state, line].join('\n');
    const r = spawnSync('bash', ['-c', script], {
      cwd: work, encoding: 'utf8', env: childEnv(work),
    });
    assert.equal(r.status, 0, `${raw}\n${r.stdout}\n${r.stderr}`);
    if (a || /^cd(\s|$)/.test(raw)) state.push(line);
    if (/examples\/toy/.test(raw)) sawToyDir = true;
  }
  assert.ok(sawToyDir, 'the block must copy examples/toy');
  const before = readFileSync(join(TOY, '.claude', 'settings.json'));
  const after = readFileSync(join(t, '.claude', 'settings.json'));
  assert.deepEqual(after, before, 'settings.json changed by init');
  const s = after.toString();
  for (const h of ['session-digest.sh', 'read-log.sh']) assert.match(s, new RegExp(h.replace('.', '\\.')));
  assert.doesNotMatch(s, /guard-write-scope/, 'the guard is wired per agent, not in settings.json');
  for (const f of ['.claude/framework.lock.json', '.claude/tools/preflight.mjs', '.claude/skills/step/SKILL.md']) {
    const r = spawnSync('test', ['-f', join(t, f)]);
    assert.equal(r.status, 0, `${f} missing after install`);
  }
});
