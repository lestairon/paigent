import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { resolveCommit, frameworkFiles, readAt, planInstall, isProtected, safePath, symlinkIn, isGenerated } from '../lib/install.mjs';

const GIT = ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'maintenance.auto=false', '-c', 'gc.auto=0'];
const git = (cwd, ...a) => execFileSync('git', [...GIT, ...a], { cwd, encoding: 'utf8' }).trim();
const put = (root, p, s) => { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), s); };

function sourceRepo() {
  const d = mkdtempSync(join(tmpdir(), 'install-lib-src-'));
  git(d, 'init', '-q');
  put(d, '.claude/framework.json', JSON.stringify({ include: ['tools/', 'rules/a.md'], exclude: ['tools/tests/'] }));
  put(d, '.claude/tools/x.mjs', 'x1');
  put(d, '.claude/tools/lib/y.mjs', 'y1');
  put(d, '.claude/tools/tests/t.test.mjs', 't');
  put(d, '.claude/rules/a.md', 'a');
  put(d, '.claude/rules/b.md', 'b');
  git(d, 'add', '-A'); git(d, 'commit', '-qm', 'v1'); git(d, 'tag', 'v1');
  return d;
}

test('resolveCommit gives the full sha of a tag', () => {
  const s = sourceRepo();
  const sha = resolveCommit(s, 'v1');
  assert.match(sha, /^[0-9a-f]{40}$/);
  assert.equal(sha, git(s, 'rev-parse', 'HEAD'));
});

test('frameworkFiles expands dirs, excludes tests, reads the commit not the tree', () => {
  const s = sourceRepo();
  const c = resolveCommit(s, 'v1');
  put(s, '.claude/tools/untracked.mjs', 'u');
  assert.deepEqual(frameworkFiles(s, c), ['.claude/rules/a.md', '.claude/tools/lib/y.mjs', '.claude/tools/x.mjs']);
  assert.equal(readAt(s, c, '.claude/tools/x.mjs').toString(), 'x1');
});

const files = ['.claude/tools/x.mjs', '.claude/rules/a.md'];
const contents = { '.claude/tools/x.mjs': Buffer.from('x1'), '.claude/rules/a.md': Buffer.from('a') };

test('planInstall on an empty target writes all', () => {
  const t = mkdtempSync(join(tmpdir(), 'install-lib-tgt-'));
  const p = planInstall({ mode: 'init', target: t, files, contents, oldLock: null, force: false });
  assert.deepEqual(p.writes.sort(), [...files].sort());
  assert.deepEqual(p.deletes, []); assert.deepEqual(p.conflicts, []);
});

test('init with a differing existing file conflicts unless force', () => {
  const t = mkdtempSync(join(tmpdir(), 'install-lib-tgt-'));
  put(t, '.claude/tools/x.mjs', 'mine');
  const p = planInstall({ mode: 'init', target: t, files, contents, oldLock: null, force: false });
  assert.deepEqual(p.conflicts, ['.claude/tools/x.mjs']);
  const f = planInstall({ mode: 'init', target: t, files, contents, oldLock: null, force: true });
  assert.deepEqual(f.conflicts, []);
  assert.ok(f.writes.includes('.claude/tools/x.mjs'));
});

test('sync overwrites locked files, conflicts on unlisted ones, deletes removed ones', () => {
  const t = mkdtempSync(join(tmpdir(), 'install-lib-tgt-'));
  put(t, '.claude/tools/x.mjs', 'old');
  put(t, '.claude/rules/a.md', 'project a');
  put(t, '.claude/tools/gone.mjs', 'g');
  const oldLock = { files: ['.claude/tools/x.mjs', '.claude/tools/gone.mjs'] };
  const p = planInstall({ mode: 'sync', target: t, files, contents, oldLock, oldFiles: oldLock.files, force: false });
  assert.deepEqual(p.conflicts, ['.claude/rules/a.md']);
  assert.ok(p.writes.includes('.claude/tools/x.mjs'));
  assert.deepEqual(p.deletes, ['.claude/tools/gone.mjs']);
});

test('never plans protected or unsafe paths, even from the old lock', () => {
  const t = mkdtempSync(join(tmpdir(), 'install-lib-tgt-'));
  const bad = ['.claude/backlog/items/X1.md', '.claude/backlog.md', '.claude/settings.json', '.claude/settings.local.json',
    '.claude/framework.json', '.claude/framework.lock.json', 'docs/p.md', '.superpowers/sdd/x.md', '.claude/../docs/p.md', '/etc/passwd', '.claude/tools/../../x'];
  for (const b of bad) put(t, b.startsWith('/') || b.includes('..') ? 'dummy' : b, 'keep');
  const c = { ...contents }; for (const b of bad) c[b] = Buffer.from('z');
  const p = planInstall({ mode: 'sync', target: t, files: [...files, ...bad], contents: c, oldLock: { files: bad }, force: true });
  for (const b of bad) {
    assert.ok(!p.writes.includes(b), 'write ' + b);
    assert.ok(!p.deletes.includes(b), 'delete ' + b);
  }
  for (const b of bad) assert.ok(isProtected(b) || !safePath(b), b);
  assert.ok(safePath('.claude/tools/x.mjs') && !isProtected('.claude/tools/x.mjs'));
});

test('sync ignores lock entries the old commit did not ship (F3-D1)', () => {
  const t = mkdtempSync(join(tmpdir(), 'install-lib-tgt-'));
  put(t, '.claude/hooks/my-hook.sh', 'mine');
  put(t, '.claude/tools/gone.mjs', 'g');
  put(t, '.claude/tools/x.mjs', 'project x');
  const oldLock = { files: ['.claude/hooks/my-hook.sh', '.claude/tools/gone.mjs', '.claude/tools/x.mjs'] };
  const oldFiles = ['.claude/tools/gone.mjs'];
  const p = planInstall({ mode: 'sync', target: t, files, contents, oldLock, oldFiles, force: false });
  assert.ok(!p.deletes.includes('.claude/hooks/my-hook.sh'));
  assert.deepEqual(p.deletes, ['.claude/tools/gone.mjs']);
  assert.ok(p.conflicts.includes('.claude/tools/x.mjs'));
  assert.ok(!p.writes.includes('.claude/tools/x.mjs'));
  const q = planInstall({ mode: 'sync', target: t, files, contents, oldLock, force: false });
  assert.deepEqual(q.deletes, []);
});

test('symlinkIn finds the first symlinked component under .claude (F3-D2)', () => {
  const out = mkdtempSync(join(tmpdir(), 'install-lib-out-'));
  put(out, 'f.mjs', 'o');
  const t = mkdtempSync(join(tmpdir(), 'install-lib-sym-'));
  put(t, '.claude/rules/a.md', 'a');
  assert.equal(symlinkIn(t, '.claude/rules/a.md'), null);
  assert.equal(symlinkIn(t, '.claude/tools/x.mjs'), null);
  assert.equal(symlinkIn(t, '.claude/rules/missing/deep.md'), null);
  symlinkSync(join(out, 'f.mjs'), join(t, '.claude/rules/f.md'));
  assert.equal(symlinkIn(t, '.claude/rules/f.md'), '.claude/rules/f.md');
  symlinkSync(out, join(t, '.claude/tools'));
  assert.equal(symlinkIn(t, '.claude/tools/x.mjs'), '.claude/tools');
  const t2 = mkdtempSync(join(tmpdir(), 'install-lib-sym2-'));
  symlinkSync(out, join(t2, '.claude'));
  assert.equal(symlinkIn(t2, '.claude/tools/x.mjs'), '.claude');
  const real = mkdtempSync(join(tmpdir(), 'install-lib-real-'));
  put(real, '.claude/rules/a.md', 'a');
  const link = join(mkdtempSync(join(tmpdir(), 'install-lib-root-')), 'root');
  symlinkSync(real, link);
  assert.equal(symlinkIn(link, '.claude/rules/a.md'), null);
  const plan = planInstall({ mode: 'init', target: t, files: ['.claude/tools/x.mjs'], contents: { '.claude/tools/x.mjs': Buffer.from('x') } });
  assert.deepEqual(plan.symlinks, ['.claude/tools']);
});

test('isGenerated admits only safe paths under the .opencode agents, commands and plugins directories', () => {
  assert.equal(isGenerated('.opencode/agents/x.md'), true);
  assert.equal(isGenerated('.opencode/commands/step.md'), true);
  assert.equal(isGenerated('.opencode/plugins/pipeline.js'), true);
  assert.equal(isGenerated('.opencode/opencode.json'), false);
  assert.equal(isGenerated('.opencode/agents/../x'), false);
  assert.equal(isGenerated('docs/x'), false);
});

test('planInstall writes and deletes generated .opencode files, still never the protected or unsafe ones', () => {
  const t = mkdtempSync(join(tmpdir(), 'install-lib-tgt-'));
  const gen = '.opencode/agents/x.md';
  const p = planInstall({ mode: 'init', target: t, files: [...files, gen], contents: { ...contents, [gen]: Buffer.from('g') }, oldLock: null, force: false });
  assert.ok(p.writes.includes(gen));
  put(t, '.opencode/agents/gone.md', 'g');
  const oldLock = { files: ['.opencode/agents/gone.md'] };
  const q = planInstall({ mode: 'sync', target: t, files, contents, oldLock, oldFiles: oldLock.files, force: false });
  assert.deepEqual(q.deletes, ['.opencode/agents/gone.md']);
  const bad = ['.claude/backlog/items/X1.md', '.claude/backlog.md', '.claude/settings.json', '.claude/settings.local.json',
    '.claude/framework.json', '.claude/framework.lock.json', 'docs/p.md', '.superpowers/sdd/x.md', '.claude/../docs/p.md', '/etc/passwd', '.claude/tools/../../x',
    '.opencode/opencode.json', '.opencode/agents/../x'];
  const c = { ...contents, [gen]: Buffer.from('g') }; for (const b of bad) c[b] = Buffer.from('z');
  const r = planInstall({ mode: 'sync', target: t, files: [...files, gen, ...bad], contents: c, oldLock: { files: bad }, oldFiles: bad, force: true });
  for (const b of bad) {
    assert.ok(!r.writes.includes(b), 'write ' + b);
    assert.ok(!r.deletes.includes(b), 'delete ' + b);
  }
  assert.ok(r.writes.includes(gen));
});
