#!/usr/bin/env node
// Install or sync the framework files of a pinned source commit into a target repo's .claude/.
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LOCK, frameworkFiles, generatedFiles, planInstall, readAt, resolveCommit } from './lib/install.mjs';
import { TIERS } from './lib/opencode-adapter.mjs';
import { artifactPaths } from '../core/lib/artifact-paths.mjs';

const USAGE = 'usage: install.mjs init <target> [--source <dir>] [--ref <ref>] [--force] [--harness opencode] [--model <tier>=<provider/model>]...\n'
  + '       install.mjs sync <target> [--ref <ref>] [--harness opencode] [--model <tier>=<provider/model>]...\n'
  + '       tiers: ' + TIERS.join(', ');
const HARNESSES = ['opencode'];
const OPENCODE_LINE = 'files generated under .opencode/ (agents per role and tier, commands/step.md, plugins/pipeline.js); configure MCP servers in opencode.json yourself';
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
    else if (a === '--harness' && HARNESSES.includes(rest[i + 1])) o.harness = rest[++i];
    else if (a === '--model' && rest[i + 1] !== undefined) {
      const m = rest[++i].match(/^([^=]+)=(.+)$/);
      if (!m || !TIERS.includes(m[1])) return null;
      (o.models ??= {})[m[1]] = m[2];
    }
    else return null;
  }
  return o;
}

function main(argv) {
  const o = parse(argv);
  if (!o) { process.stderr.write(USAGE + '\n'); return 2; }
  const lockPath = join(o.target, LOCK);
  const hasLock = existsSync(lockPath);
  let oldLock = null, oldFiles = [], source, ref, paths;
  if (o.mode === 'init') {
    if (hasLock) { process.stderr.write('install: ' + LOCK + ' exists; use sync\n'); return 1; }
    source = resolve(o.source || join(dirname(fileURLToPath(import.meta.url)), '..', '..'));
    ref = o.ref || 'HEAD';
  } else {
    if (!hasLock) { process.stderr.write('install: no ' + LOCK + '; use init\n'); return 1; }
    oldLock = JSON.parse(readFileSync(lockPath, 'utf8'));
    source = oldLock.source;
    ref = o.ref || oldLock.commit;
  }
  const harness = o.harness ?? oldLock?.harness;
  const models = o.models ?? oldLock?.models;
  // The target's artifact paths, read only when a harness adapter is generated, so an install without one reads nothing new.
  if (harness || oldLock?.harness) {
    try { paths = artifactPaths(o.target); } catch (e) { process.stderr.write('install: ' + e.message + '\n'); return 1; }
  }
  if (oldLock) {
    oldFiles = [...frameworkFiles(source, oldLock.commit),
      ...generatedFiles(source, oldLock.commit, oldLock.harness, { paths, models: oldLock.models }).files];
  }
  const commit = resolveCommit(source, ref);
  const gen = generatedFiles(source, commit, harness, { paths, models });
  if (gen.errors.length) {
    process.stderr.write('install: ' + harness + ' adapter cannot be generated from ' + commit + '; nothing written:\n'
      + gen.errors.map(e => '  ' + e + '\n').join(''));
    return 1;
  }
  const files = [...frameworkFiles(source, commit), ...gen.files];
  const contents = { ...gen.contents };
  for (const p of files) contents[p] ??= readAt(source, commit, p);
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
  const lockData = { source, ref, commit, files };
  if (harness) lockData.harness = harness;
  if (models && Object.keys(models).length) lockData.models = models;
  writeFileSync(lockPath, JSON.stringify(lockData, null, 2) + '\n');
  process.stdout.write(o.mode + ': ' + commit + ' (' + ref + '): ' + plan.writes.length + ' written, ' + plan.deletes.length + ' deleted\n');
  if (o.mode === 'init') {
    process.stdout.write(HOOK_LINES);
    if (harness) process.stdout.write(harness + ': ' + gen.files.length + ' ' + OPENCODE_LINE + '\n');
  }
  return 0;
}

process.exitCode = main(process.argv.slice(2));
