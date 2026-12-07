#!/usr/bin/env node
// Install or sync the framework files of a pinned source commit into a target repo's .claude/.
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LOCK, frameworkFiles, planInstall, readAt, resolveCommit } from './lib/install.mjs';

const USAGE = 'usage: install.mjs init <target> [--source <dir>] [--ref <ref>] [--force]\n       install.mjs sync <target> [--ref <ref>]';
const HOOK_LINES = [
  "settings.json is not touched; wire these hooks in .claude/settings.json:",
  "  SessionStart (matcher \"startup|resume|clear\"): \"command\": \"bash \\\"$CLAUDE_PROJECT_DIR/.claude/hooks/session-digest.sh\\\"\"",
  "  PostToolUse (matcher \"Read\"): \"command\": \"bash \\\"$CLAUDE_PROJECT_DIR/.claude/hooks/read-log.sh\\\"\"",
  "guard-write-scope.sh is not a settings.json hook: it is wired per agent, in the agent's frontmatter, with the directories that agent may write, e.g.",
  "    command: bash \"$CLAUDE_PROJECT_DIR/.claude/hooks/guard-write-scope.sh\" @plans @ledger",
  "  The tokens @plans, @specs and @ledger read .claude/paths.json (defaults docs/superpowers/plans, docs/superpowers/specs, .superpowers/sdd); a literal directory also works.",
].join('\n') + '\n';

function parse(argv) {
  const [mode, target, ...rest] = argv;
  if (mode !== 'init' && mode !== 'sync') return null;
  if (!target || target.startsWith('--')) return null;
  const o = { mode, target: resolve(target), force: false };
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === '--force' && mode === 'init') o.force = true;
    else if ((a === '--ref' || (a === '--source' && mode === 'init')) && rest[i + 1] !== undefined) o[a.slice(2)] = rest[++i];
    else return null;
  }
  return o;
}

function main(argv) {
  const o = parse(argv);
  if (!o) { process.stderr.write(USAGE + '\n'); return 2; }
  const lockPath = join(o.target, LOCK);
  const hasLock = existsSync(lockPath);
  let oldLock = null, oldFiles = [], source, ref;
  if (o.mode === 'init') {
    if (hasLock) { process.stderr.write('install: ' + LOCK + ' exists; use sync\n'); return 1; }
    source = resolve(o.source || join(dirname(fileURLToPath(import.meta.url)), '..', '..'));
    ref = o.ref || 'HEAD';
  } else {
    if (!hasLock) { process.stderr.write('install: no ' + LOCK + '; use init\n'); return 1; }
    oldLock = JSON.parse(readFileSync(lockPath, 'utf8'));
    source = oldLock.source;
    ref = o.ref || oldLock.commit;
    oldFiles = frameworkFiles(source, oldLock.commit);
  }
  const commit = resolveCommit(source, ref);
  const files = frameworkFiles(source, commit);
  const contents = {};
  for (const p of files) contents[p] = readAt(source, commit, p);
  const plan = planInstall({ mode: o.mode, target: o.target, files, contents, oldLock, oldFiles, force: o.force });
  if (plan.symlinks.length) {
    process.stderr.write('install: symlinks in target; nothing written:\n' + plan.symlinks.map(p => '  ' + p + '\n').join(''));
    return 1;
  }
  if (plan.conflicts.length) {
    process.stderr.write('install: conflicts (differ from ' + commit + '); nothing written' + (o.mode === 'init' ? ', --force overwrites' : '') + ':\n'
      + plan.conflicts.map(p => '  ' + p + '\n').join(''));
    return 1;
  }
  for (const p of plan.writes) {
    const abs = join(o.target, p);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, contents[p]);
  }
  for (const p of plan.deletes) unlinkSync(join(o.target, p));
  mkdirSync(dirname(lockPath), { recursive: true });
  writeFileSync(lockPath, JSON.stringify({ source, ref, commit, files }, null, 2) + '\n');
  process.stdout.write(o.mode + ': ' + commit + ' (' + ref + '): ' + plan.writes.length + ' written, ' + plan.deletes.length + ' deleted\n');
  if (o.mode === 'init') {
    process.stdout.write(HOOK_LINES);
  }
  return 0;
}

process.exitCode = main(process.argv.slice(2));
