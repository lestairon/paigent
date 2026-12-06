import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const TOY = join(REPO, 'examples', 'toy');
// The ref the framework is installed from: this worktree's HEAD, which carries the F35 change.
const REF = 'HEAD';

// A nested `node --test` inherits NODE_TEST_CONTEXT and would run its target as a plain script.
function childEnv() {
  const { NODE_TEST_CONTEXT, ...rest } = process.env;
  return rest;
}

function node(args, cwd) {
  return spawnSync(process.execPath, args, { cwd, encoding: 'utf8', env: childEnv() });
}

test('an installed preflight ignores a project agent and still finds a missing shipped one', () => {
  const target = join(mkdtempSync(join(tmpdir(), 'preflight-installed-')), 'proj');
  cpSync(TOY, target, { recursive: true });
  const init = node([join(REPO, '.claude', 'tools', 'install.mjs'), 'init', target, '--source', REPO, '--ref', REF], REPO);
  assert.equal(init.status, 0, init.stdout + init.stderr);

  // The installed copy, not the worktree's.
  const preflight = join(target, '.claude', 'tools', 'preflight.mjs');
  const run = () => node([preflight, '--root', target], target);

  // A project's own agent with no frontmatter.
  mkdirSync(join(target, '.claude', 'agents'), { recursive: true });
  writeFileSync(join(target, '.claude', 'agents', 'my-agent.md'), 'just a note, no frontmatter\n');

  const ok = run();
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.doesNotMatch(ok.stdout + ok.stderr, /my-agent/);

  rmSync(join(target, '.claude', 'agents', 'reviewer.md'));
  const bad = run();
  assert.equal(bad.status, 1, bad.stdout + bad.stderr);
  const lines = bad.stdout.split('\n').filter((l) => /missing-agent/.test(l) && /reviewer\.md/.test(l));
  assert.equal(lines.length, 1, bad.stdout);
  assert.doesNotMatch(bad.stdout + bad.stderr, /my-agent/);
});
