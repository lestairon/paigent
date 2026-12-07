import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { frameworkFiles } from '../lib/install.mjs';

const CLI = join(dirname(fileURLToPath(import.meta.url)), '..', 'install.mjs');
const git = (cwd, ...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'maintenance.auto=false', '-c', 'gc.auto=0', ...a], { cwd, encoding: 'utf8' });
const put = (root, p, s) => { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), s); };
const run = (...a) => spawnSync(process.execPath, [CLI, ...a], { encoding: 'utf8' });
const hash = (root, p) => createHash('sha256').update(readFileSync(join(root, p))).digest('hex');

function source() {
  const s = mkdtempSync(join(tmpdir(), 'inst-src-'));
  git(s, 'init', '-q');
  put(s, '.claude/framework.json', JSON.stringify({ include: ['tools/', 'hooks/guard.sh'], exclude: ['tools/tests/'] }));
  put(s, '.claude/tools/a.mjs', 'a1\n'); put(s, '.claude/tools/b.mjs', 'b1\n');
  put(s, '.claude/tools/tests/t.mjs', 't\n'); put(s, '.claude/hooks/guard.sh', 'g\n'); put(s, '.claude/backlog.md', 'src backlog\n');
  git(s, 'add', '-A'); git(s, 'commit', '-qm', 'v1'); git(s, 'tag', 'v1');
  put(s, '.claude/tools/a.mjs', 'a2\n'); put(s, '.claude/tools/c.mjs', 'c2\n');
  git(s, 'rm', '-q', '.claude/tools/b.mjs');
  git(s, 'add', '-A'); git(s, 'commit', '-qm', 'v2'); git(s, 'tag', 'v2');
  return s;
}
const SEED = ['.claude/backlog/items/X1.md', '.claude/backlog.md', 'docs/superpowers/plans/p.md', '.superpowers/sdd/s/progress.md',
  '.claude/hooks/my-hook.sh', '.claude/rules/my-rule.md', '.claude/settings.json'];
function target() {
  const t = mkdtempSync(join(tmpdir(), 'inst-tgt-'));
  for (const p of SEED) put(t, p, 'project ' + p + '\n');
  return [t, Object.fromEntries(SEED.map(p => [p, hash(t, p)]))];
}
const HOOK_BLOCK = [
  "settings.json is not touched; wire these hooks in .claude/settings.json:",
  "  SessionStart (matcher \"startup|resume|clear\"): \"command\": \"bash \\\"$CLAUDE_PROJECT_DIR/.claude/hooks/session-digest.sh\\\"\"",
  "  PostToolUse (matcher \"Read\"): \"command\": \"bash \\\"$CLAUDE_PROJECT_DIR/.claude/hooks/read-log.sh\\\"\"",
  "guard-write-scope.sh is not a settings.json hook: it is wired per agent, in the agent's frontmatter, with the directories that agent may write, e.g.",
  "    command: bash \"$CLAUDE_PROJECT_DIR/.claude/hooks/guard-write-scope.sh\" @plans @ledger",
  "  The tokens @plans, @specs and @ledger read .claude/paths.json (defaults docs/superpowers/plans, docs/superpowers/specs, .superpowers/sdd); a literal directory also works.",
];
const same = (t, h) => { for (const p of SEED) assert.equal(hash(t, p), h[p], p); };
const lock = t => JSON.parse(readFileSync(join(t, '.claude/framework.lock.json'), 'utf8'));
const rd = (t, p) => readFileSync(join(t, p), 'utf8');

test('init v1, sync v2, sync no-op; project files untouched', () => {
  const s = source(); const [t, h] = target();
  let r = run('init', t, '--source', s, '--ref', 'v1');
  assert.equal(r.status, 0, r.stderr); same(t, h);
  for (const line of HOOK_BLOCK) assert.ok(r.stdout.includes(line + '\n'), line);
  assert.ok(r.stdout.includes('@plans @ledger')); assert.ok(r.stdout.includes('.claude/paths.json'));
  for (const line of r.stdout.split('\n')) {
    assert.doesNotMatch(line, /"command":.*guard-write-scope/);
    assert.ok(!line.includes('bash .claude/hooks/'), line);
  }
  assert.equal(rd(t, '.claude/tools/a.mjs'), 'a1\n'); assert.equal(rd(t, '.claude/tools/b.mjs'), 'b1\n');
  assert.ok(!existsSync(join(t, '.claude/tools/tests/t.mjs')));
  const l1 = lock(t);
  assert.equal(l1.commit, git(s, 'rev-parse', 'v1^{commit}').trim()); assert.equal(l1.source, s); assert.equal(l1.ref, 'v1');
  assert.deepEqual(l1.files, ['.claude/hooks/guard.sh', '.claude/tools/a.mjs', '.claude/tools/b.mjs']);
  assert.equal(run('init', t, '--source', s).status, 1);
  r = run('sync', t, '--ref', 'v2');
  assert.equal(r.status, 0, r.stderr); same(t, h);
  assert.equal(rd(t, '.claude/tools/a.mjs'), 'a2\n'); assert.equal(rd(t, '.claude/tools/c.mjs'), 'c2\n');
  assert.ok(!existsSync(join(t, '.claude/tools/b.mjs')));
  const l2 = lock(t); assert.equal(l2.commit, git(s, 'rev-parse', 'v2^{commit}').trim());
  r = run('sync', t);
  assert.equal(r.status, 0, r.stderr); same(t, h);
  assert.match(r.stdout, /0 written, 0 deleted/);
  assert.deepEqual(lock(t).files, l2.files); assert.equal(lock(t).commit, l2.commit);
});

test('init conflict exits 1 and writes nothing; --force overwrites', () => {
  const s = source(); const [t, h] = target();
  put(t, '.claude/tools/a.mjs', 'mine\n');
  const r = run('init', t, '--source', s, '--ref', 'v1');
  assert.equal(r.status, 1); assert.match(r.stderr, /\.claude\/tools\/a\.mjs/);
  assert.equal(rd(t, '.claude/tools/a.mjs'), 'mine\n');
  assert.ok(!existsSync(join(t, '.claude/tools/b.mjs'))); assert.ok(!existsSync(join(t, '.claude/framework.lock.json')));
  same(t, h);
  assert.equal(run('init', t, '--source', s, '--ref', 'v1', '--force').status, 0);
  assert.equal(rd(t, '.claude/tools/a.mjs'), 'a1\n'); same(t, h);
});

test('init on a target with no .claude/ works; sync without lock and bad usage fail', () => {
  const s = source(); const t = mkdtempSync(join(tmpdir(), 'inst-empty-'));
  assert.equal(run('sync', t).status, 1);
  assert.equal(run('init', t, '--source', s, '--ref', 'v2').status, 0);
  assert.equal(rd(t, '.claude/tools/c.mjs'), 'c2\n');
  assert.equal(run().status, 2); assert.equal(run('bogus', t).status, 2);
  assert.equal(run('sync', t, '--force').status, 2);
});

test('init over identical files still locks the full list, so sync deletes removed files', () => {
  const s = source(); const [t, h] = target();
  put(t, '.claude/tools/a.mjs', 'a1\n'); put(t, '.claude/tools/b.mjs', 'b1\n'); put(t, '.claude/hooks/guard.sh', 'g\n');
  const r = run('init', t, '--source', s, '--ref', 'v1');
  assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /0 written/);
  assert.deepEqual(lock(t).files, frameworkFiles(s, git(s, 'rev-parse', 'v1^{commit}').trim()));
  assert.equal(run('sync', t, '--ref', 'v2').status, 0);
  assert.ok(!existsSync(join(t, '.claude/tools/b.mjs'))); same(t, h);
});

test('sync keeps a project file hand-appended to the lock (F3-D1)', () => {
  const s = source(); const [t, h] = target();
  assert.equal(run('init', t, '--source', s, '--ref', 'v1').status, 0);
  const l = lock(t); l.files.push('.claude/hooks/my-hook.sh');
  writeFileSync(join(t, '.claude/framework.lock.json'), JSON.stringify(l, null, 2) + '\n');
  const r = run('sync', t, '--ref', 'v2');
  assert.equal(r.status, 0, r.stderr);
  assert.ok(existsSync(join(t, '.claude/hooks/my-hook.sh'))); same(t, h);
  assert.ok(!existsSync(join(t, '.claude/tools/b.mjs')));
});

test('init, init --force and sync refuse a symlinked .claude/tools and write nothing (F3-D2)', () => {
  const s = source(); const [t, h] = target();
  const out = mkdtempSync(join(tmpdir(), 'inst-out-'));
  put(out, 'keep.txt', 'outside\n');
  symlinkSync(out, join(t, '.claude/tools'));
  for (const extra of [[], ['--force']]) {
    const r = run('init', t, '--source', s, '--ref', 'v1', ...extra);
    assert.equal(r.status, 1); assert.match(r.stderr, /symlinks in target/); assert.match(r.stderr, /\.claude\/tools\n/);
    assert.deepEqual(readdirSync(out), ['keep.txt']); assert.equal(rd(out, 'keep.txt'), 'outside\n');
    assert.ok(!existsSync(join(t, '.claude/framework.lock.json'))); assert.ok(!existsSync(join(t, '.claude/hooks/guard.sh')));
    same(t, h);
  }
  const [t2, h2] = target();
  assert.equal(run('init', t2, '--source', s, '--ref', 'v1').status, 0);
  const l = rd(t2, '.claude/framework.lock.json');
  renameSync(join(t2, '.claude/tools'), join(out, 'moved'));
  symlinkSync(out, join(t2, '.claude/tools'));
  const r = run('sync', t2, '--ref', 'v2');
  assert.equal(r.status, 1); assert.match(r.stderr, /\.claude\/tools\n/);
  assert.deepEqual(readdirSync(out).sort(), ['keep.txt', 'moved']);
  assert.equal(rd(out, 'moved/a.mjs'), 'a1\n'); assert.equal(rd(out, 'moved/b.mjs'), 'b1\n'); assert.ok(!existsSync(join(out, 'c.mjs')));
  assert.equal(rd(t2, '.claude/framework.lock.json'), l); same(t2, h2);
});
