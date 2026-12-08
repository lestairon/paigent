import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROLES, TIERS } from '../lib/opencode-adapter.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..', '..', '..');
const CLI = join(HERE, '..', 'install.mjs');
const TOY = join(REPO, 'examples', 'toy');
const git = (cwd, ...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'maintenance.auto=false', '-c', 'gc.auto=0', ...a], { cwd, encoding: 'utf8' }).trim();
const run = (...a) => spawnSync(process.execPath, [CLI, ...a], { encoding: 'utf8' });
const put = (root, p, s) => { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), s); };
const rd = (t, p) => readFileSync(join(t, p), 'utf8');
const lock = t => JSON.parse(rd(t, '.claude/framework.lock.json'));

const GENERATED = [...ROLES.flatMap(r => TIERS.map(t => '.opencode/agents/' + r + '-' + t + '.md')),
  '.opencode/commands/step.md', '.opencode/plugins/pipeline.js'];
const COPIED = ['.claude/framework.json', '.claude/agents', '.claude/adapters', '.claude/tools/lib', '.claude/core/lib'];

// A source repo holding the worktree's framework files the generator needs, committed and tagged v1.
function source() {
  const s = mkdtempSync(join(tmpdir(), 'inst-oc-src-'));
  git(s, 'init', '-q');
  for (const p of COPIED) cpSync(join(REPO, p), join(s, p), { recursive: true });
  git(s, 'add', '-A'); git(s, 'commit', '-qm', 'v1'); git(s, 'tag', 'v1');
  return s;
}
// A further commit on the source that removes path, tagged tag.
function drop(s, path, tag) {
  git(s, 'rm', '-q', path); git(s, 'commit', '-qm', tag); git(s, 'tag', tag);
}
function toy() {
  const t = join(mkdtempSync(join(tmpdir(), 'inst-oc-tgt-')), 'toy');
  cpSync(TOY, t, { recursive: true });
  return t;
}
const ocLines = out => out.split('\n').filter(l => l.startsWith('opencode:'));

test('init --harness opencode writes the 10 generated files, lists them in the lock, prints one opencode line, leaves settings.json', () => {
  const s = source(); const t = toy();
  const settings = readFileSync(join(t, '.claude/settings.json'));
  const r = run('init', t, '--source', s, '--harness', 'opencode');
  assert.equal(r.status, 0, r.stderr);
  for (const p of GENERATED) assert.ok(existsSync(join(t, p)), p);
  const l = lock(t);
  for (const p of GENERATED) assert.ok(l.files.includes(p), 'lock lists ' + p);
  assert.equal(l.harness, 'opencode');
  assert.ok(!('models' in l), 'no models without --model');
  assert.ok(l.files.includes('.claude/agents/reviewer.md'));
  const lines = ocLines(r.stdout);
  assert.equal(lines.length, 1, r.stdout);
  assert.equal(lines[0], 'opencode: 10 files generated under .opencode/ (agents per role and tier, commands/step.md, plugins/pipeline.js); configure MCP servers in opencode.json yourself');
  assert.deepEqual(readFileSync(join(t, '.claude/settings.json')), settings);
  assert.equal(rd(t, '.opencode/plugins/pipeline.js'), rd(s, '.claude/adapters/opencode/plugins/pipeline.js'));
  assert.equal(rd(t, '.opencode/commands/step.md'), rd(s, '.claude/adapters/opencode/commands/step.md'));
});

test('the target .claude/paths.json sets the write globs', () => {
  const s = source(); const t = toy();
  put(t, '.claude/paths.json', JSON.stringify({ ledger: 'work/ledger' }));
  const r = run('init', t, '--source', s, '--harness', 'opencode');
  assert.equal(r.status, 0, r.stderr);
  const rev = rd(t, '.opencode/agents/reviewer-opus.md');
  assert.ok(rev.includes('resource: "work/ledger/**"'), rev);
  assert.ok(rev.includes('resource: ".worktrees/*/work/ledger/**"'), rev);
  const fm = rev.slice(0, rev.indexOf('\n---', 3));
  assert.ok(!fm.includes('.superpowers/sdd'), fm);
});

test('--model overrides a tier, is kept in the lock, and sync without flags keeps it', () => {
  const s = source(); const t = toy();
  let r = run('init', t, '--source', s, '--harness', 'opencode', '--model', 'opus=x/y');
  assert.equal(r.status, 0, r.stderr);
  assert.match(rd(t, '.opencode/agents/reviewer-opus.md'), /^model: x\/y$/m);
  assert.match(rd(t, '.opencode/agents/reviewer-sonnet.md'), /^model: anthropic\/claude-sonnet-4-5$/m);
  assert.deepEqual(lock(t).models, { opus: 'x/y' });
  r = run('sync', t);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /0 written, 0 deleted/);
  assert.match(rd(t, '.opencode/agents/reviewer-opus.md'), /^model: x\/y$/m);
  assert.deepEqual(lock(t).models, { opus: 'x/y' });
  assert.equal(lock(t).harness, 'opencode');
});

test('an unknown tier or harness is a usage error', () => {
  const s = source(); const t = toy();
  for (const extra of [['--harness', 'opencode', '--model', 'fable=x/y'], ['--harness', 'codex'], ['--model', 'opus']]) {
    const r = run('init', t, '--source', s, ...extra);
    assert.equal(r.status, 2, extra.join(' '));
    assert.match(r.stderr, /usage: install\.mjs/);
  }
  assert.ok(!existsSync(join(t, '.claude/framework.lock.json')));
  assert.ok(!existsSync(join(t, '.opencode')));
});

test('a source commit without a fragment exits 1, names the path and writes nothing', () => {
  const s = source(); const t = toy();
  drop(s, '.claude/adapters/opencode/fragments/saboteur.md', 'nofrag');
  const r = run('init', t, '--source', s, '--ref', 'nofrag', '--harness', 'opencode');
  assert.equal(r.status, 1);
  assert.ok(r.stderr.includes('.claude/adapters/opencode/fragments/saboteur.md: missing'), r.stderr);
  assert.ok(!existsSync(join(t, '.opencode')));
  assert.ok(!existsSync(join(t, '.claude/framework.lock.json')));
  assert.ok(!existsSync(join(t, '.claude/agents')));
});

test('sync to a commit the generator fails on exits 1 and keeps the old files', () => {
  const s = source(); const t = toy();
  assert.equal(run('init', t, '--source', s, '--harness', 'opencode').status, 0);
  const before = lock(t);
  drop(s, '.claude/adapters/opencode/plugins/pipeline.js', 'v2');
  const r = run('sync', t, '--ref', 'v2');
  assert.equal(r.status, 1);
  assert.ok(r.stderr.includes('.claude/adapters/opencode/plugins/pipeline.js: missing'), r.stderr);
  for (const p of GENERATED) assert.ok(existsSync(join(t, p)), p);
  assert.deepEqual(lock(t), before);
});

test('sync never deletes a hand-added file under .opencode/agents/', () => {
  const s = source(); const t = toy();
  assert.equal(run('init', t, '--source', s, '--harness', 'opencode').status, 0);
  put(t, '.opencode/agents/extra.md', 'mine\n');
  put(s, '.claude/agents/reviewer.md', rd(s, '.claude/agents/reviewer.md') + '\nOne more line.\n');
  git(s, 'commit', '-qam', 'v2'); git(s, 'tag', 'v2');
  const r = run('sync', t, '--ref', 'v2');
  assert.equal(r.status, 0, r.stderr);
  assert.ok(rd(t, '.opencode/agents/reviewer-opus.md').endsWith('\nOne more line.\n'));
  assert.equal(rd(t, '.opencode/agents/extra.md'), 'mine\n');
  assert.ok(!lock(t).files.includes('.opencode/agents/extra.md'));
});

test('init without --harness writes nothing under .opencode/ and prints no opencode line', () => {
  const s = source(); const t = toy();
  const r = run('init', t, '--source', s);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!existsSync(join(t, '.opencode')));
  assert.deepEqual(ocLines(r.stdout), []);
  const l = lock(t);
  assert.deepEqual(Object.keys(l), ['source', 'ref', 'commit', 'files']);
  assert.ok(!l.files.some(p => p.startsWith('.opencode/')));
});

test('the quickstart path: init without --harness, then sync --harness opencode', () => {
  const s = source(); const t = toy();
  assert.equal(run('init', t, '--source', s).status, 0);
  const r = run('sync', t, '--harness', 'opencode');
  assert.equal(r.status, 0, r.stderr);
  for (const p of GENERATED) assert.ok(existsSync(join(t, p)), p);
  const l = lock(t);
  assert.equal(l.harness, 'opencode');
  for (const p of GENERATED) assert.ok(l.files.includes(p), 'lock lists ' + p);
  rmSync(join(t, '.opencode/plugins/pipeline.js'));
  const again = run('sync', t);
  assert.equal(again.status, 0, again.stderr);
  assert.ok(existsSync(join(t, '.opencode/plugins/pipeline.js')), 'sync from the lock restores a generated file');
});
