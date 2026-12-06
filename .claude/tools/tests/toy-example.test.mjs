import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const TOY = join(REPO, 'examples', 'toy');
const GIT = ['git', '-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'maintenance.auto=false', '-c', 'gc.auto=0'];

test('the toy installs, passes the backlog check, preflight and its own tests', () => {
  const t = join(mkdtempSync(join(tmpdir(), 'toy-')), 'toy');
  cpSync(TOY, t, { recursive: true });
  const settings = () => readFileSync(join(t, '.claude', 'settings.json'));
  const before = settings();
  const node = process.execPath;
  const cmds = [
    [...GIT, 'init', '-q', '-b', 'main'],
    [...GIT, 'add', '-A'],
    [...GIT, 'commit', '-qm', 'toy seed'],
    [node, join(REPO, '.claude', 'tools', 'install.mjs'), 'init', '.', '--source', REPO],
    [...GIT, 'add', '-A'],
    [...GIT, 'commit', '-qm', 'install the pipeline'],
    [node, '.claude/tools/backlog-check.mjs', '--check'],
    [node, '.claude/tools/preflight.mjs', '--quiet'],
    [node, '--test', 'tests/'],
  ];
  for (const [cmd, ...args] of cmds) {
    const r = spawnSync(cmd, args, { cwd: t, encoding: 'utf8' });
    assert.equal(r.status, 0, `${[cmd, ...args].join(' ')}\n${r.stdout}\n${r.stderr}`);
  }
  assert.deepEqual(settings(), before, 'settings.json changed by init');
  const s = settings().toString();
  for (const h of ['session-digest.sh', 'read-log.sh', 'guard-write-scope.sh']) assert.match(s, new RegExp(h.replace('.', '\\.')));
});
