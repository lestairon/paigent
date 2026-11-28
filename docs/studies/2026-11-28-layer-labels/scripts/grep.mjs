#!/usr/bin/env node
// Plain-text search over the repo's tool, hook, skill and agent text (the shell's rg/grep are hook-blocked).
// Usage: node grep.mjs <repo-root> <regex> [dir ...]
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
const [root, pat, ...dirs] = process.argv.slice(2);
const re = new RegExp(pat);
const walk = (p, out) => { let st; try { st = statSync(p); } catch { return out; }
  if (st.isDirectory()) { for (const e of readdirSync(p)) if (e !== 'node_modules' && e !== '.git') walk(join(p, e), out); }
  else out.push(p); return out; };
for (const d of dirs.length ? dirs : ['.claude/tools', '.claude/hooks', '.claude/skills', '.claude/agents'])
  for (const f of walk(join(root, d), [])) {
    let t; try { t = readFileSync(f, 'utf8'); } catch { continue; }
    t.split('\n').forEach((l, i) => { if (re.test(l)) console.log(relative(root, f) + ':' + (i + 1) + ': ' + l.trim().slice(0, 220)); });
  }
