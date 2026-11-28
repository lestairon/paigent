#!/usr/bin/env node
// Counts every id form in each corpus of the repo. Read-only.
// Usage: node id-inventory.mjs <repo-root> [--examples]
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.argv[2] || process.cwd();
const wantExamples = process.argv.includes('--examples');

// Compound forms first; each match is removed before the simpler forms run,
// so "S20-D3" counts once, as S<n>-D<n>, not also as bare S<n> and D<n>.
const FORMS = [
  ['S<n>-D<n>', /\bS\d+-D\d+\b/g],
  ['S<n>/T<n>', /\bS\d+\/T\d+\b/g],
  ['S<n>/P<n>', /\bS\d+\/P\d+\b/g],
  ['S<n>-T<n> or S<n>-P<n> (dash form)', /\bS\d+-[TP]\d+\b/g],
  ['S<n>-S<n> (range)', /\bS\d+-S\d+\b/g],
  ['S<n>/S<n> (pair)', /\bS\d+\/S\d+\b/g],
  ['S<n>/<other><n>', /\bS\d+\/[A-Z]\d+\b/g],
  ['S<n>-<other><n>', /\bS\d+-[A-Z]\d+\b/g],
  ['S<n> P<n>', /\bS\d+ P\d+\b/g],
  ['S<n> T<n>', /\bS\d+ T\d+\b/g],
  ['S<n> R<n>', /\bS\d+ R\d+\b/g],
  ['S<n>.<n>', /\bS\d+\.\d+\b/g],
  ['S<n>', /\bS\d+\b/g],
  ['K<n>', /\bK\d+\b/g],
  ['T<n>', /\bT\d+\b/g],
  ['P<n>', /\bP\d+\b/g],
  ['D<n>', /\bD\d+\b/g],
  ['R<n>', /\bR\d+\b/g],
  ['I<n>', /\bI\d+\b/g],
  ['A<n>', /\bA\d+\b/g],
];

const CORPORA = {
  items: '.claude/backlog/items',
  index: '.claude/backlog.md',
  ledgers: '.superpowers/sdd',
  plans: 'docs/superpowers/plans',
  specs: 'docs/superpowers/specs',
  studies: 'docs/studies',
  tools: '.claude/tools',
  'tools-tests': '.claude/tools/tests',
  hooks: '.claude/hooks',
  skills: '.claude/skills',
  agents: '.claude/agents',
};
const SKIP = new Set(['node_modules', '.git', '2026-11-28-layer-labels']);
const skipTests = (rel) => rel === '.claude/tools';

function walk(p, out) {
  let st; try { st = statSync(p); } catch { return out; }
  if (st.isDirectory()) {
    for (const e of readdirSync(p)) if (!SKIP.has(e)) walk(join(p, e), out);
  } else if (/\.(md|mjs|js|json|sh|html|css|txt|ya?ml)$/.test(p)) out.push(p);
  return out;
}

function count(text, tally, ex) {
  let t = text;
  for (const [name, re] of FORMS) {
    t = t.replace(re, (m) => {
      tally[name] = (tally[name] || 0) + 1;
      if (ex) { (ex[name] ||= new Set()).size < 12 && ex[name].add(m); }
      return ' ';
    });
  }
}

const result = {};
const examples = {};
for (const [c, rel] of Object.entries(CORPORA)) {
  const files = walk(join(root, rel), []).filter((f) => !(skipTests(rel) && f.includes('/.claude/tools/tests/')));
  const tally = { _files: files.length };
  examples[c] = {};
  for (const f of files) count(readFileSync(f, 'utf8'), tally, examples[c]);
  result[c] = tally;
}
const log = execFileSync('git', ['-C', root, 'log', '--format=%s'], { encoding: 'utf8' });
const tally = { _files: log.trim().split('\n').length };
examples.commits = {};
count(log, tally, examples.commits);
result.commits = tally;

if (wantExamples) {
  for (const c of Object.keys(examples)) for (const k of Object.keys(examples[c])) examples[c][k] = [...examples[c][k]];
  console.log(JSON.stringify(examples, null, 1));
} else console.log(JSON.stringify(result, null, 1));
