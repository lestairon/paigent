#!/usr/bin/env node
// Lists every line in tools, hooks, skills and agents that builds or parses an id
// (a regex or template naming S/K/T/P/D/R ids, or a parent: link). Read-only.
// Usage: node id-readers.mjs <repo-root>
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
const root = process.argv[2] || process.cwd();
const DIRS = ['.claude/tools', '.claude/hooks', '.claude/skills', '.claude/agents', '.claude/settings.json'];
const PAT = [
  /\[SKTPDRIA]\\d/, /[SKTPDR]\\d\+/, /\bS\\d/, /'-D'|"-D"|`-D/, /\/T\$\{|\/P\$\{|-D\$\{|\bS\$\{|\bT\$\{|\bP\$\{|\bD\$\{|\bR\$\{|\bK\$\{/,
  /\bparent\b/, /\balias(es)?\b/, /\bbreadcrumb/i, /\bancestor/i,
];
function walk(p, out) {
  let st; try { st = statSync(p); } catch { return out; }
  if (st.isDirectory()) { for (const e of readdirSync(p)) if (e !== 'node_modules') walk(join(p, e), out); }
  else if (/\.(mjs|js|sh|md|json|html)$/.test(p)) out.push(p);
  return out;
}
for (const d of DIRS) for (const f of walk(join(root, d), [])) {
  const lines = readFileSync(f, 'utf8').split('\n');
  lines.forEach((l, i) => { if (l.length < 400 && PAT.some((r) => r.test(l))) console.log(relative(root, f) + ':' + (i + 1) + ': ' + l.trim()); });
}
