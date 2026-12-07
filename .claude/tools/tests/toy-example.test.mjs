import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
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


// The same quickstart with .claude/paths.json setting other artifact directories:
// the toy's docs/superpowers/* moves to work/*, then the checks run against that.
test('the toy passes the quickstart checks with non-default artifact paths', () => {
  const work = mkdtempSync(join(tmpdir(), 'toy-paths-'));
  const t = join(work, 'toy');
  const cmds = quickstartCommands(readFileSync(DOC, 'utf8'));
  const overrides = { PIPELINE: REPO, TOY: t };
  const firstCheck = cmds.findIndex((c) => /backlog-check\.mjs/.test(c));
  assert.ok(firstCheck > 0, 'the block must run the backlog check');
  const state = [];
  const runLine = (raw) => {
    const a = raw.match(/^([A-Z_]+)=/);
    const line = a && a[1] in overrides ? `${a[1]}=${q(overrides[a[1]])}` : raw;
    const r = spawnSync('bash', ['-c', [...state, line].join('\n')], {
      cwd: work, encoding: 'utf8', env: childEnv(work),
    });
    assert.equal(r.status, 0, `${raw}\n${r.stdout}\n${r.stderr}`);
    if (a || /^cd(\s|$)/.test(raw)) state.push(line);
    return r;
  };
  for (const raw of cmds.slice(0, firstCheck)) runLine(raw);
  writeFileSync(join(t, '.claude', 'paths.json'),
    JSON.stringify({ plans: 'work/plans', specs: 'work/specs', ledger: 'work/ledgers' }) + '\n');
  for (const k of ['plans', 'specs']) {
    mkdirSync(join(t, 'work', k), { recursive: true });
    renameSync(join(t, 'docs', 'superpowers', k, '.gitkeep'), join(t, 'work', k, '.gitkeep'));
  }
  mkdirSync(join(t, 'work', 'ledgers'), { recursive: true });
  rmSync(join(t, 'docs', 'superpowers'), { recursive: true });
  assert.ok(!existsSync(join(t, 'docs', 'superpowers')));
  for (const raw of cmds.slice(firstCheck)) runLine(raw);

  writeFileSync(join(t, 'work', 'plans', 'demo.md'), '# Demo plan\n');
  const ws = spawnSync('node', ['.claude/tools/sdd/workspace.ts', 'work/plans/demo.md'], {
    cwd: t, encoding: 'utf8', env: childEnv(work),
  });
  assert.equal(ws.status, 0, ws.stdout + ws.stderr);
  const real = realpathSync(t);
  assert.equal(ws.stdout.trim(), join(real, 'work', 'ledgers', 'demo'));

  const hook = (path) => {
    const r = spawnSync('bash', [join(t, '.claude', 'hooks', 'guard-write-scope.sh'), '@ledger'], {
      input: JSON.stringify({ tool_name: 'Write', tool_input: { file_path: path } }),
      encoding: 'utf8', env: { ...childEnv(work), CLAUDE_PROJECT_DIR: t },
    });
    assert.equal(r.status, 0, r.stderr);
    const out = r.stdout.trim();
    return out === '' ? null : JSON.parse(out).hookSpecificOutput?.permissionDecision ?? null;
  };
  assert.equal(hook('work/ledgers/x.md'), null, '@ledger must allow the configured ledger');
  assert.equal(hook('.superpowers/sdd/x.md'), 'deny', '@ledger must not allow the default once configured');
});
